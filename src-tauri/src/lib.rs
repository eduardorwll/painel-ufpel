mod ai;
mod calendario;
mod commands;
mod google;
mod models;
mod repository;
mod scraper;
// Consumido a partir de A2 (scraper-cursos); os testes já cobrem o contrato.
#[allow(dead_code)]
mod scraper_core;
mod servidor;

use commands::Db;
use rusqlite::Connection;
use std::sync::Mutex;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let dir = app.path().app_data_dir().expect("app data dir");
            std::fs::create_dir_all(&dir).ok();
            let conn = Connection::open(dir.join("painel.db")).expect("open sqlite");
            repository::init(&conn).ok();
            app.manage(Db(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_course,
            commands::scrape_course,
            commands::get_disciplina,
            commands::data_status,
            commands::get_calendario,
            commands::scrape_calendario,
            commands::get_calendar_years,
            commands::get_professor,
            commands::scrape_professor,
            commands::save_user_state,
            commands::load_user_state,
            commands::save_grade_oficial,
            commands::get_grade_oficial,
            commands::list_historico,
            commands::export_ics,
            google::google_set_credentials,
            google::google_status,
            google::google_connect,
            google::google_add_events,
            ai::ai_set_key,
            ai::ai_set_config,
            ai::ai_get_config,
            ai::ai_status,
            ai::ai_insights,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
