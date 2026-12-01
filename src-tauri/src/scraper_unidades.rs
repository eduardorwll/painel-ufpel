use crate::models::{UnidadeDetalhe, UnidadeResumo};
use ::scraper::{Element, Html, Selector};
use std::collections::HashMap;

pub const INDEX_URL: &str = "https://institucional.ufpel.edu.br/unidades";

pub fn by_id_url(id: &str) -> String {
    format!("https://institucional.ufpel.edu.br/unidades/id/{id}")
}

pub async fn fetch_index_html() -> Result<String, reqwest::Error> {
    crate::scraper::client().get(INDEX_URL).send().await?.text().await
}

pub async fn fetch_by_id_html(id: &str) -> Result<String, reqwest::Error> {
    crate::scraper::client()
        .get(by_id_url(id))
        .send()
        .await?
        .text()
        .await
}

fn norm(s: &str) -> String {
    s.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// Lista o índice de unidades (~556). Colunas: nome, tipo, unidade superior, sigla.
pub fn parse_unidades_index(html: &str) -> Vec<UnidadeResumo> {
    let doc = Html::parse_document(html);
    let row_sel = Selector::parse("tr").unwrap();
    let link_sel = Selector::parse("a[href^='/unidades/id/']").unwrap();
    let td_sel = Selector::parse("td").unwrap();

    let mut out = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for row in doc.select(&row_sel) {
        let Some(a) = row.select(&link_sel).next() else {
            continue;
        };
        let href = a.value().attr("href").unwrap_or("");
        let id = href.trim_start_matches("/unidades/id/").trim().to_string();
        if id.is_empty() || !seen.insert(id.clone()) {
            continue;
        }
        let cells: Vec<String> = row
            .select(&td_sel)
            .map(|c| norm(&c.text().collect::<String>()))
            .collect();
        if cells.len() < 4 || cells[0].is_empty() {
            continue;
        }
        out.push(UnidadeResumo {
            id,
            nome: cells[0].clone(),
            tipo: cells[1].clone(),
            unidade_superior: cells[2].clone(),
            sigla: cells[3].clone(),
        });
    }
    out
}

fn ficha_map(doc: &Html) -> HashMap<String, String> {
    let mut map = HashMap::new();
    let label_sel = Selector::parse(".ficha-label").unwrap();
    let dados_sel = Selector::parse(".ficha-dados").unwrap();
    for block in doc.select(&dados_sel) {
        for label in block.select(&label_sel) {
            let k = norm(&label.text().collect::<String>());
            if k.is_empty() {
                continue;
            }
            if let Some(next) = label.next_sibling_element() {
                if next.value().classes().any(|c| c == "ficha-campo") {
                    let v = norm(&next.text().collect::<String>());
                    if !v.is_empty() {
                        map.entry(k).or_insert(v);
                    }
                }
            }
        }
    }
    map
}

/// Detalhe de uma unidade, sob demanda, com a hierarquia (`Unidade Superior`).
pub fn parse_unidade_detail(html: &str, id: &str) -> Option<UnidadeDetalhe> {
    let doc = Html::parse_document(html);
    let ficha = ficha_map(&doc);
    let nome = ficha.get("Nome da Unidade").cloned()?;
    if nome.is_empty() {
        return None;
    }
    let unidade_superior = ficha.get("Unidade Superior").cloned();
    Some(UnidadeDetalhe {
        id: id.to_string(),
        nome,
        sigla: ficha.get("SIGLA").cloned(),
        siorg: ficha.get("Código SIORG").cloned(),
        descricao: ficha.get("Descrição").cloned(),
        unidade_superior,
        ficha,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const INDEX_HTML: &str = include_str!("../tests/fixtures/unidades-index.html");
    const DETAIL_HTML: &str = include_str!("../tests/fixtures/unidade-detalhe.html");

    #[test]
    fn parses_unidades_index() {
        let list = parse_unidades_index(INDEX_HTML);
        assert_eq!(list.len(), 3);
        let u = list.iter().find(|u| u.id == "443").expect("443");
        assert!(u.nome.contains("Desenvolvimento Tecnológico"));
        assert!(!u.sigla.is_empty());
    }

    #[test]
    fn parses_unidade_detail_with_hierarchy() {
        let d = parse_unidade_detail(DETAIL_HTML, "386").expect("detalhe");
        assert_eq!(d.id, "386");
        assert_eq!(d.nome, "Departamento de Física");
        assert_eq!(d.sigla.as_deref(), Some("DF"));
        assert_eq!(d.siorg.as_deref(), Some("27184"));
        assert_eq!(
            d.unidade_superior.as_deref(),
            Some("Instituto de Física e Matemática")
        );
        assert!(d.descricao.as_deref().unwrap_or("").contains("Órgão"));
    }

    #[test]
    fn detail_without_ficha_returns_none() {
        assert!(parse_unidade_detail("<html><body></body></html>", "x").is_none());
    }

    #[test]
    #[ignore]
    fn real_portal_index_and_detail() {
        let index_path = std::env::var("REAL_UNI_INDEX").expect("REAL_UNI_INDEX");
        let detail_path = std::env::var("REAL_UNI_HTML").expect("REAL_UNI_HTML");
        let index = std::fs::read_to_string(index_path).unwrap();
        let detail = std::fs::read_to_string(detail_path).unwrap();

        let list = parse_unidades_index(&index);
        println!("unidades no índice real: {}", list.len());
        assert!(list.len() > 500, "índice real deveria ter centenas");

        let d = parse_unidade_detail(&detail, "386").expect("detalhe real");
        println!(
            "unidade real: {} ({}) | superior: {:?}",
            d.nome,
            d.sigla.clone().unwrap_or_default(),
            d.unidade_superior
        );
        assert_eq!(d.nome, "Departamento de Física");
    }
}
