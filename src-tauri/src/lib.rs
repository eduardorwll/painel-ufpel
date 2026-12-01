mod ai;
mod calendario;
mod chat_index;
mod commands;
mod google;
mod graph_context;
mod models;
mod repository;
mod scraper;
mod scraper_core;
mod scraper_cursos;
mod scraper_disciplinas;
mod scraper_professores;
mod scraper_projetos;
mod scraper_unidades;
mod servidor;

use commands::Db;

pub struct Graph(pub Mutex<Option<graph_context::GraphContext>>);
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
            // Cache de scraping + garbage collector na inicialização (default 2 meses).
            scraper_core::init(&conn).ok();
            let gc_days = scraper_core::gc_days(&conn).unwrap_or(60);
            scraper_core::gc(&conn, scraper_core::now_secs(), gc_days * 86_400).ok();
            chat_index::init(&conn).ok();
            app.manage(Db(Mutex::new(conn)));
            app.manage(Graph(Mutex::new(graph_context::load(Some(app.handle())))));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_course,
            commands::list_cursos,
            commands::get_curso,
            commands::list_disciplinas,
            commands::get_disciplina_por_id,
            commands::list_servidores,
            commands::get_servidor,
            commands::list_projetos,
            commands::get_projeto,
            commands::list_unidades,
            commands::get_unidade,
            commands::chat_reindex,
            commands::chat_search,
            commands::chat_index_status,
            commands::chat_graph_status,
            commands::chat_graph_query,
            commands::chat_refresh,
            commands::limpar_cache,
            commands::get_gc_days,
            commands::set_gc_days,
            commands::scrape_status,
            commands::chat_ask,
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
