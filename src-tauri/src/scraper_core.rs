use rusqlite::{params, Connection, OptionalExtension};

/// TTL padrão: 1 dia (re-busca só se o dado for mais velho que isto).
pub const TTL_1D: i64 = 86_400;
/// GC padrão: 2 meses (remove páginas não acessadas há mais tempo que isto).
pub const GC_DEFAULT: i64 = 60 * 86_400;

/// Segundos Unix — relógio injetável nos testes das funções de cache.
pub fn now_secs() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

/// Cria a tabela de cache de scraping (uma linha por URL).
pub fn init(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS scraped (
            url         TEXT PRIMARY KEY,
            kind        TEXT NOT NULL,
            id          TEXT NOT NULL,
            json        TEXT NOT NULL,
            fetched_at  INTEGER NOT NULL,
            last_access INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_scraped_kind ON scraped(kind);
        CREATE INDEX IF NOT EXISTS idx_scraped_last_access ON scraped(last_access);
        CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value INTEGER NOT NULL);",
    )
}

/// Grava/atualiza uma página raspada (upsert por URL).
pub fn put(
    conn: &Connection,
    url: &str,
    kind: &str,
    id: &str,
    json: &str,
    now: i64,
) -> rusqlite::Result<()> {
    conn.execute(
        "INSERT INTO scraped (url, kind, id, json, fetched_at, last_access)
         VALUES (?1, ?2, ?3, ?4, ?5, ?5)
         ON CONFLICT(url) DO UPDATE SET
            kind = excluded.kind,
            id = excluded.id,
            json = excluded.json,
            fetched_at = excluded.fetched_at,
            last_access = excluded.last_access",
        params![url, kind, id, json, now],
    )?;
    // Versão da base: permite indexação incremental/lazy do chat.
    conn.execute(
        "INSERT INTO meta(key, value) VALUES('scraped_version', 1)
         ON CONFLICT(key) DO UPDATE SET value = value + 1",
        [],
    )?;
    Ok(())
}

/// Quantas páginas de um tipo estão em cache (para o `scrape_status`).
pub fn count_kind(conn: &Connection, kind: &str) -> rusqlite::Result<i64> {
    conn.query_row(
        "SELECT COUNT(*) FROM scraped WHERE kind = ?1",
        params![kind],
        |r| r.get(0),
    )
}

/// Versão atual da base raspada (incrementa a cada `put`).
pub fn version(conn: &Connection) -> rusqlite::Result<i64> {
    conn.query_row("SELECT value FROM meta WHERE key = 'scraped_version'", [], |r| {
        r.get(0)
    })
    .optional()
    .map(|v| v.unwrap_or(0))
}

/// Lê do cache se o dado ainda estiver dentro do TTL; atualiza `last_access`.
/// Retorna `None` quando não existe ou está vencido (o chamador re-busca).
pub fn get(
    conn: &Connection,
    url: &str,
    now: i64,
    ttl: i64,
) -> rusqlite::Result<Option<String>> {
    let row: Option<(String, i64)> = conn
        .query_row(
            "SELECT json, fetched_at FROM scraped WHERE url = ?1",
            params![url],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .optional()?;

    match row {
        Some((json, fetched_at)) if now - fetched_at <= ttl => {
            conn.execute(
                "UPDATE scraped SET last_access = ?2 WHERE url = ?1",
                params![url, now],
            )?;
            Ok(Some(json))
        }
        _ => Ok(None),
    }
}

/// Remove todo o cache de scraping EXCETO o curso configurado (RQ-14).
pub fn clear_except(conn: &Connection, curso_codigo: &str) -> rusqlite::Result<usize> {
    let n = conn.execute(
        "DELETE FROM scraped WHERE NOT (kind = 'cursos' AND id = ?1)",
        params![curso_codigo],
    )?;
    // Base mudou: o índice do chat deve ser reconstruído no próximo uso.
    conn.execute(
        "INSERT INTO meta(key, value) VALUES('scraped_version', 1)
         ON CONFLICT(key) DO UPDATE SET value = value + 1",
        [],
    )?;
    Ok(n)
}

/// Período de retenção do GC em dias (default 60 = 2 meses).
pub fn gc_days(conn: &Connection) -> rusqlite::Result<i64> {
    conn.query_row("SELECT value FROM meta WHERE key = 'gc_days'", [], |r| r.get(0))
        .optional()
        .map(|v| v.unwrap_or(GC_DEFAULT / 86_400))
}

pub fn set_gc_days(conn: &Connection, days: i64) -> rusqlite::Result<()> {
    let days = days.max(1);
    conn.execute(
        "INSERT INTO meta(key, value) VALUES('gc_days', ?1)
         ON CONFLICT(key) DO UPDATE SET value = ?1",
        params![days],
    )?;
    Ok(())
}

/// Garbage collector: remove páginas não acessadas há mais de `max_age` segundos.
/// Retorna quantas linhas foram removidas.
pub fn gc(conn: &Connection, now: i64, max_age: i64) -> rusqlite::Result<usize> {
    conn.execute(
        "DELETE FROM scraped WHERE last_access < ?1",
        params![now - max_age],
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    fn db() -> Connection {
        let c = Connection::open_in_memory().unwrap();
        init(&c).unwrap();
        c
    }

    #[test]
    fn put_then_get_within_ttl_returns_json() {
        let c = db();
        put(&c, "u1", "projetos", "p1", "{\"a\":1}", 1_000).unwrap();
        let got = get(&c, "u1", 1_000 + 3_600, TTL_1D).unwrap();
        assert_eq!(got.as_deref(), Some("{\"a\":1}"));
    }

    #[test]
    fn get_after_ttl_returns_none() {
        let c = db();
        put(&c, "u1", "projetos", "p1", "{}", 1_000).unwrap();
        assert!(get(&c, "u1", 1_000 + TTL_1D + 1, TTL_1D).unwrap().is_none());
    }

    #[test]
    fn get_unknown_url_returns_none() {
        let c = db();
        assert!(get(&c, "nope", 0, TTL_1D).unwrap().is_none());
    }

    #[test]
    fn get_updates_last_access() {
        let c = db();
        put(&c, "u1", "cursos", "3900", "{}", 1_000).unwrap();
        let _ = get(&c, "u1", 5_000, TTL_1D).unwrap();
        let la: i64 = c
            .query_row("SELECT last_access FROM scraped WHERE url='u1'", [], |r| r.get(0))
            .unwrap();
        assert_eq!(la, 5_000);
    }

    #[test]
    fn put_replaces_existing_row() {
        let c = db();
        put(&c, "u1", "cursos", "3900", "old", 1_000).unwrap();
        put(&c, "u1", "cursos", "3900", "new", 1_500).unwrap();
        let got = get(&c, "u1", 1_500, TTL_1D).unwrap();
        assert_eq!(got.as_deref(), Some("new"));
        let n: i64 = c
            .query_row("SELECT COUNT(*) FROM scraped", [], |r| r.get(0))
            .unwrap();
        assert_eq!(n, 1);
    }

    #[test]
    fn gc_removes_only_stale_rows() {
        let c = db();
        put(&c, "velho", "projetos", "p1", "{}", 1_000).unwrap();
        put(&c, "novo", "projetos", "p2", "{}", 9_000).unwrap();
        // now = 10_000, max_age = 5_000 → remove last_access < 5_000
        let removed = gc(&c, 10_000, 5_000).unwrap();
        assert_eq!(removed, 1);
        let n: i64 = c
            .query_row("SELECT COUNT(*) FROM scraped", [], |r| r.get(0))
            .unwrap();
        assert_eq!(n, 1);
    }

    #[test]
    fn clear_except_keeps_only_configured_course() {
        let c = db();
        put(&c, "c3900", "cursos", "3900", "{}", 1_000).unwrap();
        put(&c, "c3910", "cursos", "3910", "{}", 1_000).unwrap();
        put(&c, "p1", "projetos", "p1", "{}", 1_000).unwrap();
        let removed = clear_except(&c, "3900").unwrap();
        assert_eq!(removed, 2);
        let n: i64 = c.query_row("SELECT COUNT(*) FROM scraped", [], |r| r.get(0)).unwrap();
        assert_eq!(n, 1);
        assert!(get(&c, "c3900", 1_000, TTL_1D).unwrap().is_some());
    }

    #[test]
    fn count_kind_counts_per_type() {
        let c = db();
        put(&c, "c1", "cursos", "3900", "{}", 1).unwrap();
        put(&c, "p1", "projetos", "p1", "{}", 1).unwrap();
        put(&c, "p2", "projetos", "p2", "{}", 1).unwrap();
        assert_eq!(count_kind(&c, "cursos").unwrap(), 1);
        assert_eq!(count_kind(&c, "projetos").unwrap(), 2);
        assert_eq!(count_kind(&c, "unidades").unwrap(), 0);
    }

    #[test]
    fn gc_days_defaults_and_persists() {
        let c = db();
        assert_eq!(gc_days(&c).unwrap(), 60);
        set_gc_days(&c, 90).unwrap();
        assert_eq!(gc_days(&c).unwrap(), 90);
    }

    #[test]
    fn gc_keeps_recently_touched_row() {
        let c = db();
        put(&c, "u1", "projetos", "p1", "{}", 1_000).unwrap();
        let _ = get(&c, "u1", 9_500, TTL_1D).unwrap(); // touch
        let removed = gc(&c, 10_000, 5_000).unwrap();
        assert_eq!(removed, 0);
    }
}
