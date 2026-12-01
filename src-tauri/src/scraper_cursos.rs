use crate::models::{CursoDetalhe, CursoResumo};
use crate::scraper;
use ::scraper::{ElementRef, Html, Selector};

pub const INDEX_URL: &str = "https://institucional.ufpel.edu.br/cursos";

pub fn curso_url(codigo: &str) -> String {
    format!("https://institucional.ufpel.edu.br/cursos/cod/{codigo}")
}

pub async fn fetch_index_html() -> Result<String, reqwest::Error> {
    scraper::client().get(INDEX_URL).send().await?.text().await
}

pub async fn fetch_curso_html(codigo: &str) -> Result<String, reqwest::Error> {
    scraper::client()
        .get(curso_url(codigo))
        .send()
        .await?
        .text()
        .await
}

fn norm(s: &str) -> String {
    s.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// Lista os cursos do índice (`/cursos`). Cada linha tem 4 colunas:
/// nome, nível, grau, turno — todas apontando para `/cursos/cod/{codigo}`.
pub fn parse_course_index(html: &str) -> Vec<CursoResumo> {
    let doc = Html::parse_document(html);
    let row_sel = Selector::parse("tr").unwrap();
    let link_sel = Selector::parse("a[href^='/cursos/cod/']").unwrap();
    let td_sel = Selector::parse("td").unwrap();

    let mut out = Vec::new();
    for row in doc.select(&row_sel) {
        let Some(a) = row.select(&link_sel).next() else {
            continue;
        };
        let href = a.value().attr("href").unwrap_or("");
        let codigo = href.trim_start_matches("/cursos/cod/").trim().to_string();
        if codigo.is_empty() {
            continue;
        }
        let cells: Vec<String> = row
            .select(&td_sel)
            .map(|c| norm(&c.text().collect::<String>()))
            .collect();
        if cells.len() < 4 {
            continue;
        }
        out.push(CursoResumo {
            codigo,
            nome: cells[0].clone(),
            nivel: cells[1].clone(),
            grau: cells[2].clone(),
            turno: cells[3].clone(),
        });
    }
    out
}

fn ficha_map(doc: &Html) -> std::collections::HashMap<String, String> {
    let dados_sel = Selector::parse(".ficha-dados").unwrap();
    let mut map = std::collections::HashMap::new();
    for dados in doc.select(&dados_sel) {
        let mut pending: Option<String> = None;
        for child in dados.children().filter_map(ElementRef::wrap) {
            let classes: Vec<&str> = child.value().classes().collect();
            if classes.contains(&"ficha-label") {
                pending = Some(norm(&child.text().collect::<String>()));
            } else if classes.contains(&"ficha-campo") {
                if let Some(key) = pending.take() {
                    let value = norm(&child.text().collect::<String>());
                    if !key.is_empty() && !value.is_empty() {
                        map.entry(key).or_insert(value);
                    }
                }
            }
        }
    }
    map
}

/// Detalhe do curso: ficha + nº de semestres da matriz (meta de formatura).
pub fn parse_course_detail(html: &str) -> Option<CursoDetalhe> {
    let doc = Html::parse_document(html);
    let ficha = ficha_map(&doc);

    // A matriz é reaproveitada do parser existente (mesma estrutura do portal).
    let codigo_matriz = ficha
        .get("Código UFPel")
        .cloned()
        .unwrap_or_default();
    let course = scraper::parse_course(html, Vec::new(), &codigo_matriz);
    let semestres = course.semestres.len() as i32;
    let disciplinas = course
        .semestres
        .iter()
        .map(|s| s.disciplinas.len() as i32)
        .sum::<i32>();

    let nome = ficha
        .get("Nome do Curso / Conceitos (*)")
        .cloned()
        .or_else(|| ficha.get("Nome do Curso").cloned());
    let Some(nome) = nome else {
        // Sem ficha de curso não é uma página de curso válida.
        return None;
    };
    let codigo = ficha
        .get("Código UFPel")
        .cloned()
        .unwrap_or_else(|| course.codigo.clone());

    let nivel_grau = ficha
        .get("Nível / Grau")
        .cloned()
        .unwrap_or_default();
    let (nivel, grau) = match nivel_grau.split_once(" / ") {
        Some((n, g)) => (Some(norm(n)), Some(norm(g))),
        None if !nivel_grau.is_empty() => (Some(nivel_grau.clone()), None),
        None => (None, None),
    };

    Some(CursoDetalhe {
        codigo,
        nome,
        nivel,
        grau,
        modalidade: ficha.get("Modalidade").cloned(),
        turno: ficha.get("Turno").cloned(),
        unidade: ficha.get("Unidade").cloned(),
        coordenador: ficha.get("Coordenador").cloned(),
        semestres,
        disciplinas,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const INDEX_HTML: &str = include_str!("../tests/fixtures/cursos-index.html");
    const DETAIL_HTML: &str = include_str!("../tests/fixtures/curso-detalhe.html");

    #[test]
    fn parses_course_index() {
        let list = parse_course_index(INDEX_HTML);
        assert!(list.len() >= 3, "esperava vários cursos, veio {}", list.len());
        let cc = list.iter().find(|c| c.codigo == "3900").expect("3900");
        assert_eq!(cc.nome, "Ciência da Computação");
        assert_eq!(cc.nivel, "Graduação");
        assert_eq!(cc.grau, "Bacharelado");
        assert!(!cc.turno.is_empty());
    }

    #[test]
    fn parses_course_detail_ficha_and_semesters() {
        let d = parse_course_detail(DETAIL_HTML).expect("detalhe");
        assert_eq!(d.codigo, "3900");
        assert_eq!(d.nome, "Ciência da Computação");
        assert_eq!(d.nivel.as_deref(), Some("Graduação"));
        assert_eq!(d.grau.as_deref(), Some("Bacharelado"));
        assert_eq!(d.modalidade.as_deref(), Some("Presencial"));
        // fixture: 2 semestres (2 + 2 disciplinas) + 1 optativa (não conta como semestre)
        assert_eq!(d.semestres, 2);
        assert_eq!(d.disciplinas, 4);
    }

    #[test]
    fn detail_without_ficha_returns_none_when_empty() {
        assert!(parse_course_detail("<html><body></body></html>").is_none());
    }

    /// Verificação opcional contra o HTML real do portal:
    /// `REAL_CURSOS_INDEX=/tmp/cursos.html REAL_CURSO_HTML=/tmp/curso3900.html \
    ///  cargo test real_portal -- --ignored --nocapture`
    #[test]
    #[ignore]
    fn real_portal_index_and_detail() {
        let index_path = std::env::var("REAL_CURSOS_INDEX").expect("REAL_CURSOS_INDEX");
        let detail_path = std::env::var("REAL_CURSO_HTML").expect("REAL_CURSO_HTML");
        let index = std::fs::read_to_string(index_path).unwrap();
        let detail = std::fs::read_to_string(detail_path).unwrap();

        let list = parse_course_index(&index);
        println!("cursos no índice real: {}", list.len());
        assert!(list.len() > 300, "índice real deveria ter centenas de cursos");

        let d = parse_course_detail(&detail).expect("detalhe real");
        println!(
            "curso real: {} ({}) · {} semestres · {} disciplinas",
            d.nome, d.codigo, d.semestres, d.disciplinas
        );
        assert_eq!(d.codigo, "3900");
        assert!(d.semestres >= 8, "CC tem pelo menos 8 semestres");
    }
}
