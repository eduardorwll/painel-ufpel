# Todo — e-UFPEL (roadmap v2)

> Base: `plan.md` §13. **TDD obrigatório** (Prove-It para bugs). Tarefas S/M (≤5 arquivos).
> Formato: **Acceptance** / **Verify** / **Deps** / **Files**.

## ✅ Concluído
- MVP (matriz, grade, disciplina, notas, cockpit, export) · OAuth · calendário CRA · IA live ·
  ecossistema · persistência SQLite + backup · CI/release · P3 (professor real + índice de anos).

---

## ✅ Fase V2.1 · Configurações (`ai-config` + `settings-hub`) — concluída

### Task 1 — Comandos de config de IA
- **Acceptance:** `ai_set_config(provider, baseUrl, model)` + `ai_status` com `hasKey`; chave no keyring.
- **Verify:** `cargo test` (ai.rs).
- **Deps:** — · **Files:** `src-tauri/src/ai.rs`, `commands.rs`, `lib.rs`.

### Task 2 — Aba "Configurações" (Perfil + IA + aparência)
- **Acceptance:** Configurações reúne Perfil (sliders 1–8), IA (provider/modelo/base URL/chave) e aparência (tema); Cockpit fica só com métricas + botão "gerar insights".
- **Verify:** `bun run build`.
- **Deps:** T1 · **Files:** `src/features/Configuracoes.tsx` (novo), `src/App.tsx`, `src/components/Sidebar.tsx`, `src/features/Cockpit.tsx`.

### Task 3 — Máscara da chave + erros humanizados
- **Acceptance:** após salvar, o campo mostra bolinhas (não vazio); erros com mensagem clara (sem silêncio).
- **Verify:** `bun run build` + manual.
- **Deps:** T2 · **Files:** `src/features/Configuracoes.tsx`.

### Task 4 — Endpoints corretos (opencode go / Gemini)
- **Acceptance:** opencode go `POST {base}/api/experimental/generate/text` (Bearer); Gemini `POST {base}/v1beta/interactions` (verificar doc).
- **Verify:** `cargo test` (montagem do payload/URL).
- **Deps:** T1 · **Files:** `src-tauri/src/ai.rs`.
- **Status:** ✅ `endpoint(provider, base)` puro + 2 testes (`builds_opencode_endpoint`, `builds_gemini_endpoint`, incluindo base com barra final).

### Task 5 — Paleta UFPel (aproximada) + off-white + contraste
- **Acceptance:** tokens de cor (ground off-white, ink, accent azul UFPel); contraste ≥ 4.5:1; pills/células com contraste.
- **Verify:** `bun run build` + `break-ui` (tema claro/escuro).
- **Deps:** T2 · **Files:** `src/index.css`, `src/components/ui.tsx`.
- **Status:** ✅ `src/lib/contrast.test.ts` lê os tokens reais do CSS e exige ≥ 4.5:1 (claro, escuro e branco sobre `#00408f`).

### Checkpoint V2.1 — Configurações central funciona; chave mascarada; cores ajustadas.

---

## ✅ Fase V2.2 · Scrapers (`scraper-discipline` + `scraper-calendar`) — concluída

> Task 7 (turmas/professores reais), 8 (exames/facultativos no `.ics`), 9 (fallback IA) e 10 (origem visível).

### Task 6 — Documentar layouts do portal
- **Acceptance:** nota em `docs/scraping.md` com os seletores/estrutura de: disciplina, professor e **últimos 4 calendários** CRA.
- **Verify:** revisão manual (link de origem).
- **Deps:** — · **Files:** `docs/scraping.md`.
- **Status:** ✅ `docs/scraping.md` com seletores de curso/disciplina/professor/calendário, regex de horários, classificação por descrição e nota de que os anos são **dinâmicos** (não fixos em 4).

### Task 7 — Parser da disciplina (ementa/objetivos/conteúdo/bibliografia + turmas/professores reais)
- **Acceptance:** extrai ementa, objetivos, conteúdo programático, bibliografia (básica/complementar) e turmas com **horário + professor (id)**; sem "Prof. Exemplo".
- **Verify:** `cargo test` com fixtures reais.
- **Deps:** T6 · **Files:** `src-tauri/src/scraper.rs`, `tests/fixtures/disciplina.html`.

### Task 8 — Parser do calendário completo
- **Acceptance:** extrai `Último dia letivo de YYYY/S.` (fim), `INÍCIO`, recessos, feriados, início dos exames, facultativos (padrões dos últimos 4 anos).
- **Verify:** `cargo test` com fixtures dos últimos 4 calendários.
- **Deps:** T6 · **Files:** `src-tauri/src/calendario.rs`, `tests/fixtures/calendario-*.html`.

### Task 9 — Fallback por IA no parsing
- **Acceptance:** se o parse determinístico falhar, tenta o provider (opencode go/Gemini) com o conteúdo; resultado validado na borda.
- **Verify:** `cargo test` (mock).
- **Deps:** T1, T7/T8 · **Files:** `src-tauri/src/scraper.rs`, `calendario.rs`.

### Task 10 — Origem visível
- **Acceptance:** botão/link "fonte" em cada dado scrapeado (disciplina/professor/calendário), abrindo a página original.
- **Verify:** `bun run build`.
- **Deps:** T7/T8 · **Files:** `src/features/Disciplina.tsx`, `Ecosystem.tsx`, `Calendar.tsx`.
- **Status:** ✅ disciplina (`/disciplinas/cod/{codigo}`), professor (`/servidores/id/{id}`) e **calendário** (link "Calendário oficial {ano}" → CRA) com `target="_blank"`.

### Checkpoint V2.2 — dados reais (sem "Prof. Exemplo") + .ics com datas/recessos corretos.

---

## ✅ Fase V2.3 · Grade oficial + histórico (`grade-official` + `grades-ux`) — concluída

> Task 11–15 concluídas (comandos, simulador + salvar oficial, Histórico, notas com presets/relatório, auto-avanço).

### Task 11 — Modelo + comandos de grade/histórico
- **Acceptance:** `GradeOficial`/`HistoricoSemestre` (serde); `save_grade_oficial`, `get_grade_oficial`, `list_historico` no SQLite.
- **Verify:** `cargo test`.
- **Deps:** — · **Files:** `models.rs`, `repository.rs`, `commands.rs`, `lib.rs`.

### Task 12 — "Simulador de rematrícula" + salvar grade oficial
- **Acceptance:** aba renomeada; botão "Salvar como grade oficial" grava por semestre.
- **Verify:** `bun run build`.
- **Deps:** T11 · **Files:** `src/features/Matriz.tsx`, `src/components/Sidebar.tsx`, `src/lib/grade.ts`.

### Task 13 — Aba "Histórico"
- **Acceptance:** lista grades oficiais + notas por semestre; semestres passados editáveis com **dupla confirmação**; última versão salva é a vigente.
- **Verify:** `bun run build`.
- **Deps:** T12 · **Files:** `src/features/Historico.tsx` (novo), `src/App.tsx`, `src/components/Sidebar.tsx`.
- **Status:** ✅ **bug corrigido**: abrir um semestre passado carregava a grade mas "Salvar grade oficial" gravava no semestre **atual**. Agora `editandoSemestre` (transiente, fora do persist) define o alvo, com **2ª confirmação** antes de sobrescrever e banner "Sair da edição". Testes em `src/store/app-store.test.ts`.

### Task 14 — Notas: matriculadas + presets + Calcular + relatório
- **Acceptance:** só disciplinas da grade oficial; input numérico **sem setinhas**; presets; botão "Calcular" com mini-relatório ("focar em X").
- **Verify:** `bun test` (lógica de filtro/relatório) + build.
- **Deps:** T13 · **Files:** `src/features/Grades.tsx`, `src/index.css`.

### Task 15 — Auto-avanço de semestre
- **Acceptance:** quando `Último dia letivo`/recesso passa, o semestre atual arquiva e o próximo vira atual (com aviso).
- **Verify:** `bun test` (lógica de data).
- **Deps:** T11, T8 · **Files:** `src/lib/semestre.ts` (novo), `src/store/app-store.ts`.

### Checkpoint V2.3 — grade oficial + histórico + notas corretas e auto-avanço.

---

## ✅ Fase V2.4 · Onboarding — concluída

### Task 16 — Tela de boas-vindas
- **Acceptance:** no primeiro uso, pede **nome + curso + semestre atual**; persiste em Settings.
- **Verify:** `bun run build`.
- **Deps:** T2, T12 · **Files:** `src/features/Onboarding.tsx` (novo), `src/App.tsx`.

---

## ✅ Fase V2.5 · UI polish + export (`ui-polish` + `export-ics`) — concluída

> ✅ Task 17/18/19/20/21/22 (drag, pré-req, sidebar, flexbox, `.ics` com destino, break-ui com worst-case + screenshots + fixes).

### Task 17 — Drag & drop (fix)
- **Acceptance:** pill **não some atrás do calendário** (z-index) e a **drop zone** fica clara; drop adiciona pela turma escolhida.
- **Verify:** manual + Playwright (drag).
- **Deps:** — · **Files:** `src/features/Calendar.tsx`.
- **Status:** ✅ **bug real corrigido**: o `DndContext` envolvia só a lista, então o `DroppableGrid` nunca era registrado e o drop não fazia nada. Agora envolve as duas colunas; E2E `e2e/flows.e2e.ts` arrasta de verdade e verifica "1 disciplina(s)".

### Task 18 — Pré-requisito visível
- **Acceptance:** badge/aviso claro de pré-requisito pendente na matriz e na grade.
- **Verify:** `bun test` (conflito PRE_REQ) + build.
- **Deps:** — · **Files:** `src/features/Matriz.tsx`, `src/features/Calendar.tsx`.

### Task 19 — Sidebar centralizada
- **Acceptance:** ícones centralizados quando colapsada (sem margem maior à direita). *(iniciado)*
- **Verify:** `bun run build`.
- **Deps:** — · **Files:** `src/components/Sidebar.tsx`.

### Task 20 — Flexbox no layout
- **Acceptance:** layout app e web usam flexbox (sem overflow lateral).
- **Verify:** `bun run build` + inspeção 1440/768/390.
- **Deps:** — · **Files:** `src/App.tsx`, `src/index.css`.

### Task 21 — Export `.ics` (destino + datas + recessos)
- **Acceptance:** diálogo "Salvar como" (Tauri dialog) + datas corretas do calendário + recessos/feriados/exames/facultativos no `.ics`.
- **Verify:** `bun test` (ICS) + `cargo test` (calendário).
- **Deps:** T8 · **Files:** `src/lib/ics.ts`, `src/features/Calendar.tsx`, `src-tauri/src/commands.rs` (dialog).

### Task 22 — break-ui (dados extremos)
- **Acceptance:** toggle dev "Demo/Worst case" com nomes longos, lista vazia, 1 item, 1000+ turmas, diacríticos; relatório de quebras + fixes.
- **Verify:** `e2e/break-ui.e2e.ts` (3 larguras, `overflowX=0`) + screenshots inspecionados + fixes aplicados.
- **Deps:** — · **Files:** `src/lib/sample-data.ts` (fixtures worst-case), `src/components/DevDataToggle.tsx`, `e2e/break-ui.e2e.ts`.
- **Status:** ✅ toggle dev-only, 9 screenshots (1440/768/390); quebras corrigidas (badge de pré-req compacto, `title` em nomes truncados, professores reais). Também rodado no **desktop real** via `scripts/desktop-e2e.sh`.

### Checkpoint V2.5 — bugs de UI resolvidos; .ics correto; UI resistente a dados extremos.

---

## ✅ Fase V2.6 · Testes E2E — concluída (Playwright + CI)

> Task 23 (Playwright: 4 testes), 24 (E2E gráfico do desktop via Xvfb + xdotool) e 25 (CI roda E2E). O WebDriver (`tauri-driver`) exige `WebKitWebDriver`, indisponível no Arch.

### Task 23 — Playwright (web)
- **Acceptance:** e2e dos fluxos: onboarding → matriz → grade (drag/conflito) → notas → config → export.
- **Verify:** `bunx playwright test`.
- **Deps:** V2.1–V2.5 · **Files:** `e2e/*.spec.ts`, `playwright.config.ts`.
- **Status:** ✅ **13 testes**: 4 smoke (abas, adicionar turma **com efeito "na grade"**, sem "carga máxima") + 1 **onboarding dedicado** (Bem-vindo, autofocus, Enter, persistência no reload) + 5 flows (**drag** dnd-kit, **conflito** de horário, **notas + Calcular** com relatório escopado, **tema + provider de IA** persistentes, **export .ics** com aula/RRULE/EXDATE/fim/exames) + 3 break-ui. Revisão em dois eixos aplicada (achados corrigidos).

### Task 24 — E2E no desktop
- **Acceptance:** e2e no app real (fluxo crítico).
- **Verify:** ✅ `bun run e2e:desktop:graphics` (Xvfb + xdotool: onboarding → 8 abas → worst case, 12 screenshots, asserções de Δ px). WebDriver (`tauri-driver`) fica disponível em `e2e-desktop/` para ambientes com `WebKitWebDriver`.
- **Deps:** T23 · **Files:** `scripts/desktop-e2e.sh`, `scripts/fetch-e2e-tools.sh`, `e2e-desktop/`, `docs/e2e-desktop.md`.
- **Status:** ✅ gráfico executado neste ambiente; ⚠️ WebDriver bloqueado (Arch não empacota `WebKitWebDriver`).

### Task 25 — CI roda E2E
- **Acceptance:** `ci.yml` executa unit + E2E web.
- **Verify:** push → Actions verde.
- **Deps:** T23 · **Files:** `.github/workflows/ci.yml`.
- **Status:** ✅ Actions verde nos últimos 3 pushes (inclui `bun test`, Playwright e `cargo test`).

### Checkpoint V2.6 — suíte completa verde (unit + integração + E2E).

---

## Riscos
| Risco | Impacto | Mitigação |
|---|---|---|
| Layout do portal muda | parser quebra | fixtures congelados + fallback IA |
| Endpoint Gemini incerto (`/v1beta/interactions`) | IA falha | verificar doc antes de T4; fallback determinístico |
| Auto-avanço com data errada | histórico errado | derivar só do calendário; aviso antes de arquivar |
| E2E desktop (tauri-driver) frágil | CI lento | E2E web primeiro; desktop separado |

## Observação
Pequenas edições já aplicadas no working tree (setinhas dos inputs — Task 14; centralização da sidebar — Task 19) serão commitadas junto com o trabalho aprovado.
