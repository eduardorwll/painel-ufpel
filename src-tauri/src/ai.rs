use reqwest::Client;
use serde::Serialize;
use serde_json::Value;
use std::sync::OnceLock;

const SERVICE: &str = "e-ufpel";
const OPENCODE_DEFAULT_BASE: &str = "https://opencode.ai";
const GEMINI_DEFAULT_BASE: &str = "https://generativelanguage.googleapis.com";

fn entry(key: &str) -> Result<keyring::Entry, String> {
    keyring::Entry::new(SERVICE, key).map_err(|e| e.to_string())
}

fn save(key: &str, val: &str) -> Result<(), String> {
    entry(key)?.set_password(val).map_err(|e| e.to_string())
}

fn load(key: &str) -> Option<String> {
    entry(key).ok()?.get_password().ok()
}

fn default_base(provider: &str) -> &'static str {
    if provider == "gemini" {
        GEMINI_DEFAULT_BASE
    } else {
        OPENCODE_DEFAULT_BASE
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AiStatus {
    pub has_key: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AiConfig {
    pub provider: String,
    pub base_url: String,
    pub model: String,
}

#[tauri::command]
pub fn ai_set_key(provider: String, key: String) -> Result<(), String> {
    save(&format!("ai-key-{provider}"), &key)
}

#[tauri::command]
pub fn ai_set_config(provider: String, base_url: String, model: String) -> Result<(), String> {
    save("ai-provider", &provider)?;
    save(&format!("ai-base-{provider}"), &base_url)?;
    save(&format!("ai-model-{provider}"), &model)?;
    Ok(())
}

#[tauri::command]
pub fn ai_get_config(provider: String) -> AiConfig {
    AiConfig {
        provider: provider.clone(),
        base_url: load(&format!("ai-base-{provider}"))
            .unwrap_or_else(|| default_base(&provider).to_string()),
        model: load(&format!("ai-model-{provider}")).unwrap_or_default(),
    }
}

#[tauri::command]
pub fn ai_status(provider: String) -> AiStatus {
    AiStatus {
        has_key: load(&format!("ai-key-{provider}")).is_some(),
    }
}

fn walk<'a>(v: &'a Value, path: &[&str]) -> Option<&'a Value> {
    let mut cur = v;
    for k in path {
        cur = cur.get(*k)?;
    }
    Some(cur)
}

fn extract_stdio(v: &Value) -> Option<String> {
    for path in [
        &["data", "text"][..],
        &["data", "content"][..],
        &["text"][..],
        &["content"][..],
        &["output"][..],
        &["response"][..],
    ] {
        if let Some(s) = walk(v, path).and_then(|x| x.as_str()) {
            return Some(s.to_string());
        }
    }
    v.get("choices")
        .and_then(|c| c.get(0))
        .and_then(|c| c.get("message"))
        .and_then(|m| m.get("content"))
        .and_then(|x| x.as_str())
        .map(|s| s.to_string())
}

fn extract_gemini(v: &Value) -> Option<String> {
    for path in [&["output_text"][..], &["text"][..], &["data", "text"][..]] {
        if let Some(s) = walk(v, path).and_then(|x| x.as_str()) {
            return Some(s.to_string());
        }
    }
    if let Some(steps) = v.get("steps").and_then(|x| x.as_array()) {
        for step in steps {
            let kind = step.get("type").and_then(|x| x.as_str()).unwrap_or("");
            if kind.contains("model_output") {
                if let Some(s) = step.get("text").and_then(|x| x.as_str()) {
                    return Some(s.to_string());
                }
                if let Some(s) = step.get("content").and_then(|x| x.as_str()) {
                    return Some(s.to_string());
                }
                if let Some(parts) = step
                    .get("content")
                    .and_then(|c| c.get("parts"))
                    .and_then(|p| p.as_array())
                {
                    let joined: String = parts
                        .iter()
                        .filter_map(|p| p.get("text").and_then(|t| t.as_str()))
                        .collect::<Vec<_>>()
                        .join("\n");
                    if !joined.is_empty() {
                        return Some(joined);
                    }
                }
            }
        }
    }
    v.get("candidates")
        .and_then(|c| c.get(0))
        .and_then(|c| c.get("content"))
        .and_then(|c| c.get("parts"))
        .and_then(|p| p.get(0))
        .and_then(|p| p.get("text"))
        .and_then(|x| x.as_str())
        .map(|s| s.to_string())
}

/// Recorta o primeiro objeto JSON de uma resposta de IA (tolera cercas ```json).
pub fn extract_json_block(text: &str) -> Option<String> {
    let start = text.find('{')?;
    let end = text.rfind('}')?;
    if end <= start {
        return None;
    }
    Some(text[start..=end].to_string())
}

/// Sessão estável por processo — o Go usa para roteamento/prompt cache.
fn session_id() -> &'static str {
    static SESSION: OnceLock<String> = OnceLock::new();
    SESSION.get_or_init(|| {
        let nanos = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        format!("e-ufpel-{}-{}", std::process::id(), nanos)
    })
}

/// Remove o prefixo de config `opencode-go/` — a API espera o id puro do modelo.
fn api_model(model: &str) -> &str {
    model.strip_prefix("opencode-go/").unwrap_or(model)
}

/// Monta a URL de completion por provider (base sem barra final).
/// OpenCode Go é OpenAI-compatible: `{base}/chat/completions`.
fn endpoint(provider: &str, base: &str) -> String {
    let base = base.trim_end_matches('/');
    if provider == "gemini" {
        format!("{base}/v1beta/interactions")
    } else {
        format!("{base}/chat/completions")
    }
}

async fn complete(
    provider: &str,
    base: &str,
    model: &str,
    prompt: &str,
    key: &str,
) -> Result<String, String> {
    let url = endpoint(provider, base);
    let client = Client::new();

    if provider == "gemini" {
        let body = serde_json::json!({ "model": model, "input": prompt });
        let resp = client
            .post(url)
            .header("x-goog-api-key", key)
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("Falha de rede: {e}"))?;
        if !resp.status().is_success() {
            return Err(humanize(resp).await);
        }
        let v: Value = resp.json().await.map_err(|e| e.to_string())?;
        extract_gemini(&v).ok_or_else(|| "Resposta inesperada da Gemini.".to_string())
    } else {
        let body = serde_json::json!({
            "model": api_model(model),
            "messages": [{ "role": "user", "content": prompt }]
        });
        let resp = client
            .post(url)
            .bearer_auth(key)
            .header("x-opencode-session", session_id())
            .header(
                "user-agent",
                "e-UFPEL/0.2 (+https://github.com/eduardorwll/painel-ufpel)",
            )
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("Falha de rede: {e}"))?;
        if !resp.status().is_success() {
            return Err(humanize(resp).await);
        }
        let v: Value = resp.json().await.map_err(|e| e.to_string())?;
        extract_stdio(&v).ok_or_else(|| "Resposta inesperada do provider.".to_string())
    }
}

/// Usa a configuração salva (provider/base/model/chave) para uma completion.
/// Retorna Err quando não há chave configurada — o chamador deve ignorar o fallback.
pub async fn complete_with_defaults(prompt: String) -> Result<String, String> {
    let provider = load("ai-provider").unwrap_or_else(|| "opencode-go".to_string());
    let base = load(&format!("ai-base-{provider}"))
        .unwrap_or_else(|| default_base(&provider).to_string());
    let model = load(&format!("ai-model-{provider}"))
        .unwrap_or_else(|| "opencode-go/deepseek-v4-pro".to_string());
    let key = load(&format!("ai-key-{provider}")).ok_or("sem chave de IA configurada")?;
    complete(&provider, &base, &model, &prompt, &key).await
}

#[tauri::command]
pub async fn ai_insights(
    provider: String,
    base_url: String,
    model: String,
    prompt: String,
) -> Result<String, String> {
    let key = load(&format!("ai-key-{provider}"))
        .ok_or_else(|| "Configure a chave de IA em Configurações.".to_string())?;
    complete(&provider, &base_url, &model, &prompt, &key).await
}

async fn humanize(resp: reqwest::Response) -> String {
    let status = resp.status();
    let body = resp.text().await.unwrap_or_default();
    let hint = match status.as_u16() {
        401 | 403 => "Chave inválida ou sem permissão.",
        404 => "Endpoint/modelo não encontrado — confira a Base URL e o modelo.",
        429 => "Limite de uso atingido. Tente em instantes.",
        500..=599 => "O provedor está instável. Tente novamente.",
        _ => "Falha na requisição.",
    };
    let short: String = body.chars().take(240).collect();
    format!("{hint} (HTTP {status})\n{short}")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_opencode_endpoint() {
        assert_eq!(
            endpoint("opencode-go", "https://opencode.ai/zen/go/v1"),
            "https://opencode.ai/zen/go/v1/chat/completions"
        );
        // barra final não duplica
        assert_eq!(
            endpoint("opencode-go", "https://opencode.ai/zen/go/v1/"),
            "https://opencode.ai/zen/go/v1/chat/completions"
        );
    }

    #[test]
    fn strips_opencode_model_prefix() {
        assert_eq!(api_model("opencode-go/kimi-k3"), "kimi-k3");
        assert_eq!(api_model("kimi-k3"), "kimi-k3");
    }

    #[test]
    fn builds_gemini_endpoint() {
        assert_eq!(
            endpoint("gemini", "https://generativelanguage.googleapis.com"),
            "https://generativelanguage.googleapis.com/v1beta/interactions"
        );
        assert_eq!(
            endpoint("gemini", "https://generativelanguage.googleapis.com/"),
            "https://generativelanguage.googleapis.com/v1beta/interactions"
        );
    }

    #[test]
    fn extracts_opencode_data_text() {
        let v = serde_json::json!({ "data": { "text": "olá" } });
        assert_eq!(extract_stdio(&v).as_deref(), Some("olá"));
    }

    #[test]
    fn extracts_openai_choices() {
        let v = serde_json::json!({ "choices": [{ "message": { "content": "oi" } }] });
        assert_eq!(extract_stdio(&v).as_deref(), Some("oi"));
    }

    #[test]
    fn extracts_gemini_interactions_steps() {
        let v = serde_json::json!({
            "steps": [
                { "type": "thought", "text": "pensando" },
                { "type": "model_output", "text": "resposta" }
            ]
        });
        assert_eq!(extract_gemini(&v).as_deref(), Some("resposta"));
    }

    #[test]
    fn extracts_gemini_output_text_and_legacy() {
        let a = serde_json::json!({ "output_text": "direto" });
        assert_eq!(extract_gemini(&a).as_deref(), Some("direto"));
        let b = serde_json::json!({ "candidates": [{ "content": { "parts": [{ "text": "legado" }] } }] });
        assert_eq!(extract_gemini(&b).as_deref(), Some("legado"));
    }

    #[test]
    fn returns_none_on_unknown_shape() {
        let v = serde_json::json!({ "error": "x" });
        assert_eq!(extract_stdio(&v), None);
        assert_eq!(extract_gemini(&v), None);
    }

    #[test]
    fn extracts_json_block_with_fences() {
        let text = "Claro:\n```json\n{\"ementa\":\"x\",\"objetivos\":\"y\"}\n```\nFim.";
        assert_eq!(
            extract_json_block(text).as_deref(),
            Some("{\"ementa\":\"x\",\"objetivos\":\"y\"}")
        );
        assert_eq!(extract_json_block("sem json"), None);
    }
}
