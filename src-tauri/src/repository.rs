use crate::models::{AcademicCalendar, Course, Discipline, GradeOficial};
use rusqlite::{params, Connection};

pub fn init(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS course (codigo TEXT PRIMARY KEY, data TEXT NOT NULL);
         CREATE TABLE IF NOT EXISTS discipline (codigo TEXT PRIMARY KEY, data TEXT NOT NULL);
         CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);",
    )?;
    Ok(())
}

pub fn now() -> String {
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    secs.to_string()
}

pub fn save_course(conn: &Connection, course: &Course) -> rusqlite::Result<()> {
    let json = serde_json::to_string(course).unwrap_or_default();
    conn.execute(
        "INSERT OR REPLACE INTO course (codigo, data) VALUES (?1, ?2)",
        params![course.codigo, json],
    )?;
    conn.execute(
        "INSERT OR REPLACE INTO meta (key, value) VALUES ('last_scrape', ?1)",
        params![now()],
    )?;
    Ok(())
}

pub fn load_course(conn: &Connection) -> Option<Course> {
    let mut stmt = conn.prepare("SELECT data FROM course LIMIT 1").ok()?;
    let json: Option<String> = stmt.query_row([], |r| r.get(0)).ok();
    json.and_then(|j| serde_json::from_str(&j).ok())
}

pub fn save_discipline(conn: &Connection, d: &Discipline) -> rusqlite::Result<()> {
    let json = serde_json::to_string(d).unwrap_or_default();
    conn.execute(
        "INSERT OR REPLACE INTO discipline (codigo, data) VALUES (?1, ?2)",
        params![d.codigo, json],
    )?;
    Ok(())
}

pub fn load_discipline(conn: &Connection, codigo: &str) -> Option<Discipline> {
    let mut stmt = conn
        .prepare("SELECT data FROM discipline WHERE codigo = ?1")
        .ok()?;
    let json: Option<String> = stmt.query_row([codigo], |r| r.get(0)).ok();
    json.and_then(|j| serde_json::from_str(&j).ok())
}

pub fn last_scrape(conn: &Connection) -> Option<String> {
    let mut stmt = conn.prepare("SELECT value FROM meta WHERE key = 'last_scrape'").ok()?;
    stmt.query_row([], |r| r.get(0)).ok()
}

pub fn save_calendar(conn: &Connection, cal: &AcademicCalendar) -> rusqlite::Result<()> {
    let json = serde_json::to_string(cal).unwrap_or_default();
    conn.execute(
        "INSERT OR REPLACE INTO meta (key, value) VALUES ('calendar', ?1)",
        params![json],
    )?;
    Ok(())
}

pub fn load_calendar(conn: &Connection) -> Option<AcademicCalendar> {
    let mut stmt = conn
        .prepare("SELECT value FROM meta WHERE key = 'calendar'")
        .ok()?;
    let json: Option<String> = stmt.query_row([], |r| r.get(0)).ok();
    json.and_then(|j| serde_json::from_str(&j).ok())
}

pub fn save_historico(conn: &Connection, historico: &[GradeOficial]) -> rusqlite::Result<()> {
    let json = serde_json::to_string(historico).unwrap_or_default();
    conn.execute(
        "INSERT OR REPLACE INTO meta (key, value) VALUES ('historico', ?1)",
        params![json],
    )?;
    Ok(())
}

pub fn load_historico(conn: &Connection) -> Option<Vec<GradeOficial>> {
    let mut stmt = conn
        .prepare("SELECT value FROM meta WHERE key = 'historico'")
        .ok()?;
    let json: Option<String> = stmt.query_row([], |r| r.get(0)).ok();
    json.and_then(|j| serde_json::from_str(&j).ok())
}
