use reqwest::Client;
use serde::Serialize;

const SERVICE: &str = "e-ufpel";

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

#[tauri::command]
pub fn ai_set_key(provider: String, key: String) -> Result<(), String> {
    save(&format!("ai-key-{provider}"), &key)
}

#[tauri::command]
pub fn ai_status(provider: String) -> AiStatus {
    AiStatus {
        has_key: load(&format!("ai-key-{provider}")).is_some(),
    }
}

fn extract_openai(v: &serde_json::Value) -> Option<String> {
    v.get("choices")?
        .get(0)?
        .get("message")?
        .get("content")?
        .as_str()
        .map(|s| s.to_string())
}

fn extract_gemini(v: &serde_json::Value) -> Option<String> {
    v.get("candidates")?
        .get(0)?
        .get("content")?
        .get("parts")?
        .get(0)?
        .get("text")?
        .as_str()
        .map(|s| s.to_string())
}

#[tauri::command]
pub async fn ai_insights(
    provider: String,
    base_url: String,
    model: String,
    prompt: String,
) -> Result<String, String> {
    let key = load(&format!("ai-key-{provider}")).ok_or("Configure a chave de IA primeiro.")?;
    let client = Client::new();

    if provider == "gemini" {
        let url = format!(
            "{}/v1beta/models/{}:generateContent?key={}",
            base_url.trim_end_matches('/'),
            model,
            key
        );
        let body = serde_json::json!({
            "contents": [{ "parts": [{ "text": prompt }] }],
            "generationConfig": { "temperature": 0.3 }
        });
        let resp = client.post(url).json(&body).send().await.map_err(|e| e.to_string())?;
        if !resp.status().is_success() {
            return Err(resp.text().await.unwrap_or_default());
        }
        let v: serde_json::Value = resp.json().await.map_err(|e| e.to_string())?;
        extract_gemini(&v).ok_or_else(|| "Resposta inesperada da Gemini".to_string())
    } else {
        let url = format!("{}/chat/completions", base_url.trim_end_matches('/'));
        let body = serde_json::json!({
            "model": model,
            "messages": [{ "role": "user", "content": prompt }],
            "temperature": 0.3
        });
        let resp = client
            .post(url)
            .bearer_auth(&key)
            .json(&body)
            .send()
            .await
            .map_err(|e| e.to_string())?;
        if !resp.status().is_success() {
            return Err(resp.text().await.unwrap_or_default());
        }
        let v: serde_json::Value = resp.json().await.map_err(|e| e.to_string())?;
        extract_openai(&v).ok_or_else(|| "Resposta inesperada do provider".to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn extracts_openai_content() {
        let v = serde_json::json!({
            "choices": [{ "message": { "content": "olá" } }]
        });
        assert_eq!(extract_openai(&v).as_deref(), Some("olá"));
    }

    #[test]
    fn extracts_gemini_text() {
        let v = serde_json::json!({
            "candidates": [{ "content": { "parts": [{ "text": "olá" }] } }]
        });
        assert_eq!(extract_gemini(&v).as_deref(), Some("olá"));
    }

    #[test]
    fn returns_none_on_unknown_shape() {
        let v = serde_json::json!({ "error": "x" });
        assert_eq!(extract_openai(&v), None);
        assert_eq!(extract_gemini(&v), None);
    }
}
