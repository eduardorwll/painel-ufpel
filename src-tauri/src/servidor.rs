use crate::models::{DisciplinaMin, ProfessorPerfil, ProjetoResumo};
use regex::Regex;
use scraper::{Element, ElementRef, Html, Selector};

const PROFESSOR_URL: &str = "https://institucional.ufpel.edu.br/servidores/id/";

fn client() -> reqwest::Client {
    reqwest::Client::builder()
        .user_agent("PainelUFPel/0.1 (+https://github.com/eduardorwll/painel-ufpel)")
        .build()
        .expect("http client")
}

/// Busca a página pública de um servidor pelo id institucional.
pub async fn fetch_professor_html(id: &str) -> Result<String, reqwest::Error> {
    client()
        .get(format!("{PROFESSOR_URL}{id}"))
        .send()
        .await?
        .text()
        .await
}

/// Texto do elemento com espaços normalizados.
fn text_of(el: &ElementRef) -> String {
    el.text()
        .collect::<String>()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

/// Primeiro `<p>` irmão de um `<h3>` (para de procurar no próximo título).
fn next_paragraph<'a>(el: &ElementRef<'a>) -> Option<ElementRef<'a>> {
    let mut cur = el.next_sibling_element();
    while let Some(node) = cur {
        match node.value().name() {
            "p" => return Some(node),
            "h3" => return None,
            _ => cur = node.next_sibling_element(),
        }
    }
    None
}

/// Divide o conteúdo de um `<p>` nas linhas separadas por `<br>`.
fn split_br_lines(p: &ElementRef) -> Vec<String> {
    let br_re = Regex::new(r"(?i)<br\s*/?>").unwrap();
    br_re
        .split(&p.inner_html())
        .map(|fragment| text_of(&Html::parse_fragment(fragment).root_element()))
        .filter(|line| !line.is_empty())
        .collect()
}

/// Lattes: formação acadêmica e áreas de atuação (aba `#lattes`).
fn parse_lattes(doc: &Html) -> (Option<String>, Vec<String>) {
    let h3_sel = Selector::parse("#lattes h3").unwrap();
    let mut formacao = None;
    let mut areas: Vec<String> = Vec::new();

    for heading in doc.select(&h3_sel) {
        let title = text_of(&heading).to_lowercase();
        let Some(paragraph) = next_paragraph(&heading) else {
            continue;
        };
        if title.contains("formação") || title.contains("formacao") {
            let lines = split_br_lines(&paragraph);
            if !lines.is_empty() {
                formacao = Some(lines.join("\n"));
            }
        } else if title.contains("áreas") || title.contains("areas") {
            areas = split_br_lines(&paragraph);
        }
    }

    (formacao, areas)
}

fn map_projeto_tipo(grupo: &str) -> Option<&'static str> {
    let g = grupo.to_lowercase();
    if g.contains("ensino") {
        Some("ENSINO")
    } else if g.contains("extens") {
        Some("EXTENSAO")
    } else if g.contains("pesquisa") {
        Some("PESQUISA")
    } else {
        None
    }
}

/// Projetos da aba `#projetos`, agrupados pelos cabeçalhos `tr.cor-fundo`.
fn parse_projetos(doc: &Html) -> Vec<ProjetoResumo> {
    let row_sel = Selector::parse("#projetos table.tabela-dados tr").unwrap();
    let th_sel = Selector::parse("th.tabela-quebra").unwrap();
    let td_sel = Selector::parse("td").unwrap();
    let link_sel = Selector::parse("a[href*='/projetos/id/']").unwrap();
    let num_re = Regex::new(r"\d+").unwrap();

    let mut out: Vec<ProjetoResumo> = Vec::new();
    let mut tipo_atual: Option<&'static str> = None;

    for row in doc.select(&row_sel) {
        if let Some(th) = row.select(&th_sel).next() {
            tipo_atual = map_projeto_tipo(&text_of(&th));
            continue;
        }
        let Some(tipo) = tipo_atual else {
            continue;
        };
        let tds: Vec<ElementRef> = row.select(&td_sel).collect();
        if tds.len() < 2 {
            continue;
        }
        let Some(link) = tds[0].select(&link_sel).next() else {
            continue;
        };
        let href = link.value().attr("href").unwrap_or("");
        let id = href
            .trim_end_matches('/')
            .rsplit('/')
            .next()
            .unwrap_or("")
            .to_string();
        if id.is_empty() {
            continue;
        }
        let ch = tds.get(3).and_then(|td| {
            let text = text_of(td);
            num_re
                .find(&text)
                .and_then(|m| m.as_str().parse::<i32>().ok())
        });
        out.push(ProjetoResumo {
            id,
            titulo: text_of(&link),
            tipo: tipo.to_string(),
            inicio: tds.get(1).map(text_of).unwrap_or_default(),
            fim: tds.get(2).map(text_of).unwrap_or_default(),
            ch,
            // A tabela só informa o papel ("COORDENADOR DO PROJETO"), não o
            // nome do coordenador; não inventamos o dado.
            coordenador: None,
        });
    }

    out
}

/// Disciplinas da aba `#disciplinas` (período + turma + código + nome).
///
/// A célula da disciplina aninha uma `table.grade-horarios`; selecionamos
/// todas as `tr` descendentes, mas só aceitamos as linhas com as 5 colunas
/// da tabela externa (as internas têm 3).
fn parse_disciplinas(doc: &Html) -> Vec<DisciplinaMin> {
    let row_sel = Selector::parse("#disciplinas table.tabela-dados tr").unwrap();
    let td_sel = Selector::parse("td").unwrap();
    let link_sel = Selector::parse("a[href*='/disciplinas/cod/']").unwrap();

    let mut out: Vec<DisciplinaMin> = Vec::new();
    for row in doc.select(&row_sel) {
        let tds: Vec<ElementRef> = row.select(&td_sel).collect();
        if tds.len() < 5 {
            continue;
        }
        let Some(link) = tds[2].select(&link_sel).next() else {
            continue;
        };
        let href = link.value().attr("href").unwrap_or("");
        let codigo = href
            .trim_end_matches('/')
            .rsplit('/')
            .next()
            .unwrap_or("")
            .to_string();
        if codigo.is_empty() {
            continue;
        }
        let periodo = text_of(&tds[0]);
        if out
            .iter()
            .any(|d| d.codigo == codigo && d.periodo == periodo)
        {
            continue;
        }
        out.push(DisciplinaMin {
            codigo,
            nome: text_of(&link),
            periodo,
        });
    }

    out
}

fn parse_lattes_url(doc: &Html) -> Option<String> {
    let sel = Selector::parse(".contatos a[href*='lattes.cnpq.br']").unwrap();
    doc.select(&sel)
        .next()
        .and_then(|a| a.value().attr("href"))
        .map(|href| href.trim().to_string())
        .filter(|href| !href.is_empty())
}

/// Interpreta a página de um servidor. Retorna `None` se o nome não puder
/// ser extraído (página de erro ou id inexistente).
pub fn parse_professor(html: &str, id: &str) -> Option<ProfessorPerfil> {
    let doc = Html::parse_document(html);
    let nome_sel = Selector::parse(".ficha-dados .ficha-campo.caps.maior").unwrap();
    let nome = doc
        .select(&nome_sel)
        .next()
        .map(|e| text_of(&e))
        .unwrap_or_default();
    if nome.is_empty() {
        return None;
    }

    let (formacao, areas) = parse_lattes(&doc);

    Some(ProfessorPerfil {
        id: id.to_string(),
        nome,
        formacao,
        areas,
        lattes_url: parse_lattes_url(&doc),
        projetos: parse_projetos(&doc),
        disciplinas: parse_disciplinas(&doc),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const FIXTURE: &str = r#"
    <div class="ficha-dados">
      <div class="ficha-campo caps maior">Maria da Silva</div>
    </div>
    <div class="contatos">
      <a href="http://lattes.cnpq.br/1234567890123456">Currículo Lattes</a>
    </div>
    <div id="lattes">
      <h3>Resumo</h3>
      <p>Pesquisadora em computação.</p>
      <h3>Formação acadêmica</h3>
      <p>
        Doutorado em Ciência da Computação (2010)<br />
        Mestrado em Ciência da Computação (2006)<br />
      </p>
      <h3>Áreas de atuação</h3>
      <p>Ciência da Computação<br>Educação<br><br>Robótica</p>
    </div>
    <div id="projetos">
      <table class="tabela-dados">
        <tr class="cor-fundo"><th class="tabela-quebra">Ensino</th></tr>
        <tr>
          <td><a href="/projetos/id/u9001">Projeto de Ensino</a></td>
          <td>01/03/2024</td><td>31/12/2024</td><td>20</td>
        </tr>
        <tr class="cor-fundo"><th class="tabela-quebra">Extensão</th></tr>
        <tr>
          <td><a href="/projetos/id/u9002">Projeto de Extensão</a></td>
          <td>2023</td><td>2024</td><td>10h</td>
        </tr>
        <tr class="cor-fundo"><th class="tabela-quebra">Pesquisa</th></tr>
        <tr>
          <td><a href="/projetos/id/u9003">Projeto de Pesquisa</a></td>
          <td>2025</td><td>2026</td><td></td>
        </tr>
      </table>
    </div>
    <div id="disciplinas">
      <table class="tabela-dados">
        <tr>
          <td>2026/2</td><td>T2</td>
          <td><a href="/disciplinas/cod/39000001">Algoritmos e Programação</a> - 4 créditos
            <div class="tooltip"><div class="tooltip-container">
              <table class="grade-horarios cor-borda">
                <tr class="cor-fundo"><th>Manhã</th><th>Tarde</th><th>Noite</th></tr>
                <tr><td></td><td><span class="grade-horarios-dia">SEG</span>14:00 - 14:50</td><td></td></tr>
              </table>
            </div></div>
          </td>
          <td>68</td>
          <td><a href="/cursos/cod/3900">Ciência da Computação</a></td>
        </tr>
        <tr>
          <td>2026/1</td><td>T1</td>
          <td><a href="/disciplinas/cod/39000002">Estruturas de Dados</a> - 4 créditos</td>
          <td>68</td>
          <td><a href="/cursos/cod/3900">Ciência da Computação</a></td>
        </tr>
        <tr>
          <td>2026/1</td><td>T1 - duplicada</td>
          <td><a href="/disciplinas/cod/39000002">Estruturas de Dados</a></td>
          <td>68</td>
          <td><a href="/cursos/cod/3900">Ciência da Computação</a></td>
        </tr>
      </table>
    </div>"#;

    #[test]
    fn parses_professor_fixture() {
        let p = parse_professor(FIXTURE, "12345").expect("perfil");
        assert_eq!(p.id, "12345");
        assert_eq!(p.nome, "Maria da Silva");
        assert_eq!(
            p.formacao.as_deref(),
            Some(
                "Doutorado em Ciência da Computação (2010)\nMestrado em Ciência da Computação (2006)"
            )
        );
        assert_eq!(
            p.areas,
            vec![
                "Ciência da Computação".to_string(),
                "Educação".to_string(),
                "Robótica".to_string()
            ]
        );
        assert_eq!(
            p.lattes_url.as_deref(),
            Some("http://lattes.cnpq.br/1234567890123456")
        );
    }

    #[test]
    fn parses_professor_projetos() {
        let p = parse_professor(FIXTURE, "12345").expect("perfil");
        assert_eq!(p.projetos.len(), 3);

        assert_eq!(p.projetos[0].id, "u9001");
        assert_eq!(p.projetos[0].titulo, "Projeto de Ensino");
        assert_eq!(p.projetos[0].tipo, "ENSINO");
        assert_eq!(p.projetos[0].inicio, "01/03/2024");
        assert_eq!(p.projetos[0].fim, "31/12/2024");
        assert_eq!(p.projetos[0].ch, Some(20));
        assert_eq!(p.projetos[0].coordenador, None);

        assert_eq!(p.projetos[1].tipo, "EXTENSAO");
        assert_eq!(p.projetos[1].ch, Some(10));
        assert_eq!(p.projetos[2].tipo, "PESQUISA");
        assert_eq!(p.projetos[2].ch, None);
    }

    #[test]
    fn parses_professor_disciplinas_deduplicadas() {
        let p = parse_professor(FIXTURE, "12345").expect("perfil");
        assert_eq!(p.disciplinas.len(), 2);
        assert_eq!(p.disciplinas[0].codigo, "39000001");
        assert_eq!(p.disciplinas[0].nome, "Algoritmos e Programação");
        assert_eq!(p.disciplinas[0].periodo, "2026/2");
        assert_eq!(p.disciplinas[1].codigo, "39000002");
        assert_eq!(p.disciplinas[1].periodo, "2026/1");
    }

    #[test]
    fn returns_none_without_name() {
        assert!(parse_professor("<html><body><p>Erro</p></body></html>", "0").is_none());
    }
}
