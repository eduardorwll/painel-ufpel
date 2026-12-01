# Todo — Painel UFPel (checklist de tarefas)

> **Artefato:** task list derivada de `plan.md` (SPEC v2).
> **Base:** `planning-and-task-breakdown` + `test-driven-development`.
> **Regra:** Red→Green→Refactor; `safe-refactor`; nenhuma tarefa toca >~5 arquivos.
> **Contexto obrigatório:** usar `graft`/`graphify` antes de grep/leitura cega (ver `AGENTS.md`).

Formato por tarefa: **Acceptance** / **Verify** / **Deps** / **Files**.

---

## Fase 0 — Setup obrigatório + aprovação

### Task 0 — Indexar contexto (graft + graphify)
- **Acceptance:** `graft map` e `graphify extract . --out .` rodam no repo; `graft/` e `graphify-out/` no `.gitignore`.
- **Verify:** `graft check`; `graphify query "conflitos"`.
- **Deps:** nenhuma.
- **Files:** `.gitignore`, `graft/`, `graphify-out/`.

- [ ] `plan.md` aprovado (decisões travadas no §0; open questions §10 respondidas no kickoff).

---

## Fase 1 — Fundação (`foundation`)

### Task 1 — Scaffold Tauri + Vite + React + TS
- **Acceptance:** `bun run tauri dev` abre o app; estrutura de pastas criada.
- **Verify:** `bun run tauri dev`; `bun run build`.
- **Deps:** T0. **Files:** `package.json`, `vite.config.ts`, `src-tauri/`, `src/`, `index.html`.

### Task 2 — Tailwind + shadcn/ui + tokens
- **Acceptance:** tema claro/escuro com paleta UFPel; componentes base.
- **Verify:** `bun run typecheck`; manual.
- **Deps:** T1. **Files:** `tailwind.config.*`, `src/styles/`, `components.json`, `src/components/ui/`.

### Task 3 — Layout + sidebar retrátil (Framer Motion) + abas
- **Acceptance:** sidebar colapsa/expande com `AnimatePresence`; navegação entre as abas.
- **Verify:** `bunx vitest run`; manual 1440/768/390.
- **Deps:** T2. **Files:** `src/components/layout/`, `src/routes.tsx`.

### Task 4 — Tooling: Vitest, ESLint, Prettier, typecheck, pre-commit, CI
- **Acceptance:** `bunx vitest run`, `bun run lint`, `bun run typecheck` verdes; CI verde.
- **Verify:** os três comandos + push.
- **Deps:** T1. **Files:** `vitest.config.ts`, `.eslintrc`, `.prettierrc`, `tsconfig.json`, `.github/workflows/`.

### Checkpoint: Fundação
- [ ] App roda; sidebar retrátil; testes/lint/type verdes.

---

## Fase 2 — Scraper + Dados (`data-scraper`)

### Task 5 — Modelos serde + tipos TS espelhados
- **Acceptance:** `Course`, `Discipline`, `Turma`, `Professor`, `Project`, `AcademicCalendar` espelhados.
- **Verify:** `cargo test` + `bun run typecheck`.
- **Deps:** T1. **Files:** `src-tauri/src/models/`, `src/lib/types.ts`.

### Task 6 — Parser página do curso (matriz)
- **Acceptance:** extrai semestres, caráter, créditos, horas, pré-requisitos de fixtures.
- **Verify:** `cargo test` (fixture congelado).
- **Deps:** T5. **Files:** `src-tauri/src/scraper/curso.rs`, `tests/fixtures/curso-3900.html`.

### Task 7 — Parser página do curso (turmas + horários)
- **Acceptance:** turmas com `grade-horarios` → blocos `{dia,inicio,fim}` agrupados.
- **Verify:** `cargo test` (multi-dia).
- **Deps:** T6. **Files:** `src-tauri/src/scraper/curso.rs`.

### Task 8 — Parser página da disciplina
- **Acceptance:** ementa/objetivos/conteúdo/bibliografia/turmas multi-curso/equivalências.
- **Verify:** `cargo test`.
- **Deps:** T5. **Files:** `src-tauri/src/scraper/disciplina.rs`.

### Task 9 — Parser professor + unidade + projetos *(novo)*
- **Acceptance:** professor (Lattes, projetos, disciplinas), unidade (cursos, pós, servidores), projetos.
- **Verify:** `cargo test`.
- **Deps:** T5. **Files:** `src-tauri/src/scraper/servidor.rs`, `unidade.rs`, `projeto.rs`.

### Task 10 — Repositório SQLite + cache
- **Acceptance:** schema versionado; salvar/ler todas as entidades; cache timestamp/hash.
- **Verify:** `cargo test` (round-trip).
- **Deps:** T5. **Files:** `src-tauri/src/repository/sqlite.rs`, `src-tauri/migrations/`.

### Task 11 — Comandos Tauri + progresso
- **Acceptance:** `scrape_all`, `scrape_course`, `scrape_discipline`, `scrape_professor`, `get_*`, `data_status`; progresso emitido.
- **Verify:** `cargo test`; `invoke` manual.
- **Deps:** T6–T10. **Files:** `src-tauri/src/commands/`.

### Task 12 — Integração TanStack Query + frescor (F01–F03)
- **Acceptance:** botão "Atualizar dados" com progresso; indicador de frescor; re-varredura.
- **Verify:** `bunx vitest run`; manual.
- **Deps:** T11. **Files:** `src/features/data/`, `src/stores/`.

### Checkpoint: Dados
- [ ] Scraping fiel (matriz + turmas + professor + projeto) com fixtures verdes.

---

## Fase 3 — Calendário Acadêmico (`academic-calendar`)

### Task 13 — Parser calendário CRA (índice dinâmico + ano)
- **Acceptance:** lista de anos (índice) + recessos/dias letivos/fim de semestre de 2026.
- **Verify:** `cargo test`; descobrir DOM real da página WP.
- **Deps:** T10. **Files:** `src-tauri/src/scraper/calendario.rs`, `tests/fixtures/calendario-2026.html`.

### Task 14 — Modelo `AcademicCalendar` + commands + cache
- **Acceptance:** `get_calendario(ano?)`; usado por `export`.
- **Verify:** `cargo test`.
- **Deps:** T13. **Files:** `src-tauri/src/models/`, `src-tauri/src/commands/`.

### Checkpoint: Calendário acadêmico
- [ ] Índice dinâmico + recessos/dias letivos/fim de semestre disponíveis.

---

## Fase 4 — Matriz (`matriz`)

### Task 15 — Tela Matriz com flags (F05)
- **Acceptance:** lista por semestre, badges, créditos/horas.
- **Verify:** `bunx vitest run`; manual.
- **Deps:** T12. **Files:** `src/features/matriz/`.

### Task 16 — Busca + filtros + autocomplete (F10)
- **Verify:** `bunx vitest run`. **Deps:** T15. **Files:** `src/features/matriz/`.

### Task 17 — Progresso + pré-requisitos (F07, F08)
- **Acceptance:** horas cursadas vs. restantes; "o que falta para cursar X".
- **Verify:** `bunx vitest run`. **Deps:** T15. **Files:** `src/lib/progress.ts`.

### Task 18 — Fluxograma + favoritos (F06, F09)
- **Verify:** `bunx vitest run`. **Deps:** T17. **Files:** `src/features/matriz/`.

### Checkpoint: Matriz
- [ ] Matriz navegável com flags, busca, progresso e fluxograma.

---

## Fase 5 — Calendário/Grade (`calendar-grid`)

### Task 19 — Motor de conflitos (TS puro) (F13, F14)
- **Acceptance:** sobreposição horário, pré-req, créditos; testes de tabela.
- **Verify:** `bunx vitest run`. **Deps:** T5. **Files:** `src/lib/conflict-engine.ts`.

### Task 20 — Componente de grade semanal (grid)
- **Verify:** `bunx vitest run`. **Deps:** T19. **Files:** `src/components/calendar/`.

### Task 21 — Drag & drop + escolha de turma multi-curso (F11, F12)
- **Acceptance:** arrastar disciplina → grade; escolher turma (qualquer curso, marcada se externo).
- **Verify:** `bunx vitest run`; manual; acessibilidade dnd-kit.
- **Deps:** T20. **Files:** `src/features/calendar/`.

### Task 22 — Conflitos em tempo real (F13, F14)
- **Acceptance:** highlight + lista de conflitos ao arrastar.
- **Verify:** `bunx vitest run`. **Deps:** T21. **Files:** `src/features/calendar/`.

### Task 23 — Cenários + carga horária (F15, F17)
- **Verify:** `bunx vitest run`. **Deps:** T21. **Files:** `src/features/calendar/`, `src/stores/`.

### Task 24 — Bloqueio de horários (F16)
- **Verify:** `bunx vitest run`. **Deps:** T22. **Files:** `src/features/calendar/`.

### Checkpoint: Grade
- [ ] Drag + conflitos (horário/pré-req/créditos) + multi-curso.

---

## Fase 6 — Páginas de Disciplina & Ecossistema (`discipline-pages` + `ecosystem`)

### Task 25 — Página rica de disciplina (F19)
- **Acceptance:** ementa/objetivos/conteúdo/bibliografia.
- **Verify:** `bunx vitest run`; manual (Read).
- **Deps:** T12. **Files:** `src/features/discipline/`.

### Task 26 — Turmas com lotação + equivalências + link portal (F20–F22)
- **Verify:** `bunx vitest run`. **Deps:** T25. **Files:** `src/features/discipline/`.

### Task 27 — Página do professor (F33)
- **Acceptance:** disciplinas ministradas, projetos, formação, link Lattes.
- **Verify:** `bunx vitest run`. **Deps:** T12. **Files:** `src/features/ecosystem/professor.tsx`.

### Task 28 — Explorar matrizes de outros cursos + optativas dedicadas (F35, F40)
- **Acceptance:** navegar matriz de outros cursos; adicionar turmas à grade; visualização dedicada de optativas externas.
- **Verify:** `bunx vitest run`. **Deps:** T15, T21. **Files:** `src/features/ecosystem/`.

### Task 29 — Projetos + histórico de oferta + unidade/colegiado + pós (F34, F36–F38)
- **Acceptance:** catálogo de projetos; histórico de oferta; info unidade/colegiado; PPGC.
- **Verify:** `bunx vitest run`. **Deps:** T12. **Files:** `src/features/ecosystem/`.

### Checkpoint: Disciplina + Ecossistema
- [ ] Páginas de disciplina, professor, outros cursos e projetos.

---

## Fase 7 — Perfil (`profile`)

### Task 30 — Tela Perfil (F23)
- **Acceptance:** semestre atual, meta, preferências persistidos.
- **Verify:** `bunx vitest run`; reabrir mantém.
- **Deps:** T12. **Files:** `src/features/profile/`.

### Checkpoint: Perfil
- [ ] Perfil persistido.

---

## Fase 8 — Notas (`grades`)

### Task 31 — Painel de notas + regra 7.0/3.0/exame (F24, F25)
- **Acceptance:** exame = `(média + exame)/2 ≥ 5`.
- **Verify:** `bunx vitest run` (tabela de regras). **Deps:** T30. **Files:** `src/features/grades/`, `src/lib/grade-rules.ts`.

### Task 32 — Simulador de exame + histórico/CRA (F26, F27)
- **Verify:** `bunx vitest run`. **Deps:** T31. **Files:** `src/features/grades/`.

### Checkpoint: Notas
- [ ] Regra de aprovação/exame correta.

---

## Fase 9 — Export OAuth (`export`)

### Task 33 — Setup OAuth Google (client + plugin + keyring)
- **Acceptance:** `tauri-plugin-oauth` + credenciais desktop (loopback); refresh token no keyring.
- **Verify:** fluxo de autorização manual; token persistido no keyring.
- **Deps:** T23, T14. **Files:** `src-tauri/src/commands/oauth.rs`, `src-tauri/plugins/`.

### Task 34 — Criar eventos recorrentes via Google Calendar API (F18)
- **Acceptance:** eventos nos horários das aulas, recorrentes até o fim do semestre (usando calendário acadêmico).
- **Verify:** `bunx vitest run` (mock); teste real com conta Google.
- **Deps:** T33. **Files:** `src/lib/google-calendar.ts`.

### Task 35 — Incluir recessos/dias letivos + fallback ICS/PDF (F18)
- **Acceptance:** recessos/dias letivos refletidos; export ICS/PDF/imagem como fallback.
- **Verify:** `bunx vitest run`; inspeção.
- **Deps:** T34. **Files:** `src/lib/ics.ts`, `src/lib/export.ts`.

### Checkpoint: Export
- [ ] OAuth cria eventos recorrentes com recessos; fallback ICS/PDF.

---

## Fase 10 — Cockpit (`cockpit`)

### Task 36 — Cockpit: métricas de dados (F41)
- **Acceptance:** progresso, conflitos, carga, pendências.
- **Verify:** `bunx vitest run`. **Deps:** T17, T23, T32. **Files:** `src/features/cockpit/`.

### Task 37 — Autopercepção (F41)
- **Acceptance:** confiança/dificuldade/horas/estresse por disciplina persistidos.
- **Verify:** `bunx vitest run`. **Deps:** T36. **Files:** `src/features/cockpit/`, `src/lib/self-perception.ts`.

### Task 38 — Insights determinísticos (F42)
- **Acceptance:** regras geram alertas sem IA.
- **Verify:** `bunx vitest run`. **Deps:** T37. **Files:** `src/lib/insights.ts`.

### Task 39 — IA multi-provider (opencode go + Gemini) + keyring + cascata (F43)
- **Acceptance:** escolha de provider (**opencode go** | **Gemini API**), cada um com **seletor em cascata** de modelos; padrão `opencode-go/deepseek-v4-pro`; chaves no **keyring**; toggle liga/desliga; fallback determinístico.
- **Verify:** `bunx vitest run` (mock); manual com provider de teste.
- **Deps:** T38. **Files:** `src/lib/ai-client.ts`, `src/features/cockpit/`.

### Checkpoint: Cockpit
- [ ] Métricas + autopercepção + IA opcional com fallback; segredo no keyring.

---

## Fase 11 — Polish + Lançamento

### Task 40 — Atividades complementares 320h (F28)
- **Verify:** `bunx vitest run`. **Deps:** T30. **Files:** `src/features/profile/`.

### Task 41 — Tema/accent + acessibilidade + atalhos (F29, F31)
- **Verify:** manual; acessibilidade. **Deps:** T3. **Files:** `src/styles/`, `src/hooks/`.

### Task 42 — Backup/restore + modo offline (F30, F32)
- **Verify:** `bunx vitest run`; manual offline. **Deps:** T10, T30. **Files:** `src/lib/backup.ts`.

### Task 43 — Stress-test + inspeção + revisão 2 eixos
- **Acceptance:** `break-ui`; inspeção 1440/768/390; Spec Match + Standards.
- **Verify:** checklist; testes verdes. **Deps:** todas. **Files:** revisão.

### Task 45 — Barra superior (fechar/fullscreen) + isótipo e fonte display
- **Acceptance:** top bar com isótipo e-UFPEL, botões de fechar e fullscreen (Tauri `getCurrentWindow`), fonte display Chakra Petch.
- **Verify:** `bun run build`; manual no desktop.
- **Deps:** T3. **Files:** `src/components/TopBar.tsx`, `src/components/Logo.tsx`, `src/index.css`.

### Task 46 — Animações de scroll + transições de página
- **Acceptance:** componente `Reveal` (`whileInView`) aplicado e transição entre abas com `AnimatePresence`.
- **Verify:** `bun run build`; manual.
- **Deps:** T3. **Files:** `src/components/ui.tsx`, `src/App.tsx`.

### Task 44 — Empacotamento e release
- **Acceptance:** `bun run tauri build` gera binário.
- **Verify:** build + instalação manual. **Deps:** T43. **Files:** `src-tauri/tauri.conf.json`, assets.

### Checkpoint: Conclusão
- [ ] Critérios de sucesso de `plan.md` §9 atendidos.

---

## Checkpoints consolidados
1. **Fundação** (T1–T4) · 2. **Dados** (T5–T12) · 3. **Calendário acadêmico** (T13–T14) · 4. **Matriz** (T15–T18) · 5. **Grade** (T19–T24) · 6. **Disciplina/Ecossistema** (T25–T29) · 7. **Perfil** (T30) · 8. **Notas** (T31–T32) · 9. **Export** (T33–T35) · 10. **Cockpit** (T36–T39) · 11. **Polish/Lançamento** (T40–T44).

## Riscos e mitigação
| Risco | Impacto | Mitigação |
|---|---|---|
| Mudança de layout do portal | parser quebra | fixtures congelados + testes |
| DOM do CRA desconhecido | bloqueia T13 | descobrir no início; fallback manual |
| OAuth Google (consent/verificação) | bloqueia T33 | credenciais desktop + loopback; fallback ICS |
| Segredo (chave IA / refresh token) | vazamento | keyring do SO |
| Varredura pesada | UI lenta | cache, background, concorrência |
| Turmas multi-curso | grade confusa | marcar turma externa; visualização dedicada |

## Open Questions (espelha `plan.md` §10)
1. Credenciais OAuth Google (client id desktop) — criar no kickoff.
2. DOM exato do calendário CRA — descobrir na T13.
3. base_url/model padrão do opencode go — confirmar no kickoff.
