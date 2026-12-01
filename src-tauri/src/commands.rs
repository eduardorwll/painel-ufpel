use crate::models::{AcademicCalendar, Course, CursoDetalhe, CursoResumo, Discipline, DisciplinaResumo, GradeOficial, NotaRegistro, ProfessorPerfil, ProjetoDetalhe, ProjetoListado, Selecao, ServidorDetalhe, ServidorResumo, UnidadeDetalhe, UnidadeResumo};
use crate::graph_context::{GraphQueryResult, GraphStatus};
use crate::{calendario, chat_index, repository, scraper, scraper_core, scraper_cursos, scraper_disciplinas, scraper_professores, scraper_projetos, scraper_unidades, servidor};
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
pub async fn scrape_course(db: State<'_, Db>, codigo: Option<String>) -> Result<Course, String> {
    let codigo = codigo.unwrap_or_else(|| "3900".to_string());
    let html = scraper::fetch_course_html_for(&codigo)
        .await
        .map_err(|e| e.to_string())?;
    let turmas = scraper::parse_course_turmas(&html);
    let course = scraper::parse_course(&html, turmas, &codigo);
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
    let mut d = scraper::parse_discipline(&html, &codigo)
        .ok_or_else(|| "falha ao interpretar a disciplina".to_string())?;

    // Fallback por IA quando o parsing determinístico não trouxe o conteúdo.
    if d.ementa.is_none() || d.bibliografia_basica.is_none() {
        let text = scraper::extract_text(&html);
        let prompt = format!(
            "Extraia da página de disciplina da UFPel abaixo e responda SOMENTE um JSON com as chaves \
             \"ementa\", \"objetivos\", \"conteudo\" (strings) e \"bibliografia_basica\" (array de strings). \
             Página:\n{text}"
        );
        if let Ok(resp) = crate::ai::complete_with_defaults(prompt).await {
            if let Some(json) = crate::ai::extract_json_block(&resp) {
                if let Ok(v) = serde_json::from_str::<serde_json::Value>(&json) {
                    if d.ementa.is_none() {
                        d.ementa = v.get("ementa").and_then(|x| x.as_str()).map(|s| s.to_string());
                    }
                    if d.objetivos.is_none() {
                        d.objetivos = v.get("objetivos").and_then(|x| x.as_str()).map(|s| s.to_string());
                    }
                    if d.conteudo.is_none() {
                        d.conteudo = v.get("conteudo").and_then(|x| x.as_str()).map(|s| s.to_string());
                    }
                    if d.bibliografia_basica.is_none() {
                        d.bibliografia_basica = v
                            .get("bibliografia_basica")
                            .and_then(|x| x.as_array())
                            .map(|arr| {
                                arr.iter()
                                    .filter_map(|i| i.as_str().map(|s| s.to_string()))
                                    .collect()
                            });
                    }
                }
            }
        }
    }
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

#[tauri::command]
pub async fn get_calendario(
    db: State<'_, Db>,
    ano: Option<i32>,
) -> Result<AcademicCalendar, String> {
    let ano = ano.unwrap_or(2026);
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        if let Some(cal) = repository::load_calendar(&conn) {
            if cal.ano == ano {
                return Ok(cal);
            }
        }
    }
    let html = calendario::fetch_calendar_html(ano)
        .await
        .map_err(|e| e.to_string())?;
    let cal = calendario::parse_calendar(&html, ano);
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        repository::save_calendar(&conn, &cal).map_err(|e| e.to_string())?;
    }
    Ok(cal)
}

#[tauri::command]
pub async fn scrape_calendario(db: State<'_, Db>, ano: i32) -> Result<AcademicCalendar, String> {
    let html = calendario::fetch_calendar_html(ano)
        .await
        .map_err(|e| e.to_string())?;
    let cal = calendario::parse_calendar(&html, ano);
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        repository::save_calendar(&conn, &cal).map_err(|e| e.to_string())?;
    }
    Ok(cal)
}

#[tauri::command]
pub fn save_user_state(db: State<'_, Db>, state: String) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT OR REPLACE INTO meta (key, value) VALUES ('user_state', ?1)",
        rusqlite::params![state],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn load_user_state(db: State<'_, Db>) -> Result<Option<String>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT value FROM meta WHERE key = 'user_state'")
        .map_err(|e| e.to_string())?;
    let v: Option<String> = stmt.query_row([], |r| r.get(0)).ok();
    Ok(v)
}

#[tauri::command]
pub fn save_grade_oficial(
    db: State<'_, Db>,
    semestre: i32,
    itens: Vec<Selecao>,
    notas: Vec<NotaRegistro>,
) -> Result<GradeOficial, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    let mut historico = repository::load_historico(&conn).unwrap_or_default();
    historico.retain(|g| g.semestre != semestre);
    let g = GradeOficial {
        semestre,
        itens,
        notas,
        salva_em: repository::now(),
    };
    historico.push(g.clone());
    historico.sort_by_key(|g| g.semestre);
    repository::save_historico(&conn, &historico).map_err(|e| e.to_string())?;
    Ok(g)
}

#[tauri::command]
pub fn get_grade_oficial(db: State<'_, Db>, semestre: i32) -> Result<Option<GradeOficial>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    Ok(repository::load_historico(&conn)
        .unwrap_or_default()
        .into_iter()
        .find(|g| g.semestre == semestre))
}

#[tauri::command]
pub fn list_historico(db: State<'_, Db>) -> Result<Vec<GradeOficial>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    Ok(repository::load_historico(&conn).unwrap_or_default())
}

#[tauri::command]
pub fn export_ics(content: String, default_name: String) -> Result<Option<String>, String> {
    let path = rfd::FileDialog::new()
        .set_file_name(&default_name)
        .add_filter("iCalendar", &["ics"])
        .save_file();
    match path {
        Some(p) => {
            std::fs::write(&p, content).map_err(|e| e.to_string())?;
            Ok(Some(p.to_string_lossy().to_string()))
        }
        None => Ok(None),
    }
}

fn professor_key(id: &str) -> String {
    format!("professor:{id}")
}

/// Cache do perfil na tabela `meta` (chave `professor:{id}`).
fn load_professor_cache(conn: &Connection, id: &str) -> Option<ProfessorPerfil> {
    let mut stmt = conn
        .prepare("SELECT value FROM meta WHERE key = ?1")
        .ok()?;
    let json: Option<String> = stmt.query_row([professor_key(id)], |r| r.get(0)).ok();
    json.and_then(|j| serde_json::from_str(&j).ok())
}

fn save_professor_cache(conn: &Connection, perfil: &ProfessorPerfil) -> rusqlite::Result<()> {
    let json = serde_json::to_string(perfil).unwrap_or_default();
    conn.execute(
        "INSERT OR REPLACE INTO meta (key, value) VALUES (?1, ?2)",
        rusqlite::params![professor_key(&perfil.id), json],
    )?;
    Ok(())
}

async fn fetch_and_save_professor(db: &Db, id: &str) -> Result<ProfessorPerfil, String> {
    let html = servidor::fetch_professor_html(id)
        .await
        .map_err(|e| e.to_string())?;
    let perfil = servidor::parse_professor(&html, id)
        .ok_or_else(|| format!("servidor {id} não encontrado"))?;
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    save_professor_cache(&conn, &perfil).map_err(|e| e.to_string())?;
    Ok(perfil)
}

/// Perfil do servidor: usa o cache do SQLite e só vai à rede se necessário.
#[tauri::command]
pub async fn get_professor(db: State<'_, Db>, id: String) -> Result<ProfessorPerfil, String> {
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        if let Some(perfil) = load_professor_cache(&conn, &id) {
            return Ok(perfil);
        }
    }
    fetch_and_save_professor(db.inner(), &id).await
}

/// Força a releitura da página pública do servidor e atualiza o cache.
#[tauri::command]
pub async fn scrape_professor(db: State<'_, Db>, id: String) -> Result<ProfessorPerfil, String> {
    fetch_and_save_professor(db.inner(), &id).await
}

/// Anos de calendário acadêmico publicados no índice do CRA.
#[tauri::command]
pub async fn get_calendar_years() -> Result<Vec<i32>, String> {
    let html = calendario::fetch_index_html()
        .await
        .map_err(|e| e.to_string())?;
    Ok(calendario::parse_years(&html))
}


#[tauri::command]
pub async fn list_cursos(db: State<'_, Db>) -> Result<Vec<CursoResumo>, String> {
    let now = scraper_core::now_secs();
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::init(&conn).map_err(|e| e.to_string())?;
        if let Some(json) = scraper_core::get(&conn, scraper_cursos::INDEX_URL, now, scraper_core::TTL_1D)
            .map_err(|e| e.to_string())?
        {
            if let Ok(list) = serde_json::from_str::<Vec<CursoResumo>>(&json) {
                return Ok(list);
            }
        }
    }
    let html = scraper_cursos::fetch_index_html().await.map_err(|e| e.to_string())?;
    let list = scraper_cursos::parse_course_index(&html);
    let json = serde_json::to_string(&list).map_err(|e| e.to_string())?;
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::put(&conn, scraper_cursos::INDEX_URL, "cursos", "index", &json, now)
            .map_err(|e| e.to_string())?;
    }
    Ok(list)
}

#[tauri::command]
pub async fn get_curso(db: State<'_, Db>, codigo: String) -> Result<CursoDetalhe, String> {
    let url = scraper_cursos::curso_url(&codigo);
    let now = scraper_core::now_secs();
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::init(&conn).map_err(|e| e.to_string())?;
        if let Some(json) = scraper_core::get(&conn, &url, now, scraper_core::TTL_1D)
            .map_err(|e| e.to_string())?
        {
            if let Ok(d) = serde_json::from_str::<CursoDetalhe>(&json) {
                return Ok(d);
            }
        }
    }
    let html = scraper_cursos::fetch_curso_html(&codigo)
        .await
        .map_err(|e| e.to_string())?;
    let detalhe = scraper_cursos::parse_course_detail(&html)
        .ok_or_else(|| format!("não foi possível interpretar o curso {codigo}"))?;
    let json = serde_json::to_string(&detalhe).map_err(|e| e.to_string())?;
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::put(&conn, &url, "cursos", &codigo, &json, now).map_err(|e| e.to_string())?;
    }
    Ok(detalhe)
}


#[tauri::command]
pub async fn list_disciplinas(db: State<'_, Db>) -> Result<Vec<DisciplinaResumo>, String> {
    let now = scraper_core::now_secs();
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::init(&conn).map_err(|e| e.to_string())?;
        if let Some(json) =
            scraper_core::get(&conn, scraper_disciplinas::INDEX_URL, now, scraper_core::TTL_1D)
                .map_err(|e| e.to_string())?
        {
            if let Ok(list) = serde_json::from_str::<Vec<DisciplinaResumo>>(&json) {
                return Ok(list);
            }
        }
    }
    let html = scraper_disciplinas::fetch_index_html()
        .await
        .map_err(|e| e.to_string())?;
    let list = scraper_disciplinas::parse_disciplines_index(&html);
    let json = serde_json::to_string(&list).map_err(|e| e.to_string())?;
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::put(&conn, scraper_disciplinas::INDEX_URL, "disciplinas", "index", &json, now)
            .map_err(|e| e.to_string())?;
    }
    Ok(list)
}

#[tauri::command]
pub async fn get_disciplina_por_id(db: State<'_, Db>, id: String) -> Result<Discipline, String> {
    let url = scraper_disciplinas::by_id_url(&id);
    let now = scraper_core::now_secs();
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::init(&conn).map_err(|e| e.to_string())?;
        if let Some(json) = scraper_core::get(&conn, &url, now, scraper_core::TTL_1D)
            .map_err(|e| e.to_string())?
        {
            if let Ok(d) = serde_json::from_str::<Discipline>(&json) {
                return Ok(d);
            }
        }
    }
    let html = scraper_disciplinas::fetch_by_id_html(&id)
        .await
        .map_err(|e| e.to_string())?;
    let d = scraper_disciplinas::parse_discipline_detail(&html, Some(&id))
        .ok_or_else(|| format!("não foi possível interpretar a disciplina {id}"))?;
    let json = serde_json::to_string(&d).map_err(|e| e.to_string())?;
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::put(&conn, &url, "disciplinas", &id, &json, now).map_err(|e| e.to_string())?;
    }
    Ok(d)
}


#[tauri::command]
pub async fn list_servidores(db: State<'_, Db>) -> Result<Vec<ServidorResumo>, String> {
    let now = scraper_core::now_secs();
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::init(&conn).map_err(|e| e.to_string())?;
        if let Some(json) =
            scraper_core::get(&conn, scraper_professores::INDEX_URL, now, scraper_core::TTL_1D)
                .map_err(|e| e.to_string())?
        {
            if let Ok(list) = serde_json::from_str::<Vec<ServidorResumo>>(&json) {
                return Ok(list);
            }
        }
    }
    let html = scraper_professores::fetch_index_html()
        .await
        .map_err(|e| e.to_string())?;
    let list = scraper_professores::parse_servidores_index(&html);
    let json = serde_json::to_string(&list).map_err(|e| e.to_string())?;
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::put(&conn, scraper_professores::INDEX_URL, "servidores", "index", &json, now)
            .map_err(|e| e.to_string())?;
    }
    Ok(list)
}

#[tauri::command]
pub async fn get_servidor(db: State<'_, Db>, id: String) -> Result<ServidorDetalhe, String> {
    let url = scraper_professores::by_id_url(&id);
    let now = scraper_core::now_secs();
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::init(&conn).map_err(|e| e.to_string())?;
        if let Some(json) = scraper_core::get(&conn, &url, now, scraper_core::TTL_1D)
            .map_err(|e| e.to_string())?
        {
            if let Ok(d) = serde_json::from_str::<ServidorDetalhe>(&json) {
                return Ok(d);
            }
        }
    }
    let html = scraper_professores::fetch_by_id_html(&id)
        .await
        .map_err(|e| e.to_string())?;
    let d = scraper_professores::parse_servidor_detail(&html, &id)
        .ok_or_else(|| format!("não foi possível interpretar o servidor {id}"))?;
    let json = serde_json::to_string(&d).map_err(|e| e.to_string())?;
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::put(&conn, &url, "servidores", &id, &json, now).map_err(|e| e.to_string())?;
    }
    Ok(d)
}


#[tauri::command]
pub async fn list_projetos(db: State<'_, Db>) -> Result<Vec<ProjetoListado>, String> {
    let now = scraper_core::now_secs();
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::init(&conn).map_err(|e| e.to_string())?;
        if let Some(json) =
            scraper_core::get(&conn, scraper_projetos::INDEX_URL, now, scraper_core::TTL_1D)
                .map_err(|e| e.to_string())?
        {
            if let Ok(list) = serde_json::from_str::<Vec<ProjetoListado>>(&json) {
                return Ok(list);
            }
        }
    }
    let html = scraper_projetos::fetch_index_html()
        .await
        .map_err(|e| e.to_string())?;
    let list = scraper_projetos::parse_projetos_index(&html);
    let json = serde_json::to_string(&list).map_err(|e| e.to_string())?;
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::put(&conn, scraper_projetos::INDEX_URL, "projetos", "index", &json, now)
            .map_err(|e| e.to_string())?;
    }
    Ok(list)
}

#[tauri::command]
pub async fn get_projeto(db: State<'_, Db>, id: String) -> Result<ProjetoDetalhe, String> {
    let url = scraper_projetos::by_id_url(&id);
    let now = scraper_core::now_secs();
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::init(&conn).map_err(|e| e.to_string())?;
        if let Some(json) = scraper_core::get(&conn, &url, now, scraper_core::TTL_1D)
            .map_err(|e| e.to_string())?
        {
            if let Ok(d) = serde_json::from_str::<ProjetoDetalhe>(&json) {
                return Ok(d);
            }
        }
    }
    let html = scraper_projetos::fetch_by_id_html(&id)
        .await
        .map_err(|e| e.to_string())?;
    let d = scraper_projetos::parse_projeto_detail(&html, &id)
        .ok_or_else(|| format!("não foi possível interpretar o projeto {id}"))?;
    let json = serde_json::to_string(&d).map_err(|e| e.to_string())?;
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::put(&conn, &url, "projetos", &id, &json, now).map_err(|e| e.to_string())?;
    }
    Ok(d)
}


#[tauri::command]
pub async fn list_unidades(db: State<'_, Db>) -> Result<Vec<UnidadeResumo>, String> {
    let now = scraper_core::now_secs();
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::init(&conn).map_err(|e| e.to_string())?;
        if let Some(json) =
            scraper_core::get(&conn, scraper_unidades::INDEX_URL, now, scraper_core::TTL_1D)
                .map_err(|e| e.to_string())?
        {
            if let Ok(list) = serde_json::from_str::<Vec<UnidadeResumo>>(&json) {
                return Ok(list);
            }
        }
    }
    let html = scraper_unidades::fetch_index_html()
        .await
        .map_err(|e| e.to_string())?;
    let list = scraper_unidades::parse_unidades_index(&html);
    let json = serde_json::to_string(&list).map_err(|e| e.to_string())?;
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::put(&conn, scraper_unidades::INDEX_URL, "unidades", "index", &json, now)
            .map_err(|e| e.to_string())?;
    }
    Ok(list)
}

#[tauri::command]
pub async fn get_unidade(db: State<'_, Db>, id: String) -> Result<UnidadeDetalhe, String> {
    let url = scraper_unidades::by_id_url(&id);
    let now = scraper_core::now_secs();
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::init(&conn).map_err(|e| e.to_string())?;
        if let Some(json) = scraper_core::get(&conn, &url, now, scraper_core::TTL_1D)
            .map_err(|e| e.to_string())?
        {
            if let Ok(d) = serde_json::from_str::<UnidadeDetalhe>(&json) {
                return Ok(d);
            }
        }
    }
    let html = scraper_unidades::fetch_by_id_html(&id)
        .await
        .map_err(|e| e.to_string())?;
    let d = scraper_unidades::parse_unidade_detail(&html, &id)
        .ok_or_else(|| format!("não foi possível interpretar a unidade {id}"))?;
    let json = serde_json::to_string(&d).map_err(|e| e.to_string())?;
    {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        scraper_core::put(&conn, &url, "unidades", &id, &json, now).map_err(|e| e.to_string())?;
    }
    Ok(d)
}


#[tauri::command]
pub fn chat_reindex(db: State<'_, Db>) -> Result<usize, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    chat_index::init(&conn).map_err(|e| e.to_string())?;
    chat_index::reindex(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn chat_search(db: State<'_, Db>, query: String) -> Result<Vec<chat_index::ChatHit>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    chat_index::ensure_fresh(&conn).map_err(|e| e.to_string())?;
    chat_index::search(&conn, &query, 20).map_err(|e| e.to_string())
}


#[tauri::command]
pub fn chat_index_status(db: State<'_, Db>) -> Result<i64, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    chat_index::init(&conn).map_err(|e| e.to_string())?;
    chat_index::count(&conn).map_err(|e| e.to_string())
}


#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatAnswer {
    pub answer: String,
    pub hits: Vec<chat_index::ChatHit>,
    pub used_ai: bool,
}

#[tauri::command]
pub fn chat_graph_status(graph: State<'_, crate::Graph>) -> GraphStatus {
    graph
        .0
        .lock()
        .ok()
        .and_then(|g| g.as_ref().map(|x| x.status()))
        .unwrap_or_default()
}

#[tauri::command]
pub fn chat_graph_query(
    graph: State<'_, crate::Graph>,
    term: String,
    limit: Option<usize>,
) -> GraphQueryResult {
    graph
        .0
        .lock()
        .ok()
        .and_then(|g| g.as_ref().map(|x| x.query(&term, limit.unwrap_or(10))))
        .unwrap_or_default()
}

#[tauri::command]
pub async fn chat_ask(
    db: State<'_, Db>,
    graph: State<'_, crate::Graph>,
    message: String,
) -> Result<ChatAnswer, String> {
    let hits = {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        chat_index::ensure_fresh(&conn).map_err(|e| e.to_string())?;
        chat_index::search(&conn, &message, 5).map_err(|e| e.to_string())?
    };
    let contexto = hits
        .iter()
        .map(|h| format!("- {} ({}) — {}", h.title, h.url, h.snippet))
        .collect::<Vec<_>>()
        .join("\n");
    // Contexto estrutural do grafo (se empacotado): nós + relações de 1 hop.
    let grafo = {
        let g = graph.0.lock().ok();
        g.as_ref()
            .and_then(|x| x.as_ref())
            .map(|gc| gc.context_for(&message, 6))
            .unwrap_or_default()
    };
    let prompt = if grafo.is_empty() {
        format!(
            "Responda de forma direta e curta, baseando-se APENAS no contexto local abaixo. \
             Se não houver resposta, diga o que falta e sugira buscar no portal.\n\nContexto:\n{contexto}\n\nPergunta: {message}"
        )
    } else {
        format!(
            "Responda de forma direta e curta, baseando-se APENAS no contexto local abaixo. \
             Se não houver resposta, diga o que falta e sugira buscar no portal.\n\nContexto:\n{contexto}\n\nRelações do grafo:\n{grafo}\n\nPergunta: {message}"
        )
    };
    match crate::ai::complete_with_defaults(prompt).await {
        Ok(answer) => Ok(ChatAnswer { answer, hits, used_ai: true }),
        Err(_) => Ok(ChatAnswer {
            answer: chat_index::local_answer(&hits),
            hits,
            used_ai: false,
        }),
    }
}


/// Scrape sob demanda disparado pelo chat: atualiza o curso configurado e reindexa.
#[tauri::command]
pub async fn chat_refresh(db: State<'_, Db>) -> Result<usize, String> {
    let html = scraper::fetch_course_html().await.map_err(|e| e.to_string())?;
    let turmas = scraper::parse_course_turmas(&html);
    let course = scraper::parse_course(&html, turmas, "3900");
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    repository::save_course(&conn, &course).map_err(|e| e.to_string())?;
    let json = serde_json::to_string(&course).map_err(|e| e.to_string())?;
    scraper_core::put(
        &conn,
        "https://institucional.ufpel.edu.br/cursos/cod/3900",
        "cursos",
        "3900",
        &json,
        scraper_core::now_secs(),
    )
    .map_err(|e| e.to_string())?;
    chat_index::ensure_fresh(&conn).map_err(|e| e.to_string())?;
    chat_index::count(&conn).map(|n| n as usize).map_err(|e| e.to_string())
}


#[tauri::command]
pub fn limpar_cache(db: State<'_, Db>, curso_codigo: String) -> Result<usize, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    scraper_core::init(&conn).map_err(|e| e.to_string())?;
    let n = scraper_core::clear_except(&conn, &curso_codigo).map_err(|e| e.to_string())?;
    chat_index::ensure_fresh(&conn).map_err(|e| e.to_string())?;
    Ok(n)
}

#[tauri::command]
pub fn get_gc_days(db: State<'_, Db>) -> Result<i64, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    scraper_core::init(&conn).map_err(|e| e.to_string())?;
    scraper_core::gc_days(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn set_gc_days(db: State<'_, Db>, days: i64) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    scraper_core::init(&conn).map_err(|e| e.to_string())?;
    scraper_core::set_gc_days(&conn, days).map_err(|e| e.to_string())
}


#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScrapeStatus {
    pub cursos: i64,
    pub disciplinas: i64,
    pub servidores: i64,
    pub projetos: i64,
    pub unidades: i64,
}

#[tauri::command]
pub fn scrape_status(db: State<'_, Db>) -> Result<ScrapeStatus, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    scraper_core::init(&conn).map_err(|e| e.to_string())?;
    let c = |kind: &str| scraper_core::count_kind(&conn, kind).unwrap_or(0);
    Ok(ScrapeStatus {
        cursos: c("cursos"),
        disciplinas: c("disciplinas"),
        servidores: c("servidores"),
        projetos: c("projetos"),
        unidades: c("unidades"),
    })
}
