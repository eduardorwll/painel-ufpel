use crate::models::{ServidorDetalhe, ServidorResumo};
use crate::servidor;
use ::scraper::{Element, Html, Selector};
use std::collections::HashMap;

pub const INDEX_URL: &str = "https://institucional.ufpel.edu.br/servidores";

pub fn by_id_url(id: &str) -> String {
    format!("https://institucional.ufpel.edu.br/servidores/id/{id}")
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

/// Lista o índice de servidores (~2.771). PK = `id` institucional.
pub fn parse_servidores_index(html: &str) -> Vec<ServidorResumo> {
    let doc = Html::parse_document(html);
    let row_sel = Selector::parse("tr").unwrap();
    let link_sel = Selector::parse("a[href^='/servidores/id/']").unwrap();
    // O portal usa atributo `class` duplicado em `.p-job-title`/`.p-org`
    // (`<span class="tabela-detalhe-info" class="p-job-title">`), então o
    // segundo class é ignorado pelo HTML. Lemos pela âncora `a.u-url`.
    let url_sel = Selector::parse("a.u-url").unwrap();
    let nome_sel = Selector::parse(".p-name").unwrap();
    let info_sel = Selector::parse("span.tabela-detalhe-info").unwrap();

    let mut out = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for row in doc.select(&row_sel) {
        let Some(a) = row.select(&link_sel).next() else {
            continue;
        };
        let href = a.value().attr("href").unwrap_or("");
        let id = href.trim_start_matches("/servidores/id/").trim().to_string();
        if id.is_empty() || !seen.insert(id.clone()) {
            continue;
        }
        let perfil = row.select(&url_sel).next();
        let nome = perfil
            .and_then(|p| p.select(&nome_sel).next())
            .map(|e| norm(&e.text().collect::<String>()))
            .unwrap_or_default();
        if nome.is_empty() {
            continue;
        }
        let infos: Vec<String> = perfil
            .map(|p| {
                p.select(&info_sel)
                    .map(|e| norm(&e.text().collect::<String>()))
                    .collect()
            })
            .unwrap_or_default();
        out.push(ServidorResumo {
            id,
            nome,
            cargo: infos.first().cloned().unwrap_or_default(),
            unidade: infos.get(1).cloned().unwrap_or_default(),
        });
    }
    out
}

fn ficha_map(html: &str) -> HashMap<String, String> {
    let doc = Html::parse_document(html);
    let mut map = HashMap::new();
    let label_sel = Selector::parse(".ficha-label").unwrap();
    let dados_sel = Selector::parse(".ficha-dados").unwrap();
    for block in doc.select(&dados_sel) {
        // Os campos podem estar aninhados (ex.: `div.vinculo`); por isso o par
        // rótulo→valor é obtido pelo irmão seguinte, não só por filhos diretos.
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

/// Detalhe de um servidor, sob demanda. Reaproveita `servidor::parse_professor`
/// (Lattes, formação, áreas, projetos e disciplinas) e acrescenta a ficha.
pub fn parse_servidor_detail(html: &str, id: &str) -> Option<ServidorDetalhe> {
    let perfil = servidor::parse_professor(html, id)?;
    let ficha = ficha_map(html);
    Some(ServidorDetalhe {
        id: id.to_string(),
        nome: perfil.nome,
        siape: ficha.get("Matrícula SIAPE").cloned(),
        categoria: ficha.get("Categoria").cloned(),
        cargo: ficha.get("Cargo").cloned(),
        classe: ficha.get("Classe / Nível").cloned(),
        titulacao: ficha.get("Titulação").cloned(),
        lotacao: ficha.get("Lotação").cloned(),
        regime: ficha.get("Regime / Jornada de Trabalho").cloned(),
        situacao: ficha.get("Situação").cloned(),
        lattes_url: perfil.lattes_url,
        formacao: perfil.formacao,
        areas: perfil.areas,
        disciplinas: perfil.disciplinas,
        projetos: perfil.projetos,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const INDEX_HTML: &str = include_str!("../tests/fixtures/servidores-index.html");
    const DETAIL_HTML: &str = include_str!("../tests/fixtures/servidor-detalhe.html");

    #[test]
    fn parses_servidores_index() {
        let list = parse_servidores_index(INDEX_HTML);
        assert_eq!(list.len(), 3);
        let s = list.iter().find(|s| s.id == "226598").expect("226598");
        assert!(s.nome.contains("ABELARDO"));
        assert!(!s.cargo.is_empty());
        assert!(!s.unidade.is_empty());
    }

    #[test]
    fn parses_servidor_detail_ficha_and_relations() {
        let d = parse_servidor_detail(DETAIL_HTML, "175220").expect("detalhe");
        assert_eq!(d.id, "175220");
        assert!(d.nome.contains("WAGNER"));
        assert_eq!(d.siape.as_deref(), Some("1804292"));
        assert!(d.lattes_url.is_some());
        assert!(!d.disciplinas.is_empty(), "deveria ter disciplinas");
        assert!(!d.projetos.is_empty(), "deveria ter projetos");
    }

    #[test]
    fn detail_without_name_returns_none() {
        assert!(parse_servidor_detail("<html><body></body></html>", "1").is_none());
    }

    #[test]
    #[ignore]
    fn real_portal_index_and_detail() {
        let index_path = std::env::var("REAL_SERV_INDEX").expect("REAL_SERV_INDEX");
        let detail_path = std::env::var("REAL_SERV_HTML").expect("REAL_SERV_HTML");
        let index = std::fs::read_to_string(index_path).unwrap();
        let detail = std::fs::read_to_string(detail_path).unwrap();

        let list = parse_servidores_index(&index);
        println!("servidores no índice real: {}", list.len());
        assert!(list.len() > 2000, "índice real deveria ter milhares");

        let d = parse_servidor_detail(&detail, "175220").expect("detalhe real");
        println!(
            "servidor real: {} | SIAPE {:?} | {} projetos | {} disciplinas",
            d.nome,
            d.siape,
            d.projetos.len(),
            d.disciplinas.len()
        );
        assert!(d.nome.contains("WAGNER"));
    }
}
