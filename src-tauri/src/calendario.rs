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
    let mes_sel = Selector::parse(".cobalto-calendario-mes").unwrap();
    let dia_sel = Selector::parse(".cobalto-calendario-dia strong").unwrap();
    let desc_sel = Selector::parse(".cobalto-calendario-descricao").unwrap();
    let tipo_sel = Selector::parse(".cobalto-calendario-tipo").unwrap();

    let mut recessos: Vec<String> = Vec::new();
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

        if tipo.contains("feriado")
            || tipo.contains("recesso")
            || tipo.contains("facultativo")
        {
            recessos.push(date.clone());
        }

        let d = desc.to_lowercase();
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

    AcademicCalendar {
        ano,
        inicio: inicio.unwrap_or_default(),
        fim: fim.unwrap_or_default(),
        recessos,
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
        <span class="cobalto-calendario-descricao">Recesso.</span>
      </div>
      <div class="cobalto-calendario-linha">
        <span class="cobalto-calendario-tipo" title="2026 - Calendário Acadêmico - Cursos Semestrais"></span>
        <span class="cobalto-calendario-dia"><strong>03 Segunda</strong></span>
        <span class="cobalto-calendario-descricao">INÍCIO: semestre letivo 2026/2.</span>
      </div>
      <div class="cobalto-calendario-mes"><strong>Dezembro / 2026</strong></div>
      <div class="cobalto-calendario-linha">
        <span class="cobalto-calendario-tipo" title="2026 - Calendário Acadêmico - Cursos Semestrais"></span>
        <span class="cobalto-calendario-dia"><strong>19 Sábado</strong></span>
        <span class="cobalto-calendario-descricao">Último dia letivo de 2026/2.</span>
      </div>
    </div>"#;

    #[test]
    fn parses_calendar_fixture() {
        let cal = parse_calendar(FIXTURE, 2026);
        assert_eq!(cal.ano, 2026);
        assert_eq!(cal.inicio, "2026-08-03");
        assert_eq!(cal.fim, "2026-12-19");
        assert!(cal.recessos.contains(&"2026-08-07".to_string()));
    }

    #[test]
    fn parses_month_and_day() {
        assert_eq!(parse_month("Janeiro / 2026"), Some(1));
        assert_eq!(parse_month("Dezembro / 2026"), Some(12));
        assert_eq!(parse_day("01 Quinta"), Some(1));
        assert_eq!(parse_day(""), None);
    }
}
