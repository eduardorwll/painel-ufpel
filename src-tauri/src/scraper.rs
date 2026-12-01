use crate::models::{Course, Discipline, Professor, Semester, TimeBlock, Turma};
use regex::Regex;
use scraper::{Element, ElementRef, Html, Selector};

const COURSE_URL: &str = "https://institucional.ufpel.edu.br/cursos/cod/3900";
// Período de oferta atual (MVP). O ideal é derivar do calendário/portal.
const PERIODO: &str = "2026/2";

pub(crate) fn client() -> reqwest::Client {
    reqwest::Client::builder()
        .user_agent("PainelUFPel/0.1 (+https://github.com/eduardorwll/painel-ufpel)")
        .build()
        .expect("http client")
}

pub async fn fetch_course_html_for(codigo: &str) -> Result<String, reqwest::Error> {
    client()
        .get(format!(
            "https://institucional.ufpel.edu.br/cursos/cod/{codigo}"
        ))
        .send()
        .await?
        .text()
        .await
}

pub async fn fetch_course_html() -> Result<String, reqwest::Error> {
    client().get(COURSE_URL).send().await?.text().await
}

pub async fn fetch_discipline_html(codigo: &str) -> Result<String, reqwest::Error> {
    let url = format!("https://institucional.ufpel.edu.br/disciplinas/cod/{}", codigo);
    client().get(url).send().await?.text().await
}

fn classify_semester(header: &str) -> (String, i32) {
    let lower = header.to_lowercase();
    if lower.contains("optativa") {
        return ("OPT".to_string(), 0);
    }
    if lower.contains("complementar") {
        return ("COMP".to_string(), 0);
    }
    let digits: String = header.chars().filter(|c| c.is_ascii_digit()).collect();
    ("SEM".to_string(), digits.parse::<i32>().unwrap_or(0))
}

/// Extrai os blocos de horário de uma célula da tabela `grade-horarios`.
/// O dia é carregado a partir do `<span class="grade-horarios-dia">DIA</span>`
/// e vale para as linhas seguintes sem dia (span vazio).
fn parse_horarios_cell(html: &str) -> Vec<TimeBlock> {
    let re_dia = Regex::new(r#"<span class="grade-horarios-dia">([A-Z]{3})</span>"#).unwrap();
    let re_time = Regex::new(r"(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})").unwrap();

    let mut segments: Vec<(Option<String>, String)> = Vec::new();
    let mut current: Option<String> = None;
    let mut last = 0usize;
    for cap in re_dia.captures_iter(html) {
        let m = cap.get(0).unwrap();
        segments.push((current.clone(), html[last..m.start()].to_string()));
        current = Some(cap[1].to_string());
        last = m.end();
    }
    segments.push((current.clone(), html[last..].to_string()));

    let mut out = Vec::new();
    for (dia, seg) in segments {
        let Some(d) = dia else { continue };
        for t in re_time.captures_iter(&seg) {
            out.push(TimeBlock {
                dia: d.clone(),
                inicio: t[1].to_string(),
                fim: t[2].to_string(),
            });
        }
    }
    out
}

fn parse_horarios_table(table: &ElementRef) -> Vec<TimeBlock> {
    let td_sel = Selector::parse("td").unwrap();
    let mut out = Vec::new();
    for cell in table.select(&td_sel) {
        out.extend(parse_horarios_cell(&cell.inner_html()));
    }
    out
}

/// Turmas da página da disciplina (multi-curso, com horários e professores reais).
pub fn parse_discipline_turmas(html: &str, codigo: &str) -> Vec<Turma> {
    let doc = Html::parse_document(html);
    let table_sel = Selector::parse("table.tabela-dados").unwrap();
    let tr_sel = Selector::parse("tr").unwrap();
    let td_sel = Selector::parse("td").unwrap();
    let th_sel = Selector::parse("th").unwrap();
    let curso_sel = Selector::parse("a[href^='/cursos/cod/']").unwrap();
    let prof_sel = Selector::parse("a[href^='/servidores/id/']").unwrap();
    let sched_sel = Selector::parse("table.grade-horarios").unwrap();

    let mut out = Vec::new();
    for table in doc.select(&table_sel) {
        let headers: Vec<String> = table
            .select(&th_sel)
            .map(|th| th.text().collect::<String>().trim().to_lowercase())
            .collect();
        let is_turmas = headers.iter().any(|h| h.contains("turma"))
            && headers
                .iter()
                .any(|h| h.contains("período") || h.contains("periodo"));
        if !is_turmas {
            continue;
        }
        for row in table.select(&tr_sel) {
            let tds: Vec<ElementRef> = row.select(&td_sel).collect();
            if tds.len() < 5 {
                continue;
            }
            let identificador = tds[0].text().collect::<String>().trim().to_string();
            if identificador.is_empty() {
                continue;
            }
            let periodo = tds[1].text().collect::<String>().trim().replace(' ', "");
            let vagas = tds[2].text().collect::<String>().trim().parse::<i32>().unwrap_or(0);
            let matriculados = tds[3].text().collect::<String>().trim().parse::<i32>().unwrap_or(0);
            let cursos: Vec<String> = tds[4]
                .select(&curso_sel)
                .filter_map(|a| {
                    a.value()
                        .attr("href")
                        .and_then(|h| h.rsplit('/').next())
                        .map(|s| s.to_string())
                })
                .collect();
            let horarios = tds[4]
                .select(&sched_sel)
                .next()
                .map(|t| parse_horarios_table(&t))
                .unwrap_or_default();
            let professores: Vec<Professor> = tds
                .last()
                .map(|td| {
                    td.select(&prof_sel)
                        .map(|a| Professor {
                            nome: a.text().collect::<String>().trim().to_string(),
                            papel: None,
                        })
                        .collect()
                })
                .unwrap_or_default();
            out.push(Turma {
                id: format!("{codigo}-{identificador}"),
                disciplina_codigo: codigo.to_string(),
                identificador,
                periodo,
                vagas,
                matriculados,
                cursos,
                professores,
                horarios,
            });
        }
    }
    out
}

/// Turmas da aba "Turmas Ofertadas" da página do curso.
pub fn parse_course_turmas(html: &str) -> Vec<Turma> {
    let doc = Html::parse_document(html);
    let acc_sel = Selector::parse("#turmas .accordion").unwrap();
    let row_sel = Selector::parse("table.tabela-dados tr").unwrap();
    let td_sel = Selector::parse("td").unwrap();
    let link_sel = Selector::parse("a[href^='/disciplinas/cod/']").unwrap();
    let sched_sel = Selector::parse("table.grade-horarios").unwrap();

    let mut out = Vec::new();
    for acc in doc.select(&acc_sel) {
        for row in acc.select(&row_sel) {
            let tds: Vec<ElementRef> = row.select(&td_sel).collect();
            if tds.len() < 4 {
                continue;
            }
            let Some(link) = tds[0].select(&link_sel).next() else {
                continue;
            };
            let href = link.value().attr("href").unwrap_or("");
            let codigo = href.rsplit('/').next().unwrap_or("").to_string();
            if codigo.is_empty() {
                continue;
            }
            let identificador = tds[1].text().collect::<String>().trim().to_string();
            let vagas = tds[2].text().collect::<String>().trim().parse::<i32>().unwrap_or(0);
            let matriculados = tds[3].text().collect::<String>().trim().parse::<i32>().unwrap_or(0);
            let horarios = tds[0]
                .select(&sched_sel)
                .next()
                .map(|t| parse_horarios_table(&t))
                .unwrap_or_default();
            out.push(Turma {
                id: format!("{}-{}", codigo, identificador),
                disciplina_codigo: codigo,
                identificador,
                periodo: PERIODO.to_string(),
                vagas,
                matriculados,
                cursos: Vec::new(),
                professores: Vec::new(),
                horarios,
            });
        }
    }
    out
}

/// Matriz curricular da página do curso, com as turmas já anexadas.
pub fn parse_course(html: &str, turmas: Vec<Turma>, codigo: &str) -> Course {
    let doc = Html::parse_document(html);
    let acc_sel = Selector::parse("#curriculo .accordion").unwrap();
    let header_sel = Selector::parse("h3[data-control]").unwrap();
    let row_sel = Selector::parse("table.tabela-disciplinas tr").unwrap();
    let td_sel = Selector::parse("td").unwrap();
    let a_sel = Selector::parse("a").unwrap();
    let info_sel = Selector::parse("span.tabela-detalhe-info").unwrap();

    let mut semestres: Vec<Semester> = Vec::new();
    let mut optativas: Vec<Discipline> = Vec::new();
    let mut complementares: Vec<Discipline> = Vec::new();

    for acc in doc.select(&acc_sel) {
        let header = acc
            .select(&header_sel)
            .next()
            .map(|h| h.text().collect::<String>().trim().to_string())
            .unwrap_or_default();
        let (kind, numero) = classify_semester(&header);

        let mut discs: Vec<Discipline> = Vec::new();
        for row in acc.select(&row_sel) {
            let tds: Vec<ElementRef> = row.select(&td_sel).collect();
            if tds.len() < 5 {
                continue;
            }
            let codigo = tds[0].text().collect::<String>().trim().to_string();
            if codigo.is_empty() {
                continue;
            }
            let nome = tds[1]
                .select(&a_sel)
                .next()
                .map(|a| a.text().collect::<String>().trim().to_string())
                .unwrap_or_default();
            let prerequisitos: Vec<String> = tds[1]
                .select(&info_sel)
                .map(|s| {
                    let t = s.text().collect::<String>();
                    t.split('-').next().unwrap_or("").trim().to_string()
                })
                .filter(|s| !s.is_empty())
                .collect();
            let carater_raw = tds[2].text().collect::<String>().trim().to_string();
            let carater = match carater_raw.as_str() {
                "Optativa" => "OPTATIVA",
                "Atividade complementar" => "COMPLEMENTAR",
                _ => "OBRIGATORIA",
            }
            .to_string();
            let creditos = tds[3].text().collect::<String>().trim().parse::<i32>().unwrap_or(0);
            let horas = tds[4].text().collect::<String>().trim().parse::<i32>().unwrap_or(0);
            let turmas_d = turmas
                .iter()
                .filter(|t| t.disciplina_codigo == codigo)
                .cloned()
                .collect();
            let semestre = if kind == "SEM" { Some(numero) } else { None };
            discs.push(Discipline {
                codigo,
                id: None,
                nome,
                carater,
                creditos,
                horas,
                semestre,
                prerequisitos,
                ementa: None,
                objetivos: None,
                conteudo: None,
                bibliografia_basica: None,
                bibliografia_complementar: None,
                turmas: turmas_d,
            });
        }

        match kind.as_str() {
            "OPT" => optativas.extend(discs),
            "COMP" => complementares.extend(discs),
            _ => {
                if numero > 0 {
                    semestres.push(Semester {
                        numero,
                        disciplinas: discs,
                    });
                }
            }
        }
    }

    semestres.sort_by_key(|s| s.numero);

    let nome_sel = Selector::parse(".ficha-dados .ficha-campo.caps.maior").unwrap();
    let nome = doc
        .select(&nome_sel)
        .next()
        .map(|e| e.text().collect::<String>().trim().to_string())
        .filter(|n| !n.is_empty())
        .unwrap_or_else(|| codigo.to_string());

    Course {
        codigo: codigo.to_string(),
        nome,
        semestres,
        optativas,
        complementares,
    }
}

/// Página de uma disciplina: ementa, objetivos, conteúdo e bibliografia.
pub fn parse_discipline(html: &str, codigo: &str) -> Option<Discipline> {
    let doc = Html::parse_document(html);
    let nome_sel = Selector::parse(".ficha-dados .ficha-campo.caps.maior").unwrap();
    let nome = doc
        .select(&nome_sel)
        .next()
        .map(|e| e.text().collect::<String>().trim().to_string())
        .unwrap_or_default();
    if nome.is_empty() {
        return None;
    }

    let label_sel = Selector::parse(".ficha-label").unwrap();
    let re_num = Regex::new(r"(\d+)").unwrap();
    let mut creditos = 0i32;
    let mut horas = 0i32;
    for label in doc.select(&label_sel) {
        let l = label.text().collect::<String>().to_lowercase();
        if let Some(next) = label.next_sibling_element() {
            let val = next.text().collect::<String>();
            let num = re_num.captures(&val).and_then(|c| c[1].parse::<i32>().ok());
            if l.contains("carga horária") && horas == 0 {
                horas = num.unwrap_or(0);
            }
            if l.contains("créditos") && creditos == 0 {
                creditos = num.unwrap_or(0);
            }
        }
    }

    let acc_sel = Selector::parse("#informacoes .accordion").unwrap();
    let header_sel = Selector::parse("h3[data-control]").unwrap();
    let content_sel = Selector::parse(".accordion-content").unwrap();
    let li_sel = Selector::parse("li").unwrap();

    let mut ementa = None;
    let mut objetivos = None;
    let mut conteudo = None;
    let mut bibliografia_basica: Option<Vec<String>> = None;

    for acc in doc.select(&acc_sel) {
        let header = acc
            .select(&header_sel)
            .next()
            .map(|h| h.text().collect::<String>().trim().to_lowercase())
            .unwrap_or_default();
        let Some(content) = acc.select(&content_sel).next() else {
            continue;
        };
        if header.contains("ementa") {
            ementa = Some(content.text().collect::<String>().trim().to_string());
        } else if header.contains("objetivo") {
            objetivos = Some(content.text().collect::<String>().trim().to_string());
        } else if header.contains("conteúdo") || header.contains("conteudo") {
            conteudo = Some(content.text().collect::<String>().trim().to_string());
        } else if header.contains("bibliografia") {
            let items: Vec<String> = content
                .select(&li_sel)
                .map(|li| li.text().collect::<String>().trim().to_string())
                .filter(|s| !s.is_empty())
                .collect();
            if !items.is_empty() {
                bibliografia_basica = Some(items);
            }
        }
    }

    Some(Discipline {
        codigo: codigo.to_string(),
        id: None,
        nome,
        carater: "OBRIGATORIA".to_string(),
        creditos,
        horas,
        semestre: None,
        prerequisitos: Vec::new(),
        ementa,
        objetivos,
        conteudo,
        bibliografia_basica,
        bibliografia_complementar: None,
        turmas: parse_discipline_turmas(html, codigo),
    })
}

/// Texto visível da página (para fallback por IA), normalizado e limitado a ~6000 chars.
pub fn extract_text(html: &str) -> String {
    let doc = Html::parse_document(html);
    let text = doc.root_element().text().collect::<Vec<_>>().join(" ");
    let normalized = text.split_whitespace().collect::<Vec<_>>().join(" ");
    normalized.chars().take(6000).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_horarios_from_cell_html() {
        let html = r#"<span class="grade-horarios-dia">SEG</span>08:00 - 08:50<br><span class="grade-horarios-dia"></span>08:50 - 09:40<br><span class="grade-horarios-dia">QUI</span>10:00 - 10:50<br>"#;
        let blocks = parse_horarios_cell(html);
        assert_eq!(blocks.len(), 3);
        assert_eq!(blocks[0].dia, "SEG");
        assert_eq!(blocks[1].dia, "SEG");
        assert_eq!(blocks[2].dia, "QUI");
        assert_eq!(blocks[0].inicio, "08:00");
        assert_eq!(blocks[2].inicio, "10:00");
    }

    #[test]
    fn classifies_semester_headers() {
        assert_eq!(classify_semester("1º Semestre"), ("SEM".to_string(), 1));
        assert_eq!(classify_semester("8º Semestre"), ("SEM".to_string(), 8));
        assert_eq!(classify_semester("Optativas"), ("OPT".to_string(), 0));
        assert_eq!(classify_semester("Complementares"), ("COMP".to_string(), 0));
    }

    #[test]
    fn parses_discipline_turmas() {
        let html = r#"
        <table class="tabela-dados">
          <tr class="cor-fundo"><th>Turma</th><th>Período</th><th>Vagas</th><th>Matriculados</th><th>Curso / Horários</th><th>Professores</th></tr>
          <tr>
            <td>M1</td><td>2026 / 2</td><td>30</td><td>12</td>
            <td><a href="/cursos/cod/3900">Ciência da Computação</a>
              <div class="tooltip"><table class="grade-horarios">
                <tr><th>Manhã</th><th>Tarde</th><th>Noite</th></tr>
                <tr><td><span class="grade-horarios-dia">SEG</span>08:00 - 08:50<br></td><td></td><td></td></tr>
              </table></div>
            </td>
            <td><a href="/servidores/id/132456">GUILHERME</a></td>
          </tr>
        </table>"#;
        let turmas = parse_discipline_turmas(html, "22000294");
        assert_eq!(turmas.len(), 1);
        assert_eq!(turmas[0].identificador, "M1");
        assert_eq!(turmas[0].periodo, "2026/2");
        assert_eq!(turmas[0].cursos, vec!["3900".to_string()]);
        assert_eq!(turmas[0].professores.len(), 1);
        assert_eq!(turmas[0].professores[0].nome, "GUILHERME");
        assert_eq!(turmas[0].horarios.len(), 1);
    }
}
