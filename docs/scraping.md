# Scraping do portal UFPel — layouts e seletores

Documento de referência dos parsers (Task 6 do roadmap v2). Tudo aqui foi
extraído do código em `src-tauri/src/scraper.rs` e `src-tauri/src/calendario.rs`
e validado por fixtures nos testes (`cargo test`).

> Regra: **determinístico primeiro**, IA como fallback (`ai.rs` →
> `complete_with_defaults`) quando um campo obrigatório vier vazio.

---

## 1. Página do curso — matriz curricular

`GET https://institucional.ufpel.edu.br/cursos/cod/3900`

| O que | Seletor |
|---|---|
| Acordeões por semestre/optativas/complementares | `#curriculo .accordion` |
| Cabeçalho do acordeão (nome do período) | `h3[data-control]` |
| Linhas de disciplina | `table.tabela-disciplinas tr` |
| Link da disciplina | `a` (href `/disciplinas/cod/{codigo}`) |
| Detalhe (carga horária / créditos) | `span.tabela-detalhe-info` |

O cabeçalho define o período: contém `optativa` → `OPT`, `complementar` → `COMP`,
senão o primeiro número é o semestre (`1º SEMESTRE` → `1`).

## 2. Página da disciplina — ementa, turmas e professores

`GET https://institucional.ufpel.edu.br/disciplinas/cod/{codigo}`

| O que | Seletor |
|---|---|
| Nome da disciplina | `.ficha-dados .ficha-campo.caps.maior` |
| Pares rótulo/valor (carga horária, créditos) | `.ficha-label` + valor irmão |
| Acordeões de conteúdo | `#informacoes .accordion` |
| Título do acordeão | `h3[data-control]` |
| Corpo | `.accordion-content` |
| Itens (bibliografia etc.) | `li` |
| Tabela de turmas | `#turmas .accordion` + `table.tabela-dados tr` |
| Professores | `a[href^='/servidores/id/']` (o **id** do servidor vem do href) |
| Horários | `table.grade-horarios` |

Acordeões reconhecidos por texto do título: `ementa`, `objetivo(s)`,
`conteúdo`/`conteudo`, `bibliografia` (básica e complementar).

### Horários (`grade-horarios`)

O dia só aparece no primeiro bloco e **vale para os blocos seguintes** até o
próximo `span` com dia:

```html
<td>
  <span class="grade-horarios-dia">SEG</span>08:00 - 08:50<br>
  <span class="grade-horarios-dia"></span>08:50 - 09:40<br>
  <span class="grade-horarios-dia">QUI</span>10:00 - 10:50<br>
</td>
```

Regex usados: `grade-horarios-dia">([A-Z]{3})` e `(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})`.
Dias mapeados: `SEG TER QUA QUI SEX` (sábado/domingo não aparecem na grade).

## 3. Página do professor

`GET https://institucional.ufpel.edu.br/servidores/id/{id}`

Usada para resolver nome, Lattes, projetos e disciplinas do professor a partir do
id coletado na disciplina (sem "Prof. Exemplo").

| O que | Seletor |
|---|---|
| Nome | `.ficha-dados .ficha-campo.caps.maior` |
| Lattes | `.contatos a[href*='lattes.cnpq.br']` |
| Formação (títulos) | `#lattes h3` |
| Projetos | `#projetos table.tabela-dados tr` + `th.tabela-quebra` |
| Link do projeto | `a[href*='/projetos/id/']` |
| Disciplinas ministradas | `#disciplinas table.tabela-dados tr` |
| Link da disciplina | `a[href*='/disciplinas/cod/']` |

## 4. Calendário acadêmico — CRA (WordPress)

Índice: `GET https://wp.ufpel.edu.br/cra/calendarios-academicos/`
Calendário de um ano: `GET https://wp.ufpel.edu.br/cra/calendarios-academicos/calendario-academico-{ano}/`

| O que | Seletor |
|---|---|
| Anos disponíveis | `h2` (texto numérico) e `a[href*='calendario-academico-']` (regex `(\d{4})`) |
| Linhas do calendário | `.cobalto-calendario-linha` |
| Dia (data) | `.cobalto-calendario-dia strong` |
| Descrição | `.cobalto-calendario-descricao` |
| Tipo | `.cobalto-calendario-tipo` |

**Anos são dinâmicos** (não fixos em 4): `parse_years` devolve todos os anos do
índice, ordenados e sem repetição. O MVP usa 2026 por padrão, mas o índice
permite qualquer ano publicado.

### Classificação por descrição

| Descrição contém | Vai para |
|---|---|
| `facultativo` | `facultativos` (viram `EXDATE` no `.ics`) |
| `feriado`, `recesso` | `recessos` (viram `EXDATE` no `.ics`) |
| `início` + `exame` | `exames` (viram `VEVENT` de dia inteiro) |
| `último dia letivo` | `fim` (fim da recorrência `UNTIL`) |
| `início` do semestre | `inicio` (`DTSTART`) |

## 5. Rate limit e user-agent

- User-agent identificado: `PainelUFPel/0.1 (+https://github.com/eduardorwll/painel-ufpel)`.
- Scraping sob demanda (botão "Atualizar do portal"), nunca em loop.
- Cache em SQLite; falha de rede não derruba a UI (usa amostra/cache).

## 6. Fallback por IA

Quando ementa/objetivos/conteúdo/bibliografia vêm vazios, `get_disciplina` chama
o provider configurado (opencode go ou Gemini) com o texto da página (~6000
chars) e preenche o que faltar. Resposta validada na borda; sem chave, o
fallback é simplesmente ignorado.
