use crate::models::AcademicCalendar;
use regex::Regex;
use scraper::{Element, Html, Selector};

const INDEX_URL: &str = "https://wp.ufpel.edu.br/cra/calendarios-academicos/";

fn client() -> reqwest::Client {
    reqwest::Client::builder()
        .user_agent("e-UFPEL/0.1 (+https://github.com/eduardorwll/painel-ufpel)")
        .build()
        .expect("http client")
}

pub async fn fetch_calendar_html(ano: i32) -> Result<String, reqwest::Error> {
    let url = format!("{INDEX_URL}calendario-academico-{ano}/");
    client().get(url).send().await?.text().await
}

/// Busca o índice de calendários acadêmicos publicados pelo CRA.
pub async fn fetch_index_html() -> Result<String, reqwest::Error> {
    client().get(INDEX_URL).send().await?.text().await
}

/// Extrai os anos disponíveis no índice (`<h2>2026</h2>` e links
/// `calendario-academico-2026`), em ordem crescente e sem repetições.
pub fn parse_years(html: &str) -> Vec<i32> {
    let doc = Html::parse_document(html);
    let h2_sel = Selector::parse("h2").unwrap();
    let link_sel = Selector::parse("a[href*='calendario-academico-']").unwrap();
    let re_link = Regex::new(r"calendario-academico-(\d{4})").unwrap();

    let mut years: Vec<i32> = Vec::new();

    for heading in doc.select(&h2_sel) {
        let text = heading.text().collect::<String>();
        let trimmed = text.trim();
        if let Ok(year) = trimmed.parse::<i32>() {
            if (1900..=2200).contains(&year) {
                years.push(year);
            }
        }
    }

    for link in doc.select(&link_sel) {
        let href = link.value().attr("href").unwrap_or("");
        if let Some(caps) = re_link.captures(href) {
            if let Ok(year) = caps[1].parse::<i32>() {
                years.push(year);
            }
        }
    }

    years.sort_unstable();
    years.dedup();
    years
}

fn parse_month(text: &str) -> Option<u32> {
    let t = text.to_lowercase();
    let months = [
        "janeiro",
        "fevereiro",
        "março",
        "abril",
        "maio",
        "junho",
        "julho",
        "agosto",
        "setembro",
        "outubro",
        "novembro",
        "dezembro",
    ];
    months.iter().position(|m| t.contains(m)).map(|i| (i as u32) + 1)
}

fn parse_day(text: &str) -> Option<u32> {
    let digits: String = text.chars().take_while(|c| c.is_ascii_digit()).collect();
    digits.parse().ok()
}

/// Interpreta o calendário CRA (widget `cobalto-calendario`) de um ano.
pub fn parse_calendar(html: &str, ano: i32) -> AcademicCalendar {
    let doc = Html::parse_document(html);
    let linha_sel = Selector::parse(".cobalto-calendario-linha").unwrap();
    let dia_sel = Selector::parse(".cobalto-calendario-dia strong").unwrap();
    let desc_sel = Selector::parse(".cobalto-calendario-descricao").unwrap();
    let tipo_sel = Selector::parse(".cobalto-calendario-tipo").unwrap();

    let mut recessos: Vec<String> = Vec::new();
    let mut exames: Vec<String> = Vec::new();
    let mut facultativos: Vec<String> = Vec::new();
    let mut inicio: Option<String> = None;
    let mut fim: Option<String> = None;

    for line in doc.select(&linha_sel) {
        // Descobre o mês/cabeçalho anterior (irmão).
        let mut month = None;
        let mut prev = line.prev_sibling_element();
        while let Some(p) = prev {
            if p.value().classes().any(|c| c == "cobalto-calendario-mes") {
                month = parse_month(&p.text().collect::<String>());
                break;
            }
            prev = p.prev_sibling_element();
        }
        let Some(month) = month else { continue };

        let day_text = line
            .select(&dia_sel)
            .next()
            .map(|e| e.text().collect::<String>())
            .unwrap_or_default();
        let Some(day) = parse_day(&day_text) else { continue };

        let desc = line
            .select(&desc_sel)
            .next()
            .map(|e| e.text().collect::<String>())
            .unwrap_or_default();
        let tipo = line
            .select(&tipo_sel)
            .next()
            .and_then(|e| e.value().attr("title"))
            .unwrap_or("")
            .to_lowercase();

        let date = format!("{ano:04}-{month:02}-{day:02}");
        let d = desc.to_lowercase();

        // Classificação por descrição (o title do tipo é genérico p/ feriados+recessos+facultativos).
        if d.contains("facultativo") {
            facultativos.push(date.clone());
        } else if d.contains("feriado")
            || d.contains("recesso")
            || tipo.contains("feriado")
            || tipo.contains("recesso")
        {
            recessos.push(date.clone());
        }
        if (d.contains("início") || d.contains("inicio")) && d.contains("exame") {
            exames.push(date.clone());
        }
        if d.contains("2026/2") || d.contains("2026-2") {
            let is_start = (d.contains("início") || d.contains("inicio"))
                && (d.contains("semestre") || d.contains("letivo"));
            if is_start && inicio.is_none() {
                inicio = Some(date.clone());
            }
            let is_end = d.contains("último dia letivo")
                || d.contains("ultimo dia letivo")
                || (d.contains("fim") && d.contains("semestre"));
            if is_end && fim.is_none() {
                fim = Some(date.clone());
            }
        }
    }

    recessos.sort();
    recessos.dedup();
    exames.sort();
    exames.dedup();
    facultativos.sort();
    facultativos.dedup();

    AcademicCalendar {
        ano,
        inicio: inicio.unwrap_or_default(),
        fim: fim.unwrap_or_default(),
        recessos,
        exames,
        facultativos,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const FIXTURE: &str = r#"
    <div class="dados-cobalto cobalto-calendario">
      <div class="cobalto-calendario-mes"><strong>Agosto / 2026</strong></div>
      <div class="cobalto-calendario-linha">
        <span class="cobalto-calendario-tipo" title="2026 - Calendário de Feriados e Pontos facultativos e Recessos"></span>
        <span class="cobalto-calendario-dia"><strong>07 Sexta</strong></span>
        <span class="cobalto-calendario-descricao">Feriado: Independência.</span>
      </div>
      <div class="cobalto-calendario-linha">
        <span class="cobalto-calendario-tipo" title="2026 - Calendário de Feriados e Pontos facultativos e Recessos"></span>
        <span class="cobalto-calendario-dia"><strong>10 Segunda</strong></span>
        <span class="cobalto-calendario-descricao">Quarta-Feira de Cinzas (ponto facultativo até as 14 horas).</span>
      </div>
      <div class="cobalto-calendario-linha">
        <span class="cobalto-calendario-tipo" title="2026 - Calendário Acadêmico - Cursos Semestrais"></span>
        <span class="cobalto-calendario-dia"><strong>03 Segunda</strong></span>
        <span class="cobalto-calendario-descricao">INÍCIO: semestre letivo 2026/2.</span>
      </div>
      <div class="cobalto-calendario-linha">
        <span class="cobalto-calendario-tipo" title="2026 - Calendário Acadêmico - Cursos Semestrais"></span>
        <span class="cobalto-calendario-dia"><strong>14 Segunda</strong></span>
        <span class="cobalto-calendario-descricao">INÍCIO: Período de exames 2026/2.</span>
      </div>
      <div class="cobalto-calendario-mes"><strong>Dezembro / 2026</strong></div>
      <div class="cobalto-calendario-linha">
        <span class="cobalto-calendario-tipo" title="2026 - Calendário Acadêmico - Cursos Semestrais"></span>
        <span class="cobalto-calendario-dia"><strong>12 Sábado</strong></span>
        <span class="cobalto-calendario-descricao">Último dia letivo de 2026/2.</span>
      </div>
    </div>"#;

    #[test]
    fn parses_calendar_fixture() {
        let cal = parse_calendar(FIXTURE, 2026);
        assert_eq!(cal.ano, 2026);
        assert_eq!(cal.inicio, "2026-08-03");
        assert_eq!(cal.fim, "2026-12-12");
        assert!(cal.recessos.contains(&"2026-08-07".to_string()));
        assert!(cal.facultativos.contains(&"2026-08-10".to_string()));
        assert!(cal.exames.contains(&"2026-08-14".to_string()));
        // Facultativo não deve entrar em recessos; exame não deve entrar em recessos.
        assert!(!cal.recessos.contains(&"2026-08-10".to_string()));
        assert!(!cal.recessos.contains(&"2026-08-14".to_string()));
    }

    #[test]
    fn parses_month_and_day() {
        assert_eq!(parse_month("Janeiro / 2026"), Some(1));
        assert_eq!(parse_month("Dezembro / 2026"), Some(12));
        assert_eq!(parse_day("01 Quinta"), Some(1));
        assert_eq!(parse_day(""), None);
    }

    const INDEX_FIXTURE: &str = r#"
    <div class="entry-content">
      <h2>2027</h2>
      <ul>
        <li><a href="https://wp.ufpel.edu.br/cra/calendarios-academicos/calendario-academico-2027/">Calendário 2027</a></li>
      </ul>
      <h2>2026</h2>
      <ul>
        <li><a href="https://wp.ufpel.edu.br/cra/calendarios-academicos/calendario-academico-2026/">Calendário 2026</a></li>
      </ul>
      <h2>2025</h2>
      <ul>
        <li><a href="https://wp.ufpel.edu.br/cra/calendarios-academicos/calendario-academico-2025/">Calendário 2025</a></li>
      </ul>
      <h2>Outros calendários</h2>
      <p><a href="https://wp.ufpel.edu.br/cra/calendarios-academicos/">Voltar ao índice</a></p>
    </div>"#;

    #[test]
    fn parses_index_years() {
        assert_eq!(parse_years(INDEX_FIXTURE), vec![2025, 2026, 2027]);
    }

    #[test]
    fn parses_years_without_duplicates() {
        let html = r#"<h2>2026</h2>
        <a href="/cra/calendarios-academicos/calendario-academico-2026/">2026</a>"#;
        assert_eq!(parse_years(html), vec![2026]);
        assert!(parse_years("<p>nada aqui</p>").is_empty());
    }
}
