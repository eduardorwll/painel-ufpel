//! Lê a chave de IA do MESMO keyring que o app usa e imprime no stdout.
//!
//! Uso (dev): `cargo run --quiet --bin export_key -- opencode-go`
//! O app grava em `service = "e-ufpel"`, `user = "ai-key-{provider}"`.
fn main() {
    let provider = std::env::args().nth(1).unwrap_or_else(|| "opencode-go".to_string());
    let user = format!("ai-key-{provider}");
    match keyring::Entry::new("e-ufpel", &user).and_then(|e| e.get_password()) {
        Ok(key) if !key.trim().is_empty() => println!("{}", key.trim()),
        _ => std::process::exit(1),
    }
}
