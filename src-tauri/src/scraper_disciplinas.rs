use crate::models::{Discipline, DisciplinaResumo};
use crate::scraper;
use ::scraper::{ElementRef, Html, Selector};

pub const INDEX_URL: &str = "https://institucional.ufpel.edu.br/disciplinas";

pub fn by_id_url(id: &str) -> String {
    format!("https://institucional.ufpel.edu.br/disciplinas/id/{id}")
}

pub async fn fetch_index_html() -> Result<String, reqwest::Error> {
    scraper::client().get(INDEX_URL).send().await?.text().await
}

pub async fn fetch_by_id_html(id: &str) -> Result<String, reqwest::Error> {
    scraper::client().get(by_id_url(id)).send().await?.text().await
}

fn norm(s: &str) -> String {
    s.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn ficha_value(html: &str, key: &str) -> Option<String> {
    let doc = Html::parse_document(html);
    let dados_sel = Selector::parse(".ficha-dados").unwrap();
    let want = norm(key).to_lowercase();
    for block in doc.select(&dados_sel) {
        let mut pending: Option<String> = None;
        for child in block.children().filter_map(ElementRef::wrap) {
            let classes: Vec<&str> = child.value().classes().collect();
            if classes.contains(&"ficha-label") {
                pending = Some(norm(&child.text().collect::<String>()));
            } else if classes.contains(&"ficha-campo") {
                if let Some(k) = pending.take() {
                    if k.to_lowercase() == want {
                        return Some(norm(&child.text().collect::<String>()));
                    }
                }
            }
        }
    }
    None
}

/// Lista o índice global de disciplinas (7.186+). PK = `codigo`; `id` = alias.
pub fn parse_disciplines_index(html: &str) -> Vec<DisciplinaResumo> {
    let doc = Html::parse_document(html);
    let row_sel = Selector::parse("tr").unwrap();
    let link_sel = Selector::parse("a[href^='/disciplinas/id/']").unwrap();
    let td_sel = Selector::parse("td").unwrap();

    let mut out = Vec::new();
    for row in doc.select(&row_sel) {
        let Some(a) = row.select(&link_sel).next() else {
            continue;
        };
        let href = a.value().attr("href").unwrap_or("");
        let id = href.trim_start_matches("/disciplinas/id/").trim().to_string();
        let cells: Vec<String> = row
            .select(&td_sel)
            .map(|c| norm(&c.text().collect::<String>()))
            .collect();
        if cells.len() < 2 || id.is_empty() {
            continue;
        }
        let codigo = cells[0].clone();
        if codigo.is_empty() {
            continue;
        }
        out.push(DisciplinaResumo {
            codigo,
            id,
            nome: cells[1].clone(),
            creditos: cells.get(2).and_then(|c| c.parse::<i32>().ok()).unwrap_or(0),
            modalidade: cells.get(3).cloned().unwrap_or_default(),
        });
    }
    out
}

/// Detalhe de uma disciplina (on-demand). `id` é preenchido como alias quando a
/// página foi buscada por `/disciplinas/id/{id}`.
pub fn parse_discipline_detail(html: &str, id: Option<&str>) -> Option<Discipline> {
    let codigo = ficha_value(html, "CÓDIGO")
        .or_else(|| ficha_value(html, "CODIGO"))?;
    if codigo.is_empty() {
        return None;
    }
    let mut d = scraper::parse_discipline(html, &codigo)?;
    d.id = id.map(|s| s.to_string());
    Some(d)
}

#[cfg(test)]
mod tests {
    use super::*;

    const INDEX_HTML: &str = include_str!("../tests/fixtures/disciplinas-index.html");
    const DETAIL_HTML: &str = include_str!("../tests/fixtures/disciplina-detalhe.html");

    #[test]
    fn parses_disciplines_index_with_pk_and_alias() {
        let list = parse_disciplines_index(INDEX_HTML);
        assert_eq!(list.len(), 3);
        let d = list
            .iter()
            .find(|d| d.codigo == "22000294")
            .expect("22000294");
        assert_eq!(d.nome, "ALGORITMOS E PROGRAMAÇÃO");
        assert_eq!(d.id, "27065");
        assert_eq!(d.modalidade, "semestral");
    }

    #[test]
    fn parses_detail_by_id_with_codigo_from_ficha() {
        let d = parse_discipline_detail(DETAIL_HTML, Some("27065")).expect("detalhe");
        assert_eq!(d.codigo, "22000294");
        assert_eq!(d.id.as_deref(), Some("27065"));
        assert_eq!(d.nome, "ALGORITMOS E PROGRAMAÇÃO");
        assert!(d.ementa.as_deref().unwrap_or("").len() > 20);
    }

    #[test]
    fn builds_id_route() {
        assert!(by_id_url("27065").ends_with("/disciplinas/id/27065"));
    }

    #[test]
    fn detail_without_ficha_returns_none() {
        assert!(parse_discipline_detail("<html><body></body></html>", None).is_none());
    }

    #[test]
    #[ignore]
    fn real_portal_index_and_detail() {
        let index_path = std::env::var("REAL_DISC_INDEX").expect("REAL_DISC_INDEX");
        let detail_path = std::env::var("REAL_DISC_HTML").expect("REAL_DISC_HTML");
        let index = std::fs::read_to_string(index_path).unwrap();
        let detail = std::fs::read_to_string(detail_path).unwrap();

        let list = parse_disciplines_index(&index);
        println!("disciplinas no índice real: {}", list.len());
        assert!(list.len() > 5000, "índice real deveria ter milhares");

        let d = parse_discipline_detail(&detail, Some("27065")).expect("detalhe real");
        println!("disciplina real: {} ({})", d.nome, d.codigo);
        assert_eq!(d.codigo, "22000294");
    }
}
