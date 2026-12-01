use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

/// Resultado de busca no índice local (base do chat de IA — D4).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatHit {
    pub url: String,
    pub kind: String,
    pub id: String,
    pub title: String,
    pub snippet: String,
}

/// Tabela de índice de busca sobre a base raspada (`scraped`).
/// `search_text` é normalizado (sem acento, minúsculo) para busca tolerante.
pub fn init(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS chat_index (
            url         TEXT PRIMARY KEY,
            kind        TEXT NOT NULL,
            id          TEXT NOT NULL,
            title       TEXT NOT NULL,
            text        TEXT NOT NULL,
            search_text TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_chat_kind ON chat_index(kind);
        CREATE INDEX IF NOT EXISTS idx_chat_search ON chat_index(search_text);",
    )
}

fn norm_search(s: &str) -> String {
    s.chars()
        .flat_map(|c| {
            let lower: String = c.to_lowercase().collect();
            lower
                .chars()
                .map(|ch| match ch {
                    'á' | 'à' | 'â' | 'ã' | 'ä' => 'a',
                    'é' | 'è' | 'ê' | 'ë' => 'e',
                    'í' | 'ì' | 'î' | 'ï' => 'i',
                    'ó' | 'ò' | 'ô' | 'õ' | 'ö' => 'o',
                    'ú' | 'ù' | 'û' | 'ü' => 'u',
                    'ç' => 'c',
                    _ => ch,
                })
                .collect::<Vec<char>>()
        })
        .collect()
}

fn flatten(v: &serde_json::Value, out: &mut Vec<String>) {
    match v {
        serde_json::Value::String(s) => {
            let t = s.trim();
            if !t.is_empty() {
                out.push(t.to_string());
            }
        }
        serde_json::Value::Array(a) => a.iter().for_each(|x| flatten(x, out)),
        serde_json::Value::Object(m) => m.values().for_each(|x| flatten(x, out)),
        _ => {}
    }
}

fn title_of(v: &serde_json::Value) -> Option<String> {
    if let serde_json::Value::Object(m) = v {
        for k in ["nome", "titulo", "title", "h1"] {
            if let Some(serde_json::Value::String(s)) = m.get(k) {
                let t = s.trim();
                if !t.is_empty() {
                    return Some(t.to_string());
                }
            }
        }
    }
    None
}

fn indexed_version(conn: &Connection) -> rusqlite::Result<i64> {
    conn.query_row("SELECT value FROM meta WHERE key = 'chat_index_version'", [], |r| r.get(0))
        .optional()
        .map(|v| v.unwrap_or(0))
}

fn set_indexed_version(conn: &Connection, v: i64) -> rusqlite::Result<()> {
    conn.execute(
        "INSERT INTO meta(key, value) VALUES('chat_index_version', ?1)
         ON CONFLICT(key) DO UPDATE SET value = ?1",
        params![v],
    )?;
    Ok(())
}

/// Garante que o índice reflita a base raspada (chamado antes de buscar/responder).
/// Retorna `true` se reindexou.
pub fn ensure_fresh(conn: &Connection) -> rusqlite::Result<bool> {
    crate::scraper_core::init(conn)?;
    init(conn)?;
    let scraped = crate::scraper_core::version(conn)?;
    if scraped != indexed_version(conn)? {
        reindex(conn)?;
        return Ok(true);
    }
    Ok(false)
}

/// Reconstrói o índice a partir de `scraped` (idempotente). Retorna nº de páginas.
pub fn reindex(conn: &Connection) -> rusqlite::Result<usize> {
    init(conn)?;
    let mut stmt = conn.prepare("SELECT url, kind, id, json FROM scraped")?;
    let rows: Vec<(String, String, String, String)> = stmt
        .query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)))?
        .collect::<Result<_, _>>()?;
    drop(stmt);

    let mut n = 0;
    for (url, kind, id, json) in rows {
        let v: serde_json::Value = serde_json::from_str(&json).unwrap_or(serde_json::Value::Null);
        let mut parts = Vec::new();
        flatten(&v, &mut parts);
        let text = parts.join(" ");
        let title = title_of(&v).unwrap_or_else(|| url.clone());
        let search_text = norm_search(&format!("{title} {text}"));
        conn.execute(
            "INSERT INTO chat_index (url, kind, id, title, text, search_text)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)
             ON CONFLICT(url) DO UPDATE SET
                kind = excluded.kind, id = excluded.id, title = excluded.title,
                text = excluded.text, search_text = excluded.search_text",
            params![url, kind, id, title, text, search_text],
        )?;
        n += 1;
    }
    set_indexed_version(conn, crate::scraper_core::version(conn)?)?;
    Ok(n)
}

/// Busca tolerante (sem acento, minúscula) no índice local.
pub fn search(conn: &Connection, query: &str, limit: usize) -> rusqlite::Result<Vec<ChatHit>> {
    let q = norm_search(query.trim());
    if q.is_empty() {
        return Ok(Vec::new());
    }
    let like = format!("%{q}%");
    let mut stmt = conn.prepare(
        "SELECT url, kind, id, title, substr(text, 1, 240)
         FROM chat_index
         WHERE search_text LIKE ?1
         ORDER BY length(title) ASC
         LIMIT ?2",
    )?;
    let rows = stmt.query_map(params![like, limit as i64], |r| {
        Ok(ChatHit {
            url: r.get(0)?,
            kind: r.get(1)?,
            id: r.get(2)?,
            title: r.get(3)?,
            snippet: r.get(4)?,
        })
    })?;
    rows.collect()
}

/// Resposta determinística quando não há IA configurada (fallback local).
pub fn local_answer(hits: &[ChatHit]) -> String {
    if hits.is_empty() {
        return "Nada encontrado na base local. Posso buscar no portal se você permitir.".to_string();
    }
    let mut out = String::from("Resultados da base local:\n");
    for h in hits {
        out.push_str(&format!("- {} — {}\n", h.title, h.url));
    }
    out.trim_end().to_string()
}

pub fn count(conn: &Connection) -> rusqlite::Result<i64> {
    conn.query_row("SELECT COUNT(*) FROM chat_index", [], |r| r.get(0))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::scraper_core;

    fn db() -> Connection {
        let c = Connection::open_in_memory().unwrap();
        scraper_core::init(&c).unwrap();
        init(&c).unwrap();
        c
    }

    fn put(c: &Connection, url: &str, kind: &str, id: &str, json: &str) {
        scraper_core::put(c, url, kind, id, json, 1_000).unwrap();
    }

    #[test]
    fn reindex_counts_pages() {
        let c = db();
        put(&c, "u1", "unidades", "386", r#"{"nome":"Departamento de Física"}"#);
        put(&c, "u2", "cursos", "3900", r#"{"nome":"Ciência da Computação"}"#);
        assert_eq!(reindex(&c).unwrap(), 2);
        assert_eq!(count(&c).unwrap(), 2);
    }

    #[test]
    fn search_is_accent_and_case_insensitive() {
        let c = db();
        put(
            &c,
            "u1",
            "unidades",
            "386",
            r#"{"nome":"Departamento de Física","descricao":"Órgão da estrutura"}"#,
        );
        reindex(&c).unwrap();

        let hit = search(&c, "fisica", 10).unwrap();
        assert_eq!(hit.len(), 1);
        assert_eq!(hit[0].title, "Departamento de Física");

        assert_eq!(search(&c, "FÍSICA", 10).unwrap().len(), 1);
        assert_eq!(search(&c, "orgao", 10).unwrap().len(), 1);
        assert!(search(&c, "inexistente", 10).unwrap().is_empty());
    }

    #[test]
    fn search_respects_limit_and_empty_query() {
        let c = db();
        for i in 0..5 {
            put(
                &c,
                &format!("u{i}"),
                "projetos",
                &format!("p{i}"),
                r#"{"titulo":"Projeto de Computação"}"#,
            );
        }
        reindex(&c).unwrap();
        assert_eq!(search(&c, "computacao", 2).unwrap().len(), 2);
        assert!(search(&c, "   ", 10).unwrap().is_empty());
    }

    #[test]
    fn local_answer_mentions_hits_or_empty() {
        assert!(local_answer(&[]).contains("Nada encontrado"));
        let hits = vec![ChatHit {
            url: "/unidades/id/386".into(),
            kind: "unidades".into(),
            id: "386".into(),
            title: "Departamento de Física".into(),
            snippet: "DF".into(),
        }];
        let a = local_answer(&hits);
        assert!(a.contains("Departamento de Física"));
        assert!(a.contains("/unidades/id/386"));
    }

    #[test]
    fn ensure_fresh_reindexes_only_when_base_changes() {
        let c = db();
        put(&c, "u1", "cursos", "3900", r#"{"nome":"Ciência da Computação"}"#);
        assert!(ensure_fresh(&c).unwrap(), "primeira vez deve indexar");
        assert!(!ensure_fresh(&c).unwrap(), "sem mudança não reindexa");

        put(&c, "u2", "unidades", "386", r#"{"nome":"Departamento de Física"}"#);
        assert!(ensure_fresh(&c).unwrap(), "novo scrape deve reindexar");
        assert_eq!(search(&c, "fisica", 10).unwrap().len(), 1);
    }

    #[test]
    fn reindex_is_idempotent() {
        let c = db();
        put(&c, "u1", "cursos", "3900", r#"{"nome":"Ciência da Computação"}"#);
        assert_eq!(reindex(&c).unwrap(), 1);
        assert_eq!(reindex(&c).unwrap(), 1);
        assert_eq!(count(&c).unwrap(), 1);
    }
}
