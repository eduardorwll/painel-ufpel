# Todo — e-UFPEL (checklist atual)

> Base: `plan.md` (SPEC v2 + §12). Marque `[x]` ao concluir.
> Legenda: **R\*** = refinamentos de UI v2 · **F\*** = features do plano.

## ✅ Concluído (MVP + v2)

- [x] **Fundação** — Tauri 2 + Vite + React + TS + bun; sidebar retrátil; tema claro/escuro
- [x] **Dados** — scraper Rust (matriz + turmas + parser de horários) + SQLite + comandos Tauri
- [x] **F05** — Matriz por semestre com flags e pré-requisitos
- [x] **F12** — Escolha de turma e adicionar **por turma**
- [x] **F13/F14** — Conflitos de horário/pré-requisito/créditos em tempo real
- [x] **F19** — Página da disciplina (ementa/objetivos/bibliografia/turmas)
- [x] **F24/F25** — Notas + regra 7/3/exame `(média+exame)/2 ≥ 5`
- [x] **F18 (parcial)** — Export `.ics` recorrente (RRULE + EXDATE nos recessos)
- [x] **F41/F42** — Cockpit (métricas + insights determinísticos + seletor de IA)
- [x] **F44/F45** — Animações de scroll/transição + barra superior (fechar/fullscreen)
- [x] **Branding** — isótipo próprio, fonte display (Chakra Petch), nome **e-UFPEL**
- [x] **Testes** — `bun test` (conflitos/notas/ICS) + `cargo test` (parser)

### Refinamentos de UI v2 (aplicados)

- [x] **R1** Branding só na barra superior; sidebar sem sobreposição no colapso; label **"Matriz Curricular"**; aba "Disciplinas" removida
- [x] **R2** Matriz com painel **engavetado** de turmas (slide-down) + adicionar por turma
- [x] **R3** 2+ turmas por disciplina na amostra
- [x] **R4** Remoção das pills de stack/tecnologias do Dashboard
- [x] **R5** Perfil em dashboard com números grandes + sliders

---

## 🚧 Próximas fases (para sua aprovação)

### Fase 9 — OAuth Google Calendar (código pronto; validar no desktop)
- [x] OAuth 2.0 desktop — **loopback + PKCE** implementados em `google.rs`
- [x] Credenciais e **refresh token no keyring do SO** (`keyring` crate)
- [x] Criar eventos **recorrentes** via Calendar API (RRULE)
- [x] Cartão **Google Calendar** na Grade (config + conectar + enviar) + fallback `.ics`
- [ ] Validar fluxo interativo (consentimento no navegador + keyring) no desktop
- **Verify:** `cargo test` (PKCE/URL/parse) ✓ · teste manual do consentimento

### Fase 3 — Calendário acadêmico (CRA) — concluído (MVP 2026)
- [x] Parser do widget CRA (`cobalto-calendario`) para o ano
- [x] Recessos + início/fim do semestre (alvo 2026/2) alimentando o export (`.ics` EXDATE + Google)
- [x] Cache no SQLite + comandos `get_calendario` / `scrape_calendario`
- [ ] Índice dinâmico de anos (seletor de ano) — reservado
- **Verify:** `cargo test` (fixture do calendário) ✓

### Fase 6 — Ecossistema do portal — concluído (amostra)
- [x] **F33** Página do professor (Lattes/áreas/projetos/disciplinas)
- [x] **F34** Catálogo de projetos (pesquisa/extensão/ensino)
- [x] **F35/F40** Visualização de matrizes de outros cursos
- [x] **F36** Oferta por período (disciplinas ministradas) no perfil do professor
- [ ] Scraper real de professor/projetos/outros cursos (hoje amostra; backend a expandir)
- **Verify:** `bun run build` ✓

### Fase 10 — IA live — concluído (código)
- [x] Comando `ai_insights` (opencode go OpenAI-compatible + Gemini) com chave no keyring
- [x] Cockpit: provider/modelo/base URL/chave + "Gerar insights com IA"
- [x] Fallback determinístico quando desligado/erro
- [ ] Validar com chave real de provider (manual)
- **Verify:** `cargo test` (extração de resposta) ✓

### Fase 11 — Polish e lançamento — em andamento
- [x] Fonte Chakra Petch empacotada localmente (offline, `public/fonts` + OFL)
- [x] Acessibilidade: foco visível, `prefers-reduced-motion`, labels/aria
- [x] Build de release (`tauri build --no-bundle`) — validar binário
- [ ] Bundling nativo (deb/AppImage) — requer `dpkg-deb`/`linuxdeploy`/`appimagetool`
- **Verify:** binário em `src-tauri/target/release/`

---

## 📌 Backlog / ideias
- [ ] F16 bloqueio de horários · F15 múltiplos cenários · F17 gráfico de carga
- [ ] F27 histórico + CRA · F30 backup/restore · F31 atalhos · F32 modo offline
- [ ] Comparar grades lado a lado · notificações de abertura de turma

## 🔧 Pós-MVP (P1–P7)

- [x] **P4** Persistência em SQLite (espelho) + backup/restore JSON no Perfil
- [x] **P5** Sidebar colapsa em telas < 900px; foco visível + `prefers-reduced-motion`
- [x] **P6** CI de testes (`.github/workflows/ci.yml`: build + `bun test` + `cargo test`)
- [x] **P7** `CHANGELOG.md` + `CONTRIBUTING.md` (ícones/auto-update/assinatura pendentes)
- [ ] **P1** OAuth: validar no desktop + **rotacionar secret** + publicar app (interativo)
- [ ] **P2** IA: validar com **chave/base URL reais** (interativo)
- [~] **P3** Scrapers reais: [x] professor + [x] índice de anos · [ ] projetos/catálogo e outros cursos reais (amostra)
