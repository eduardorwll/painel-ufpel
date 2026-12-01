use reqwest::Client;
use serde::Serialize;
use serde_json::Value;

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
    save(&format!("ai-base-{provider}"), &base_url)?;
    save(&format!("ai-model-{provider}"), &model)?;
    Ok(())
}

#[tauri::command]
pub fn ai_get_config(provider: String) -> AiConfig {
    let default_base = if provider == "gemini" {
        GEMINI_DEFAULT_BASE
    } else {
        OPENCODE_DEFAULT_BASE
    };
    AiConfig {
        provider: provider.clone(),
        base_url: load(&format!("ai-base-{provider}")).unwrap_or_else(|| default_base.to_string()),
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

/// Extrai texto de respostas OpenAI-compatible / opencode (`data.text`) e variações.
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

/// Extrai texto da Interactions API (`steps[] -> model_output`) e do legado generateContent.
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
    // Legado generateContent
    v.get("candidates")
        .and_then(|c| c.get(0))
        .and_then(|c| c.get("content"))
        .and_then(|c| c.get("parts"))
        .and_then(|p| p.get(0))
        .and_then(|p| p.get("text"))
        .and_then(|x| x.as_str())
        .map(|s| s.to_string())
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
    let base = base_url.trim_end_matches('/');
    let client = Client::new();

    if provider == "gemini" {
        // Interactions API (GA 2026): POST /v1beta/interactions  { model, input }
        let url = format!("{base}/v1beta/interactions");
        let body = serde_json::json!({ "model": model, "input": prompt });
        let resp = client
            .post(url)
            .header("x-goog-api-key", &key)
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
        // opencode: POST /api/experimental/generate/text  { prompt, model }
        let url = format!("{base}/api/experimental/generate/text");
        let body = serde_json::json!({ "prompt": prompt, "model": model });
        let resp = client
            .post(url)
            .bearer_auth(&key)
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

/// Converte um erro HTTP em mensagem legível (sem silêncio).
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
}
