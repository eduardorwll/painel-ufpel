use crate::models::{Course, Discipline};
use crate::{repository, scraper};
use rusqlite::Connection;
use serde::Serialize;
use std::sync::Mutex;
use tauri::State;

pub struct Db(pub Mutex<Connection>);

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DataStatus {
    pub has_course: bool,
    pub last_scrape: Option<String>,
    pub disciplinas: usize,
}

#[tauri::command]
pub fn get_course(db: State<'_, Db>) -> Result<Course, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    repository::load_course(&conn).ok_or_else(|| "sem dados: rode scrape_course".to_string())
}

#[tauri::command]
pub async fn scrape_course(db: State<'_, Db>) -> Result<Course, String> {
    let html = scraper::fetch_course_html().await.map_err(|e| e.to_string())?;
    let turmas = scraper::parse_course_turmas(&html);
    let course = scraper::parse_course(&html, turmas);
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        repository::save_course(&conn, &course).map_err(|e| e.to_string())?;
    }
    Ok(course)
}

#[tauri::command]
pub async fn get_disciplina(db: State<'_, Db>, codigo: String) -> Result<Discipline, String> {
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        if let Some(d) = repository::load_discipline(&conn, &codigo) {
            return Ok(d);
        }
    }
    let html = scraper::fetch_discipline_html(&codigo)
        .await
        .map_err(|e| e.to_string())?;
    let d = scraper::parse_discipline(&html, &codigo)
        .ok_or_else(|| "falha ao interpretar a disciplina".to_string())?;
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        repository::save_discipline(&conn, &d).map_err(|e| e.to_string())?;
    }
    Ok(d)
}

#[tauri::command]
pub fn data_status(db: State<'_, Db>) -> Result<DataStatus, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    let has_course = repository::load_course(&conn).is_some();
    let last_scrape = repository::last_scrape(&conn);
    let disciplinas = repository::load_course(&conn)
        .map(|c| {
            c.semestres.iter().map(|s| s.disciplinas.len()).sum::<usize>()
                + c.optativas.len()
                + c.complementares.len()
        })
        .unwrap_or(0);
    Ok(DataStatus {
        has_course,
        last_scrape,
        disciplinas,
    })
}
