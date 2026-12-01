# Painel UFPel — Central de Controle do Estudante de Ciência da Computação

> **Artefato:** Plano + Especificação (SPEC v2 — decisões fechadas)
> **Base:** `spec-driven-development` + `planning-and-task-breakdown` (skills do Sandbox)
> **Status:** Documentação concluída; aguardando kickoff de implementação.
> **Fonte:** https://institucional.ufpel.edu.br/cursos/cod/3900

---

## 0. Decisões finais (travadas)

| # | Tema | Decisão |
|---|---|---|
| 1 | Animações | **Framer Motion** |
| 2 | Export calendário | **OAuth Google Calendar API** (eventos recorrentes direto) |
| 3 | IA do Cockpit | provider **opencode go** (OpenAI-compatible); **padrão `opencode-go/deepseek-v4-pro`** (DeepSeek V4 Pro); **seletor em cascata** dos modelos; chave no **keyring do SO** |
| 4 | Calendário acadêmico | índice dinâmico de anos planejado; **MVP fixa 2026** |
| 5 | Multi-curso | **qualquer turma** de outros cursos; **optativas de outros cursos** ganham visualização dedicada no produto final |
| — | Stack | React + TS + Vite + Tailwind + shadcn/ui; **bun**; Tauri 2 |
| — | Correção | alunos de CC cursam disciplinas de outros cursos → turmas preservam vínculo multi-curso |

---

## 1. Objetivo

Aplicativo desktop (Tauri + Vite) que funciona como **central de controle do estudante** de CC da UFPel: varre o portal sob demanda, mostra matriz com flags, simula a grade semanal com conflitos em tempo real, tem páginas ricas de disciplina, persiste perfil/notas/grades, exporta a grade para o Google Calendar (recorrente, com recessos) e tem um **Cockpit** de métricas + autopercepção com IA opcional.

**Usuário:** estudante de CC da UFPel. **Sucesso:** montar a grade do semestre sem conflitos, acompanhar progresso e notas, exportar para o Google Calendar, tudo offline-após-sync e com visual moderno.

---

## 2. Capability Map (Phase 0)

| Módulo (id) | Responsabilidade | Depende de |
|---|---|---|
| `foundation` | Scaffold Tauri+Vite, tokens, layout + sidebar retrátil, roteamento, tooling/CI | — |
| `data-scraper` | Scraping curso/disciplina/professor/projeto/unidade, SQLite, cache, comandos Tauri | `foundation` |
| `academic-calendar` | Scraping/parse calendário CRA (índice dinâmico; recessos/dias letivos/fim de semestre) | `data-scraper` |
| `matriz` | Matriz (flags, pré-req, busca, progresso, fluxograma) | `data-scraper` |
| `calendar-grid` | Grade semanal, drag & drop, turmas (multi-curso), conflitos | `data-scraper` |
| `discipline-pages` | Página de disciplina + professor + equivalências | `data-scraper` |
| `profile` | Perfil (semestre atual, meta, preferências) | `data-scraper` |
| `grades` | Notas + regras aprovação/exame | `profile`, `data-scraper` |
| `export` | OAuth Google Calendar + ICS/PDF/imagem | `calendar-grid`, `academic-calendar` |
| `ecosystem` | Professor, projetos, matrizes de outros cursos, histórico de oferta | `data-scraper` |
| `cockpit` | Métricas + autopercepção + IA (keyring) | `matriz`, `grades`, `calendar-grid`, `profile` |

**Ordem de build:** `foundation` → `data-scraper` → {`academic-calendar`, `matriz`, `calendar-grid`, `discipline-pages`, `profile`, `ecosystem`} → `grades` → `export` → `cockpit`.

---

## 3. Especificação (Spec)

### 3.1 Tech Stack
Tauri 2 (Rust) · Vite + React + TS · Tailwind + shadcn/ui · **Framer Motion** · @dnd-kit/core · Zustand · TanStack Query · SQLite + tauri-plugin-store · `reqwest`+`scraper` (Rust) · `keyring` (segredos) · `tauri-plugin-oauth` (Google) · bun.

### 3.2 Comandos
```bash
bun install            # deps
bun run tauri dev      # app desktop
bun run build          # build frontend
bun run tauri build    # empacotar
bunx vitest run        # testes TS (conflitos, notas, componentes)
cargo test             # testes Rust (parsers com fixtures)
bun run lint && bun run typecheck
graft map | graft ask "<q>" --source | graft callers <sym> --depth 2   # contexto
graphify extract . --out . | graphify query "<q>"                       # grafo
```

### 3.3 Estrutura
```
src/                     → React (components/, features/, lib/, stores/, hooks/)
src-tauri/               → Rust (scraper/, repository/, models/, commands/)
tests/                   → fixtures HTML congelados + testes TS
src-tauri/tests/         → testes Rust
graft/                   → grafo do graft (git-ignored)
graphify-out/            → grafo do graphify (git-ignored)
plan.md · todo.md · AGENTS.md
```

### 3.4 Code Style
TS estrito; componentes funcionais; `camelCase` vars, `PascalCase` componentes; motor de conflitos como função pura (sem efeitos colaterais).

### 3.5 Testing
TDD (Red→Green→Refactor); fixtures HTML reais (detectam mudança no portal); testes de tabela (conflitos, regra de nota); Vitest + Testing Library; `cargo test` para parsers.

### 3.6 Boundaries
- **Always:** testes antes de commit; `safe-refactor`; validar entrada; manter fixtures.
- **Ask first:** mudança de schema SQLite; nova dependência; mudar contrato Tauri; escopo de feature.
- **Never:** commitar segredo (chave IA / refresh token Google); scraping sem rate-limit; remover teste que falha sem aprovação.

---

## 4. Fonte de dados (evidência) e estratégia

### 4.1 Página do curso — `/cursos/cod/3900`
Ficha (nome/nível/turno/código/unidade/coordenador) · **Matriz Curricular** (`#curriculo`: semestres, caráter, créditos, horas, pré-req) · **Turmas Ofertadas** (`#turmas`: turmas com horários `grade-horarios`, vagas, matriculados, professor) · Professores · Alunos/Egressos.

### 4.2 Página da disciplina — `/disciplinas/cod/{codigo}`
Ementa · Objetivos · Conteúdo Programático · Bibliografia (Básica/Complementar) · Turmas (multi-curso) · **Disciplinas Equivalentes**.

### 4.3 Página do professor — `/servidores/id/{id}` ou `/servidores/siape/{siape}` *(nova)*
Lattes (resumo, formação, áreas) · **Projetos** (Ensino/Extensão/Pesquisa com título, início/fim, CH) · **Disciplinas ministradas** (turma, horários, curso, por semestre) · link Lattes.

### 4.4 Página da unidade — `/unidades/id/443` (CDTec) *(nova)*
Estrutura (organograma: Colegiado CC `/unidades/id/391`, PPGC…) · Cursos de Graduação (CC, Eng. Comp, Eng. Materiais, Eng. Hídrica, Biotecnologia) · Pós-Graduação (PPGC…) · Servidores · Telefones.

### 4.5 Projetos — `/projetos/id/uXXXX` *(nova)*
Projetos de pesquisa/extensão/ensino (título, período, CH, coordenação) — útil para IC e atividades complementares.

### 4.6 Calendário Acadêmico — CRA (WordPress)
Índice `https://wp.ufpel.edu.br/cra/calendarios-academicos/` → anos; subpágina `.../calendario-academico-2026/` → recessos, dias letivos, fim de semestre.

### 4.7 Horários (formato real)
`<span class="grade-horarios-dia">SEG</span>08:00 - 08:50` → parser agrupa blocos consecutivos em `{dia, inicio, fim}`.

### 4.8 Estratégia
Backend Rust (`reqwest`+`scraper`), cache timestamp/hash, rate-limit, user-agent identificável, varredura em background com progresso. Turmas **não filtram** por curso (multi-curso é feature, não bug).

---

## 5. Modelo de dados

```
Course, Discipline (carater, semestre, prerequisitos, ementa/objetivos/conteudo/bibliografia)
Turma        { id, disciplina_codigo, identificador, periodo, vagas, matriculados,
               cursos:[codigo], professores:[{nome,papel}], horarios:[{dia,inicio,fim}] }
Professor    { id, nome, formacao, areas, lattes_url, projetos:[], disciplinas:[] }   // novo
Project      { id, titulo, tipo(ensino/extensao/pesquisa), inicio, fim, ch, coordenador } // novo
AcademicCalendar { ano, fim_semestres, recessos:[], dias_letivos:[] }
UserProfile, Nota, Grade, SelfPerception, AIConfig(enabled, provider, base_url, model)  // providers: opencode-go (default deepseek-v4-pro) | gemini; chave NO keyring; seletor em cascata
OAuthToken   { provider:"google", refresh_token }                                      // NO keyring
```

---

## 6. Arquitetura (decisões, trade-offs, alternativas)

| Decisão | Justificativa | Alternativas rejeitadas |
|---|---|---|
| Scraper backend Rust | sem CORS, centraliza dados | frontend `fetch` (CORS); Node server |
| Conflitos frontend TS | recalcula a cada drag sem round-trip | backend (round-trip) |
| SQLite | dados relacionais, migrações | JSON único |
| **OAuth Google Calendar** | eventos recorrentes direto; integração nativa | `.ics` manual (fica como fallback P2) |
| **Keyring p/ segredos** (chave IA + refresh token) | padrão de mercado; nunca em disco plaintext | SQLite/plaintext (rejeitado) |
| IA opencode go (OpenAI-compatible) | flexível, ativável/desativável, fallback determinístico | SDK de vendor único |
| shadcn/ui + Tailwind | consistência, acessibilidade, tema | CSS-in-JS |

---

## 7. Animações — Framer Motion (decidido)

Escolhido por: `AnimatePresence` (animações de saída: retração da sidebar, troca de abas, badge de conflito), física de mola, `layout` (reflow suave da grade), gestos de drag, `motion/reduce` (acessibilidade). Referência: https://motion.dev/docs/react. Alternativas registradas (rejeitadas): CSS+WAAPI (sem saída nativa), Motion One (ecossistema menor).

---

## 8. Catálogo de Features (julgadas e aprovadas + novas)

### A. Importação de dados
- **F01** Varredura sob demanda com progresso (P0)
- **F02** Cache incremental + indicador de frescor (P0)
- **F03** Re-varredura + agendamento (P1)
- **F04** Detector de mudança no portal (P2)

### B. Matriz
- **F05** Matriz por semestre + flags, com painel de turmas por disciplina (P0)
- **F06** Fluxograma de pré-requisitos (P1)
- **F07** Progresso de formatura (2380/283/320/217h) (P0)
- **F08** Verificador de pré-requisitos (P1)
- **F09** Favoritos/watchlist (P2)
- **F10** Busca + filtros + autocomplete (P1)

### C. Calendário/Grade
- **F11** Grade semanal drag & drop (P0)
- **F12** Escolha de turma (T1/M1/P1), adicionar por turma (P0)
- **F13** Conflitos de horário em tempo real (P0)
- **F14** Conflito de pré-req e créditos (P1)
- **F15** Múltiplos cenários (P1)
- **F16** Bloqueio de horários (P2)
- **F17** Carga horária semanal (P1)
- **F18** **Export OAuth Google Calendar** (recorrente até fim do semestre, com recessos/dias letivos) (P0); fallback ICS/PDF/imagem (P1)

### D. Disciplina
- **F19** Página rica da disciplina (aberta pela matriz; sem aba dedicada) (P0)
- **F20** Turmas com lotação (P0)
- **F21** Equivalências (P2)
- **F22** Link "ver no portal" (P1)

### E. Perfil & Notas
- **F23** Perfil (semestre atual, meta) (P0)
- **F24** Painel de notas (P0)
- **F25** Regra 7.0/3.0 + exame `(média+exame)/2 ≥ 5` (P0)
- **F26** Simulador de exame (P1)
- **F27** Histórico + CRA (P2)

### F. Experiência & Extras
- **F28** Atividades complementares 320h (P1)
- **F29** Tema claro/escuro + accent (P0)
- **F30** Backup/restore (P1)
- **F31** Atalhos de teclado (P2)
- **F32** Modo offline (P2)

### G. Ecossistema do Portal (novas possibilidades do estudo) *(novo)*
- **F33** **Página do professor** — disciplinas ministradas, projetos, formação/Lattes (P1)
- **F34** **Catálogo de projetos** pesquisa/extensão/ensino (IC + atividades complementares) (P2)
- **F35** **Explorar matrizes de outros cursos** (Eng. Comp, Eng. Materiais, Eng. Hídrica, Biotecnologia) e adicionar disciplinas/turmas à grade (P1)
- **F36** **Histórico de oferta** da disciplina (semestres passados: turma/professor/horário) (P2)
- **F37** **Info da unidade CDTec + Colegiado CC** (contatos, telefones, horário) (P2)
- **F38** **Pós-Graduação PPGC** (visibilidade dos programas) (P2)
- **F39** **Aproveitamento de estudos** (equivalências → sugestão ao concluir disciplina em outro curso) (P2)
- **F40** **Visualização dedicada de optativas de outros cursos** (decisão #5) (P1)

### H. Cockpit (última parte do projeto)
- **F41** Cockpit de métricas (dados + autopercepção) (P1)
- **F42** Insights determinísticos (fallback) (P1)
- **F43** Insights com IA **multi-provider** (**opencode go** + **Gemini**), default **`opencode-go/deepseek-v4-pro`**, **seletor em cascata** por provider (ativável/desativável, chave no keyring) (P2)
- **F44** Animações de scroll (reveal `whileInView` + transições de página) (P1)
- **F45** Barra superior com fechar e fullscreen (controles da janela Tauri) (P1)

---

## 9. Success Criteria

- [ ] Varredura reproduz matriz/turmas/calendário/professor/projeto fiéis ao portal (fixtures passam).
- [ ] Conflitos de horário/pré-req/créditos corretos (testes de tabela).
- [ ] Regra de exame `(média+exame)/2 ≥ 5` correta.
- [ ] **OAuth Google Calendar** cria eventos recorrentes até o fim do semestre, incluindo recessos/dias letivos.
- [ ] Segredos (chave IA + refresh token) armazenados no **keyring do SO**.
- [ ] Persistência sobrevive a fechar/reabrir; modo offline usa cache.
- [ ] Suíte (Vitest + cargo test) saída 0; lint/type sem alertas.
- [ ] UI aprovada em 1440/768/390 + stress-test `break-ui`.
- [ ] Revisão em dois eixos (Spec Match + Standards) concluída.

---

## 10. Open Questions (residuais)

1. OAuth Google: criar credenciais via Google Cloud Console (client id OAuth desktop, loopback). Confirmar o projeto/escopo `calendar.events` no kickoff.
2. Calendário CRA: o DOM exato da página WordPress será descoberto na T12; confirmar se é tabela/lista.
3. ~~Cockpit: base_url/modelo padrão~~ **Resolvido:** default `opencode-go/deepseek-v4-pro`; seletor em cascata com os modelos do provider (24 listados).

---

## 11. Telemetria (Sandbox)

`🕸️ graft+graphify agora instalados (aplicados a partir da implementação) | 🪨 compressão | 🤝 delegação` — a linha consolidada será registrada por tarefa concluída. Nesta fase de planejamento, a economia veio de investigação direcionada (4 fetches) em vez de varredura cega.

---

## 12. Refinamentos de UI (v2 — aprovando)

Ajustes de usabilidade pedidos após o MVP:

- **R1 · Sidebar**: branding (isótipo + nome **e-UFPEL**) apenas na **barra superior**; corrigir a sobreposição de conteúdo no estado colapsado (`overflow-hidden`, labels truncadas); aba **"Matriz Curricular"** com nome completo.
- **R2 · Matriz com painel "engavetado" de turmas**: cada disciplina abre um slide-down (`AnimatePresence` + height) listando as **turmas** (horário/professor/vagas), com **adicionar por turma** (não por disciplina). A aba separada de "Disciplinas" é removida; a página da disciplina abre a partir da matriz.
- **R3 · Dados**: 2+ turmas por disciplina (amostra) para simular escolha real.
- **R4 · Dashboard**: remover pills de "Stack"/tecnologias (conteúdo de desenvolvimento).
- **R5 · Perfil**: dashboard com números grandes + sliders (já aplicado).

---

## 13. Roadmap v2 consolidado (pós-testes — aguardando aprovação)

> Resultado de reexecutar as skills (`spec-driven-development`, `planning-and-task-breakdown`,
> `test-driven-development`, `api-and-interface-design`, `safe-refactor`, `break-ui`,
> `design-taste-frontend`) sobre o retorno dos testes T1–T31.

### 13.1 Capability Map (módulos estáveis)

| Módulo (id) | Responsabilidade | Depende de |
|---|---|---|
| `ai-config` | Config de IA (provider/modelo/base_url/chave no keyring), máscara, erros humanizados | `foundation` |
| `settings-hub` | Aba **Configurações** (Perfil + IA + aparência: paleta/off-white/contraste) | `ai-config` |
| `scraper-discipline` | Ementa/objetivos/conteúdo/bibliografia + **turmas/professores reais** | `data-scraper`, `ai-config` |
| `scraper-calendar` | Fim ("Último dia letivo"), recessos, feriados, exames, facultativos | `academic-calendar`, `ai-config` |
| `grade-official` | "Simulador de rematrícula" + salvar grade oficial por semestre + **Histórico** | `calendar-grid`, `persistence` |
| `grades-ux` | Notas só **matriculadas** + presets + "Calcular" + relatório + **auto-avanço** | `grade-official`, `grades` |
| `export-ics` | Diálogo de destino + datas corretas + recessos/feriados/exames | `scraper-calendar`, `calendar-grid` |
| `onboarding` | Tela de boas-vindas (nome + curso + semestre) | `settings-hub`, `grade-official` |
| `ui-polish` | Drag fix, pré-req visível, sidebar centralizada, flexbox, origem visível | `calendar-grid`, `foundation` |
| `tests-e2e` | Unit (carga/creditos) + E2E Playwright + tauri-driver | todos |

**Ordem de build (sem ciclos):**
`ai-config` → {`scraper-discipline`, `scraper-calendar`, `settings-hub`} → `grade-official` →
`grades-ux` → `export-ics` · `onboarding` · `ui-polish` (paralelos) → `tests-e2e`.

### 13.2 Contratos (api-and-interface-design)

- `GradeOficial { semestre: number, itens: TurmaSelecionada[], salvaEm: string, origem: "simulador" }`
- `HistoricoSemestre { semestre: number, grade: GradeOficial, notas: Nota[], concluido: boolean, periodoLetivo: string }`
- `Settings { nome?, curso?, semestreAtual, metaFormatura, provider, model, baseUrl }` — chave **sempre no keyring**.
- Comandos Tauri (novos/aprimorados): `save_grade_oficial`, `get_grade_oficial`, `list_historico`,
  `save_user_state`, `load_user_state`, `ai_set_config`, `ai_status`, `get_disciplina`,
  `scrape_calendario`, `get_calendar_years`.
- Erros consistentes: `{ code, message }` humanizados; validação nas bordas (input do usuário e respostas de terceiros).

### 13.3 Testes (TDD)

- **Prove-It**: cada bug (T1, T10, T15, T18) ganha **teste de reprodução que falha** antes do fix.
- **Unit (~80%)**: parsers (fixtures), grade-rules, auto-avanço, carga/creditos (T16), ICS.
- **Integration (~15%)**: comandos Rust (SQLite + HTTP mock).
- **E2E (~5%)**: Playwright (web) + tauri-driver (desktop) nos fluxos críticos.

### 13.4 Boundaries

- **Always**: TDD; fixtures congelados; `bun test` + `cargo test` antes de commit; `safe-refactor` (preservar comportamento).
- **Ask first**: novo schema SQLite; nova dependência; envio de conteúdo ao provider (fallback IA).
- **Never**: segredos no repo; scraping sem rate-limit; quebrar contratos existentes.

### 13.5 Decisões confirmadas (questionário)

1. **Configurações** = Perfil + IA + aparência (Cockpit só métricas + botão gerar).
2. **Notas** = só disciplinas da grade oficial.
3. **Semestre** = arquivar e avançar automaticamente.
4. **Grades** = simulador → grade oficial por semestre → Histórico (última versão vigente).
5. **Onboarding** = tela de boas-vindas agora.
6. **Drag** = pela turma, com drop zone clara.
7. **Paleta** = aproximação UFPel.
8. **Scraping** = determinístico + fallback por IA.
9. **Endpoints IA** = opencode go `https://opencode.ai/zen/go/v1/chat/completions`; Gemini `/v1beta/interactions` (verificar).
10. **E2E** = Playwright (web) + tauri-driver (desktop).

---

## 14. Roadmap v3 — Mapeamento 1:1 do portal (em andamento)

> **Sequência (decidida com o dono):** (1) plano do mapeamento Playwright → (2) mapeamento
> concluído e documentado → (3) planejamento final → (4) checklist de execução **só após
> confirmação**.

- **Plano extenso do mapeamento:** [`docs/mapeamento-portal.md`](file:///home/eduardorwll/Projects/Sandbox/src/painel-ufpel/docs/mapeamento-portal.md).
- **Backlog de requisitos** (Adicionais OBRIGATÓRIOS `RQ-01`…`RQ-17`) está catalogado em
  `docs/mapeamento-portal.md` §8 e será desdobrado em tarefas no planejamento final.

**Estado:** fase 1 (plano) e **fase 2 (mapeamento) concluídas**; fase 3 (planejamento final) escrita
em [`docs/planejamento-final.md`](file:///home/eduardorwll/Projects/Sandbox/src/painel-ufpel/docs/planejamento-final.md),
aguardando averiguação do dono antes da checklist de execução.
