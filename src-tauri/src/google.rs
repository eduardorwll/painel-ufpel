use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use rand::Rng;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tauri::{AppHandle, Emitter};

const AUTH_URL: &str = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL: &str = "https://oauth2.googleapis.com/token";
const SCOPE: &str = "https://www.googleapis.com/auth/calendar.events";
const SERVICE: &str = "e-ufpel";

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GoogleStatus {
    pub has_credentials: bool,
    pub connected: bool,
}

#[derive(Deserialize)]
struct TokenResponse {
    access_token: String,
    #[serde(default)]
    refresh_token: Option<String>,
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EventInput {
    pub summary: String,
    pub description: Option<String>,
    pub start: String,
    pub end: String,
    pub rrule: Option<String>,
    pub exdates: Option<Vec<String>>,
}

fn entry(key: &str) -> Result<keyring::Entry, String> {
    keyring::Entry::new(SERVICE, key).map_err(|e| e.to_string())
}

fn save(key: &str, val: &str) -> Result<(), String> {
    entry(key)?.set_password(val).map_err(|e| e.to_string())
}

fn load(key: &str) -> Option<String> {
    entry(key).ok()?.get_password().ok()
}

fn pkce() -> (String, String) {
    let mut rng = rand::thread_rng();
    let charset = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
    let verifier: String = (0..64)
        .map(|_| charset[rng.gen_range(0..charset.len())] as char)
        .collect();
    let challenge = URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()));
    (verifier, challenge)
}

fn random_state() -> String {
    let mut rng = rand::thread_rng();
    (0..24)
        .map(|_| format!("{:x}", rng.gen_range(0..16u8)))
        .collect()
}

fn build_auth_url(client_id: &str, redirect_uri: &str, challenge: &str, state: &str) -> String {
    format!(
        "{AUTH_URL}?client_id={}&redirect_uri={}&response_type=code&scope={}&code_challenge={}&code_challenge_method=S256&access_type=offline&prompt=consent&state={}",
        urlencoding::encode(client_id),
        urlencoding::encode(redirect_uri),
        urlencoding::encode(SCOPE),
        urlencoding::encode(challenge),
        urlencoding::encode(state),
    )
}

fn parse_query(url: &str, key: &str) -> Option<String> {
    let query = url.split('?').nth(1)?;
    for pair in query.split('&') {
        let mut kv = pair.splitn(2, '=');
        if kv.next() == Some(key) {
            let v = kv.next()?;
            return Some(
                urlencoding::decode(v)
                    .map(|c| c.into_owned())
                    .unwrap_or_else(|_| v.to_string()),
            );
        }
    }
    None
}

async fn exchange_code(
    client_id: &str,
    redirect_uri: &str,
    verifier: &str,
    code: &str,
) -> Result<TokenResponse, String> {
    let client_secret = load("google-client-secret").ok_or("Sem client secret configurado")?;
    let params = [
        ("client_id", client_id),
        ("client_secret", client_secret.as_str()),
        ("code", code),
        ("code_verifier", verifier),
        ("grant_type", "authorization_code"),
        ("redirect_uri", redirect_uri),
    ];
    let resp = Client::new()
        .post(TOKEN_URL)
        .form(&params)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        return Err(format!(
            "token endpoint: {}",
            resp.text().await.unwrap_or_default()
        ));
    }
    resp.json::<TokenResponse>().await.map_err(|e| e.to_string())
}

async fn refresh_access_token(
    client_id: &str,
    client_secret: &str,
    refresh: &str,
) -> Result<String, String> {
    let params = [
        ("client_id", client_id),
        ("client_secret", client_secret),
        ("refresh_token", refresh),
        ("grant_type", "refresh_token"),
    ];
    let resp = Client::new()
        .post(TOKEN_URL)
        .form(&params)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        return Err(resp.text().await.unwrap_or_default());
    }
    let t: TokenResponse = resp.json().await.map_err(|e| e.to_string())?;
    Ok(t.access_token)
}

#[tauri::command]
pub fn google_set_credentials(client_id: String, client_secret: String) -> Result<(), String> {
    save("google-client-id", &client_id)?;
    save("google-client-secret", &client_secret)?;
    Ok(())
}

#[tauri::command]
pub fn google_status() -> GoogleStatus {
    let has_credentials =
        load("google-client-id").is_some() && load("google-client-secret").is_some();
    let connected = load("google-refresh-token").is_some();
    GoogleStatus {
        has_credentials,
        connected,
    }
}

#[tauri::command]
pub async fn google_connect(app: AppHandle) -> Result<String, String> {
    let client_id = load("google-client-id").ok_or("Configure o Client ID/Secret primeiro.")?;
    let server = tiny_http::Server::http("127.0.0.1:0").map_err(|e| e.to_string())?;
    let port = server
        .server_addr()
        .to_ip()
        .ok_or("Não foi possível obter a porta de callback")?
        .port();
    let redirect_uri = format!("http://127.0.0.1:{}/callback", port);
    let (verifier, challenge) = pkce();
    let state_val = random_state();
    let url = build_auth_url(&client_id, &redirect_uri, &challenge, &state_val);

    let app2 = app.clone();
    std::thread::spawn(move || {
        if let Ok(req) = server.recv() {
            let raw = req.url().to_string();
            let code = parse_query(&raw, "code");
            let got_state = parse_query(&raw, "state");
            let valid = got_state.as_deref() == Some(state_val.as_str());
            let body = if valid && code.is_some() {
                "<html><body style='font-family:sans-serif;padding:24px'>Autorizado! Pode fechar esta aba e voltar ao e-UFPEL.</body></html>"
            } else {
                "<html><body style='font-family:sans-serif;padding:24px'>Falha na autorização.</body></html>"
            };
            let header = tiny_http::Header::from_bytes(
                &b"Content-Type"[..],
                &b"text/html; charset=utf-8"[..],
            )
            .unwrap();
            let _ = req.respond(tiny_http::Response::from_string(body).with_header(header));

            if valid {
                if let Some(code) = code {
                    let result = tauri::async_runtime::block_on(exchange_code(
                        &client_id,
                        &redirect_uri,
                        &verifier,
                        &code,
                    ));
                    match result {
                        Ok(tokens) => {
                            let _ = save("google-access-token", &tokens.access_token);
                            if let Some(rt) = tokens.refresh_token {
                                let _ = save("google-refresh-token", &rt);
                            }
                            let _ = app2.emit("google-connected", true);
                        }
                        Err(e) => {
                            let _ = app2.emit("google-error", e);
                        }
                    }
                }
            }
        }
    });

    Ok(url)
}

#[tauri::command]
pub async fn google_add_events(events: Vec<EventInput>) -> Result<usize, String> {
    let client_id = load("google-client-id").ok_or("Sem credenciais do Google")?;
    let client_secret = load("google-client-secret").ok_or("Sem credenciais do Google")?;
    let refresh = load("google-refresh-token").ok_or("Não conectado ao Google")?;
    let access = refresh_access_token(&client_id, &client_secret, &refresh).await?;

    let client = Client::new();
    let mut count = 0usize;
    for ev in events {
        let mut body = serde_json::json!({
            "summary": ev.summary,
            "start": { "dateTime": ev.start, "timeZone": "America/Sao_Paulo" },
            "end": { "dateTime": ev.end, "timeZone": "America/Sao_Paulo" },
        });
        if let Some(d) = ev.description {
            body["description"] = serde_json::Value::String(d);
        }
        let mut recurrence: Vec<String> = Vec::new();
        if let Some(r) = ev.rrule {
            recurrence.push(r);
        }
        if let Some(ex) = ev.exdates {
            recurrence.extend(ex);
        }
        if !recurrence.is_empty() {
            body["recurrence"] = serde_json::Value::Array(
                recurrence.into_iter().map(serde_json::Value::String).collect(),
            );
        }

        let resp = client
            .post("https://www.googleapis.com/calendar/v3/calendars/primary/events")
            .bearer_auth(&access)
            .json(&body)
            .send()
            .await
            .map_err(|e| e.to_string())?;
        if resp.status().is_success() {
            count += 1;
        }
    }
    Ok(count)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn auth_url_has_pkce_and_scope() {
        let url = build_auth_url("cid", "http://127.0.0.1:8080/callback", "challenge", "st");
        assert!(url.contains("code_challenge_method=S256"));
        assert!(url.contains("access_type=offline"));
        assert!(url.contains("calendar.events"));
    }

    #[test]
    fn parse_query_extracts_code_and_state() {
        assert_eq!(
            parse_query("/callback?code=abc&state=xyz", "code").as_deref(),
            Some("abc")
        );
        assert_eq!(
            parse_query("/callback?code=abc&state=xyz", "state").as_deref(),
            Some("xyz")
        );
        assert_eq!(parse_query("/callback?code=abc", "nope"), None);
    }
}
