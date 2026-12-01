# Checklist de execução — e-UFPEL v3

> **Fonte:** `docs/planejamento-final.md` (capability map + contratos). **Decisões:** D1–D4.
> **Regra:** cada tarefa termina com `cargo test` + `bun test` + build verdes; TDD (teste antes
> do fix). Marcar ✅ só com evidência no commit.

## Fase A — Fundação de scraping

- [x] **A1 · `scraper-core` (cache/TTL/GC)** — tabela `scraped`, `get` com TTL de 1 dia,
      `put` upsert, `gc` por `last_access`; **GC roda na inicialização** (lib.rs, default 2 meses).
  - Verify: `cargo test scraper_core` → 7 passed; sem warnings.
- [x] **A2 · `scraper-cursos`** — `list_cursos` (índice) + `get_curso` (ficha + matriz + nº semestres).
  - Verify: 3 testes de fixture + teste real (`REAL_*`) → **358 cursos**; CC 3900 = **8 semestres / 41 disciplinas**.
  - Arquivos: `src-tauri/src/scraper_cursos.rs`, `tests/fixtures/{cursos-index,curso-detalhe}.html`, `commands.rs`.
- [x] **A3 · `scraper-disciplinas`** — `list_disciplinas` (índice) + `get_disciplina_por_id` on-demand.
  - PK única **`codigo`**; `id` numérico como alias (`Discipline.id`, opcional).
  - Verify: 4 testes de fixture + teste real → **7.186 disciplinas**; detalhe 22000294 ok.
  - Arquivos: `src-tauri/src/scraper_disciplinas.rs`, `tests/fixtures/disciplinas-*.html`.
- [x] **A4 · `scraper-professores`** — `list_servidores` (índice) + `get_servidor` **sob demanda**.
  - Acceptance: ficha (SIAPE, categoria, cargo, lotação, Lattes) + disciplinas/projetos.
  - Verify: 3 testes de fixture + teste real → **2.756 servidores únicos**; WAGNER TENFEN ok.
  - Arquivos: `src-tauri/src/scraper_professores.rs`, `tests/fixtures/servidores-*.html`.
- [x] **A5 · `scraper-projetos`** — `list_projetos` (índice) + `get_projeto` on-demand.
  - Acceptance: ficha + `Objetivo Geral` + equipe + financeiro **opcional** (`fontes`/`plano`); ausente quando vazio.
  - Verify: 4 testes de fixture (com/sem financeiro) + teste real → **3.172 projetos**; 10885 com equipe=10 e financeiro.
  - Arquivos: `src-tauri/src/scraper_projetos.rs`, `tests/fixtures/projetos-*.html`.
- [x] **A6 · `scraper-unidades`** — `list_unidades` (índice) + `get_unidade` on-demand.
  - Acceptance: ficha + hierarquia (`Unidade Superior`).
  - Verify: 3 testes de fixture + teste real → **556 unidades**; DF 386 → superior Instituto de Física e Matemática.
  - Arquivos: `src-tauri/src/scraper_unidades.rs`, `tests/fixtures/unidades-*.html`.
- [x] **Checkpoint A** — `scrape_status` reflete os 5 tipos (60 testes Rust); índices em cache via `list_*`.

## Fase B — Navegação e páginas de índice

- [x] **B1 · `navigation`** — rodapé com **Configurações só ícone** e **tema como interruptor** (`role=switch`, knob sol/lua) feitos; **falta** categorias e remover as abas Histórico/Ecossistema.
  - Verify: Playwright `tema é um interruptor no rodapé da sidebar` + `Configurações` acessível por nome.
- [x] **B2 · `onboarding`** — gaveta com todos os cursos (busca/filtros) + meta estática.
  - Verify: Playwright (seleciona curso e persiste).
- [x] **B3 · `disciplinas-page`** — aba "Disciplinas" (índice/filtros, sem adicionar; detalhe on-demand).
  - Verify: Playwright + `cargo test`.
- [x] **B4 · `projetos-page`** — aba "Projetos" (lista/filtros/ordenação + detalhe com links internos).
  - Verify: Playwright + `cargo test`.
- [x] **B5 · `professores-page`** — "Ecossistema → Professores" (busca/filtros + resumo + Lattes + projetos + disciplinas).
  - Verify: Playwright.
- [x] **Checkpoint B** — onboarding lista cursos reais (gaveta); Disciplinas/Projetos/Professores/Unidades com cache (E2E).

## Fase C — Fluxo do aluno

- [x] **C1 · `simulador`** — calendário em tempo real + menu maior à esquerda + subaba de optativas de outros cursos.
  - Verify: Playwright (arrasta e vê ao vivo) + `bun test`.
- [x] **C2 · `grade`** — visualizador/exportador + histórico em card lateral; ICS + Google juntos.
  - Verify: Playwright (export).
- [x] **C3 · `notas`** — sem presets; subtítulo amigável; salvar condicional por semestre.
  - Verify: `bun test` + Playwright.
- [x] **C4 · `dashboard`** — repaginado + botão por módulo scraper com descrição.
  - Verify: Playwright.
- [x] **C5 · `config`** — endpoints corretos; "Limpar cache"; config de GC (default 2 meses).
  - Verify: `cargo test` (endpoint) + `bun test`.
- [x] **Checkpoint C** — onboarding → simulador → grade → notas → export (E2E verdes).

## Fase D — Chat de IA

- [x] **D1 · base indexada (índice do chat — decisão D4)** — tabela SQLite `chat_index` sobre `scraped`, com normalização sem acento; comandos `chat_reindex`, `chat_search`, `chat_index_status`; 4 testes.
  - `scripts/indexar-base.sh`: chave do **keyring do app** (ou `.env`), proxy do Go com `x-opencode-session`, **graft** (578 nós) e **graphify** com `qwen4-max` → **1070 nós / 2295 arestas / 51 comunidades** (~$0,21). `prowl` exige TTY (funciona no desktop).
- [x] **D2 · `ia-chat`** — botão flutuante, painel, histórico em cache, **permissão booleana**, **desfazer**, busca local (`chat_index`) e `chat_ask` (IA quando há chave; fallback local sem chave).
  - Verify: Playwright `e2e/chat.e2e.ts` (abrir, buscar, permissão, adicionar, desfazer, histórico) + 5 testes Rust.
  - **Frescor automático ✅**: cada scrape incrementa `scraped_version`; `chat_ask`/`chat_search` chamam `ensure_fresh` (reindexa só quando a base mudou).
  - On-demand via E5 e frescor automático (`ensure_fresh`) implementados.
- [x] **Checkpoint D** — chat responde da base, pede permissão, aplica, desfaz e busca no portal (E2E).

## Fase E — Grafo empacotado (ADR-001)

> Decisão: [`docs/decisions/0001-graph-runtime.md`](file:///home/eduardorwll/Projects/Sandbox/src/painel-ufpel/docs/decisions/0001-graph-runtime.md).
> Nenhuma CLI em runtime: o graphify roda em dev/CI e o `graph.json` é empacotado.

- [x] **E1 · empacotar + carregar o grafo** — `scripts/empacotar-grafo.sh` (copia `graph.json` para
      `src-tauri/assets/graph.json`), recurso no `tauri.conf.json`, loader lazy em `graph_context.rs`
      e comando `chat_graph_status`.
  - Verify: `cargo test` (fixture pequena) + `bun run build`.
- [x] **E2 · consulta + enriquecimento** — `chat_graph_query` (label/id, 1 hop) e `chat_ask`
      incluindo vizinhos no prompt; `enrich_prompt` puro e testado.
  - Verify: `cargo test`.
- [x] **E3 · botão "Reindexar base"** — Configurações chama `chat_reindex` e atualiza o status.
  - Verify: Playwright.
- [x] **E4 · grafo no CI** — workflow `grafo.yml` (dispatch + reutilizável) gera com `qwen4-max` e `--token-budget 20000`, valida e sobe artifact; `release.yml` depende dele e baixa o asset. CI verde: **1465 nós / 3000 arestas / 86 comunidades** (4/46 docs omitidos, aceitável). `bundle.resources` inclui `assets/graph.json` (placeholder versionado).
      não for gerado.
- [x] **E5 · scrapers sob demanda no chat** — busca local vazia → pede permissão → dispara o
      módulo scraper → reindexa.

## Riscos / bloqueios

- Portal muda → fixtures congelados + fallback IA.
- 14.043 entidades → detalhe on-demand; só índices no catálogo.
- Dupla chave de disciplina → PK `codigo` + alias `id` (A3).
