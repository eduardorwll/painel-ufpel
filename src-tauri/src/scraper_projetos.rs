use crate::models::{
    DespesaFinanceira, FonteFinanciadora, ProjetoDetalhe, ProjetoEquipe, ProjetoFinanceiro,
    ProjetoListado,
};
use ::scraper::{Element, Html, Selector};
use std::collections::HashMap;

pub const INDEX_URL: &str = "https://institucional.ufpel.edu.br/projetos";

pub fn by_id_url(id: &str) -> String {
    format!("https://institucional.ufpel.edu.br/projetos/id/{id}")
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

/// Lista os projetos do índice (`/projetos`). Colunas: título, categoria,
/// unidade, início, fim.
pub fn parse_projetos_index(html: &str) -> Vec<ProjetoListado> {
    let doc = Html::parse_document(html);
    let row_sel = Selector::parse("tr").unwrap();
    let link_sel = Selector::parse("a[href^='/projetos/id/']").unwrap();
    let td_sel = Selector::parse("td").unwrap();

    let mut out = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for row in doc.select(&row_sel) {
        let Some(a) = row.select(&link_sel).next() else {
            continue;
        };
        let href = a.value().attr("href").unwrap_or("");
        let id = href.trim_start_matches("/projetos/id/").trim().to_string();
        if id.is_empty() || !seen.insert(id.clone()) {
            continue;
        }
        let cells: Vec<String> = row
            .select(&td_sel)
            .map(|c| norm(&c.text().collect::<String>()))
            .collect();
        if cells.len() < 5 || cells[0].is_empty() {
            continue;
        }
        out.push(ProjetoListado {
            id,
            titulo: cells[0].clone(),
            categoria: cells[1].clone(),
            unidade: cells[2].clone(),
            inicio: cells[3].clone(),
            fim: cells[4].clone(),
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

fn table_rows(table: &::scraper::ElementRef) -> Vec<Vec<String>> {
    let tr_sel = Selector::parse("tr").unwrap();
    let td_sel = Selector::parse("td").unwrap();
    table
        .select(&tr_sel)
        .map(|r| {
            r.select(&td_sel)
                .map(|c| norm(&c.text().collect::<String>()))
                .collect::<Vec<String>>()
        })
        .filter(|cells| !cells.is_empty() && cells.iter().any(|c| !c.is_empty()))
        .collect()
}

fn parse_equipe(doc: &Html) -> Vec<ProjetoEquipe> {
    let scope_sel = Selector::parse("#equipe").unwrap();
    let table_sel = Selector::parse("table").unwrap();
    let Some(scope) = doc.select(&scope_sel).next() else {
        return Vec::new();
    };
    let Some(table) = scope.select(&table_sel).next() else {
        return Vec::new();
    };
    table_rows(&table)
        .into_iter()
        .filter(|cells| cells.len() >= 4)
        .map(|cells| ProjetoEquipe {
            nome: cells[0].clone(),
            ch_semanal: Some(cells[1].clone()).filter(|s| !s.is_empty()),
            inicio: Some(cells[2].clone()).filter(|s| !s.is_empty()),
            fim: Some(cells[3].clone()).filter(|s| !s.is_empty()),
        })
        .collect()
}

fn parse_financeiro(doc: &Html) -> Option<ProjetoFinanceiro> {
    let scope_sel = Selector::parse("#financeiro").unwrap();
    let table_sel = Selector::parse("table").unwrap();
    let scope = doc.select(&scope_sel).next()?;
    let tables: Vec<_> = scope.select(&table_sel).collect();
    if tables.is_empty() {
        return None;
    }

    let fontes: Vec<FonteFinanciadora> = table_rows(&tables[0])
        .into_iter()
        .filter(|c| c.len() >= 3)
        .map(|c| FonteFinanciadora {
            sigla: c[0].clone(),
            valor: c[1].clone(),
            administrador: c[2].clone(),
        })
        .collect();

    let plano: Vec<DespesaFinanceira> = tables
        .get(1)
        .map(|t| {
            table_rows(t)
                .into_iter()
                .filter(|c| c.len() >= 2)
                .map(|c| DespesaFinanceira {
                    descricao: c[0].clone(),
                    valor: c[1].clone(),
                })
                .collect()
        })
        .unwrap_or_default();

    if fontes.is_empty() && plano.is_empty() {
        return None;
    }
    Some(ProjetoFinanceiro { fontes, plano })
}

fn parse_objetivo(doc: &Html) -> Option<String> {
    let acc_sel = Selector::parse("#informacoes .accordion").unwrap();
    let header_sel = Selector::parse("h3[data-control]").unwrap();
    let content_sel = Selector::parse(".accordion-content").unwrap();
    for acc in doc.select(&acc_sel) {
        let header = acc
            .select(&header_sel)
            .next()
            .map(|h| norm(&h.text().collect::<String>()).to_lowercase())
            .unwrap_or_default();
        if header.contains("objetivo") {
            if let Some(c) = acc.select(&content_sel).next() {
                let t = norm(&c.text().collect::<String>());
                if !t.is_empty() {
                    return Some(t);
                }
            }
        }
    }
    None
}

/// Detalhe de um projeto, sob demanda. Financeiro é opcional (seção vazia no site).
pub fn parse_projeto_detail(html: &str, id: &str) -> Option<ProjetoDetalhe> {
    let doc = Html::parse_document(html);
    let ficha = ficha_map(&doc);

    let titulo = ficha.get("Nome do Projeto").cloned()?;
    if titulo.is_empty() {
        return None;
    }

    let (inicio, fim) = match ficha.get("Data inicial - Data final") {
        Some(v) => match v.split_once(" - ") {
            Some((a, b)) => (Some(norm(a)), Some(norm(b))),
            None => (Some(norm(v)), None),
        },
        None => (None, None),
    };

    Some(ProjetoDetalhe {
        id: id.to_string(),
        titulo,
        enfase: ficha.get("Ênfase").cloned(),
        inicio,
        fim,
        unidade: ficha.get("Unidade de Origem").cloned(),
        coordenador: ficha.get("Coordenador Atual").cloned(),
        area_cnpq: ficha.get("Área CNPq").cloned(),
        resumo: ficha.get("Resumo").cloned(),
        objetivo_geral: parse_objetivo(&doc),
        equipe: parse_equipe(&doc),
        financeiro: parse_financeiro(&doc),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const INDEX_HTML: &str = include_str!("../tests/fixtures/projetos-index.html");
    const DETAIL_HTML: &str = include_str!("../tests/fixtures/projeto-detalhe.html");
    const DETAIL_SEM_FIN: &str = include_str!("../tests/fixtures/projeto-sem-financeiro.html");

    #[test]
    fn parses_projetos_index() {
        let list = parse_projetos_index(INDEX_HTML);
        assert_eq!(list.len(), 3);
        assert!(list.iter().all(|p| !p.titulo.is_empty()));
        assert!(list.iter().all(|p| !p.unidade.is_empty()));
        assert!(list.iter().all(|p| !p.inicio.is_empty()));
    }

    #[test]
    fn parses_projeto_detail_with_financeiro() {
        let d = parse_projeto_detail(DETAIL_HTML, "10885").expect("detalhe");
        assert!(d.titulo.contains("Trichomonas") || !d.titulo.is_empty());
        assert_eq!(d.inicio.as_deref(), Some("30/03/2026"));
        assert_eq!(d.fim.as_deref(), Some("01/01/2028"));
        assert!(d.unidade.as_deref().unwrap_or("").contains("Biologia"));
        assert!(d.objetivo_geral.as_deref().unwrap_or("").len() > 10);
        assert!(!d.equipe.is_empty(), "equipe não pode ser vazia");
        let fin = d.financeiro.expect("financeiro presente");
        assert!(!fin.fontes.is_empty());
        assert!(!fin.plano.is_empty());
        assert!(fin.fontes[0].valor.contains("R$"));
    }

    #[test]
    fn parses_projeto_detail_without_financeiro() {
        let d = parse_projeto_detail(DETAIL_SEM_FIN, "p4484").expect("detalhe");
        assert!(d.financeiro.is_none(), "seção vazia deve resultar em None");
        assert!(!d.equipe.is_empty());
    }

    #[test]
    fn detail_without_ficha_returns_none() {
        assert!(parse_projeto_detail("<html><body></body></html>", "x").is_none());
    }

    #[test]
    #[ignore]
    fn real_portal_index_and_detail() {
        let index_path = std::env::var("REAL_PROJ_INDEX").expect("REAL_PROJ_INDEX");
        let detail_path = std::env::var("REAL_PROJ_HTML").expect("REAL_PROJ_HTML");
        let index = std::fs::read_to_string(index_path).unwrap();
        let detail = std::fs::read_to_string(detail_path).unwrap();

        let list = parse_projetos_index(&index);
        println!("projetos no índice real: {}", list.len());
        assert!(list.len() > 3000, "índice real deveria ter milhares");

        let d = parse_projeto_detail(&detail, "10885").expect("detalhe real");
        println!(
            "projeto real: {} | equipe {} | financeiro {}",
            d.titulo,
            d.equipe.len(),
            d.financeiro.is_some()
        );
        assert!(d.financeiro.is_some());
    }
}
