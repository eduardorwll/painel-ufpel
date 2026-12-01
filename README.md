# e-UFPEL

> **Central de controle do estudante de Ciência da Computação da UFPel** — matriz curricular, simulador de grade semanal com detecção de conflitos, notas, exportação para o Google Calendar e um Cockpit com insights (IA opcional).

[![Tauri](https://img.shields.io/badge/Tauri-2.13-24C8DB?logo=tauri&logoColor=white)](https://tauri.app)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Rust](https://img.shields.io/badge/Rust-1.100-000000?logo=rust&logoColor=white)](https://www.rust-lang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CI](https://github.com/eduardorwll/painel-ufpel/actions/workflows/ci.yml/badge.svg)](https://github.com/eduardorwll/painel-ufpel/actions/workflows/ci.yml)
[![Status](https://img.shields.io/badge/status-em%20desenvolvimento-orange.svg)](#roadmap)

---

## ⬇️ Download

| Plataforma | Instalador |
|---|---|
| 🐧 **Linux** (.deb / .AppImage) | [**Baixar**](https://github.com/eduardorwll/painel-ufpel/releases/latest) |
| 🪟 **Windows** (.msi / .exe) | [**Baixar**](https://github.com/eduardorwll/painel-ufpel/releases/latest) |

> Os instaladores são gerados pelo **GitHub Actions** (Linux + Windows) a cada tag `v*`. Veja [todas as versões](https://github.com/eduardorwll/painel-ufpel/releases).

---

## ✨ Visão geral

O **Painel UFPel** é um aplicativo **desktop** (Tauri + Vite) que funciona como uma central de controle para o estudante de Ciência da Computação da UFPel. Ele importa, sob demanda, os dados **públicos** do Portal Institucional da UFPel e do calendário acadêmico da CRA, e oferece uma experiência moderna para planejar o semestre.

- 🗓️ **Simule a grade semanal** arrastando disciplinas e escolhendo turmas (horário + professor).
- ⚠️ **Detecte conflitos** de horário, pré-requisito e créditos em tempo real.
- 🧭 **Navegue pela matriz curricular** por semestre, com flags de obrigatória/optativa/complementar.
- 📚 **Abra páginas ricas de disciplina** (ementa, objetivos, conteúdo, bibliografia, turmas, equivalências).
- 📊 **Acompanhe notas e progresso** (regra de aprovação 7,0 / 3,0 / exame).
- 📤 **Exporte para o Google Calendar** com eventos recorrentes até o fim do semestre (incluindo recessos e dias letivos).
- 🧠 **Cockpit** com métricas de dados + autopercepção e insights por IA **opcional** (opencode go ou Gemini).

> ⚠️ **Projeto não oficial.** Não é afiliado, endossado ou mantido pela UFPel. Os dados vêm de páginas públicas do portal institucional.

---

## 🚦 Estado atual (MVP)

MVP funcional entregue:

- **Navegador (`bun run dev`)**: roda com **dados de exemplo** embutidos (matriz de CC + turmas/horários reais do portal) — dá para testar tudo sem backend.
- **Desktop (`bun run tauri dev`)**: o **scraper Rust** busca a página do curso, parseia matriz + turmas e persiste em **SQLite**; há um botão "Atualizar do portal" no Dashboard.
- **Grade**: drag & drop, escolha de turma multi-curso, conflitos de horário/pré-requisito/créditos.
- **Notas**: regra 7/3/exame `(média + exame) / 2 ≥ 5`.
- **Export**: gera `.ics` recorrente (RRULE) até o fim do semestre, com `EXDATE` nos recessos.
- **Cockpit**: métricas + insights determinísticos + seletor de provider/modelo de IA (opencode go / Gemini).
- **Testes**: `bun test` (conflitos, regras de nota, ICS) e `cargo test` (parser de horários).

---

## 🎯 Escopo

| Área | O que faz |
|---|---|
| **Importação** | Varredura sob demanda do portal (curso, disciplinas, professores, projetos, unidade) + calendário acadêmico CRA, com cache e indicador de frescor |
| **Matriz** | Lista por semestre, flags de caráter, pré-requisitos, progresso de formatura, fluxograma |
| **Calendário/Grade** | Grade semanal com drag & drop, múltiplas turmas (incluindo de outros cursos), conflitos, cenários, export |
| **Disciplinas** | Páginas com ementa, objetivos, conteúdo, bibliografia, turmas e equivalências |
| **Perfil & Notas** | Semestre atual, meta, notas, regra de aprovação/exame, histórico e CRA |
| **Ecossistema** | Professor (Lattes/projetos), projetos, matrizes de outros cursos, histórico de oferta, unidade/colegiado, pós-graduação |
| **Cockpit** | Métricas + autopercepção + insights com IA opcional (fallback determinístico) |

---

## 🚀 Features (por grupo)

### A. Importação de dados
- **F01** Varredura sob demanda com progresso
- **F02** Cache incremental + indicador de frescor
- **F03** Re-varredura + agendamento
- **F04** Detector de mudança no portal

### B. Matriz curricular
- **F05** Matriz por semestre com flags (obrigatória/optativa/complementar)
- **F06** Fluxograma de pré-requisitos
- **F07** Progresso de formatura (2380h obrig. / 283h opt. / 320h compl. / 217h livre)
- **F08** Verificador de pré-requisitos pendentes
- **F09** Favoritos / watchlist
- **F10** Busca + filtros + autocomplete

### C. Calendário semanal / Grade
- **F11** Grade semanal com drag & drop
- **F12** Escolha de turma (T1/M1/P1…) — inclusive de outros cursos
- **F13** Conflitos de horário em tempo real
- **F14** Conflito de pré-requisito e de créditos
- **F15** Múltiplos cenários de grade
- **F16** Bloqueio de horários
- **F17** Carga horária semanal
- **F18** Export OAuth Google Calendar (recorrente, com recessos/dias letivos) + fallback ICS/PDF

### D. Disciplinas
- **F19** Página rica (ementa/objetivos/conteúdo/bibliografia)
- **F20** Turmas com lotação
- **F21** Equivalências
- **F22** Link para o portal

### E. Perfil & Notas
- **F23** Perfil (semestre atual, meta)
- **F24** Painel de notas
- **F25** Regra 7,0 / 3,0 + exame `(média + exame) / 2 ≥ 5`
- **F26** Simulador de exame
- **F27** Histórico + CRA

### F. Experiência
- **F28** Atividades complementares (320h)
- **F29** Tema claro/escuro + accent
- **F30** Backup/restore
- **F31** Atalhos de teclado
- **F32** Modo offline

### G. Ecossistema do portal
- **F33** Página do professor (disciplinas, projetos, Lattes)
- **F34** Catálogo de projetos (IC + atividades complementares)
- **F35** Explorar matrizes de outros cursos
- **F36** Histórico de oferta da disciplina
- **F37** Info da unidade CDTec + Colegiado
- **F38** Pós-graduação (PPGC)
- **F39** Aproveitamento de estudos (equivalências)
- **F40** Visualização dedicada de optativas de outros cursos

### H. Cockpit
- **F41** Métricas (dados + autopercepção)
- **F42** Insights determinísticos (fallback)
- **F43** Insights com IA multi-provider (opencode go / Gemini), seletor em cascata

---

## 🧱 Tecnologias

| Camada | Tecnologia |
|---|---|
| Shell desktop | **Tauri 2** (Rust) |
| Frontend | **React 19 + TypeScript + Vite 8** |
| UI | **Tailwind CSS + shadcn/ui** |
| Animações | **Framer Motion** |
| Drag & drop | **@dnd-kit** |
| Estado / dados | **Zustand** + **TanStack Query** |
| Persistência | **SQLite** + `tauri-plugin-store` |
| Scraping | **reqwest + scraper** (Rust) |
| Segredos | **keyring do SO** (Secret Service / Keychain / Credential Manager) |
| Export calendário | **Google Calendar API (OAuth 2.0 + PKCE)** |
| IA (opcional) | **opencode go** + **Gemini API** |
| Gerenciador | **bun** |

---

## 🏗️ Arquitetura

```
┌──────────────────────────────────────────────┐
│ Frontend (React + Vite)                       │
│  abas · componentes · Zustand · TanStack      │
├──────────────────────────────────────────────┤
│ Tauri Command Boundary (invoke)               │
├──────────────────────────────────────────────┤
│ Backend (Rust)                                │
│  scraper · SQLite · conflicts · cache         │
└──────────────────────────────────────────────┘
```

O scraping roda no **backend Rust** (sem CORS, sem servidor externo); o motor de conflitos fica no **frontend TS** (recalcula a cada drag sem round-trip).

---

## 🗂️ Fontes de dados (públicas)

- **Curso:** https://institucional.ufpel.edu.br/cursos/cod/3900
- **Disciplinas:** `/disciplinas/cod/{codigo}`
- **Professores:** `/servidores/id/{id}`
- **Unidade (CDTec):** `/unidades/id/443`
- **Projetos:** `/projetos/id/{id}`
- **Calendário acadêmico (CRA):** https://wp.ufpel.edu.br/cra/calendarios-academicos/

> Dados de páginas públicas, usados para fins pessoais/educacionais. Respeitamos rate-limit e cache para não sobrecarregar os servidores.

---

## ⚙️ Como rodar

### Pré-requisitos
- [bun](https://bun.sh) (gerenciador)
- [Rust](https://rust-lang.org) (toolchain)
- Dependências do Tauri: https://tauri.app/start/prerequisites/

### Desenvolvimento
```bash
bun install
bun run tauri dev      # app desktop completo
bun run dev            # somente o frontend (Vite)
```

### Build
```bash
bun run build          # frontend
bun run tauri build    # pacote desktop
```

### Testes
```bash
bunx vitest run        # testes TS
cargo test             # testes Rust (parsers)
```

---

## 🔐 Configuração

### Google Calendar (OAuth)
1. Google Cloud Console → **Google Calendar API** habilitada.
2. OAuth consent screen (escopo `.../auth/calendar.events`) → **Desktop app**.
3. Credenciais ficam em `secrets/oauth.local.md` (gitignored) e, em runtime, no **keyring do SO**. O **refresh token** nunca vai para o repositório.
4. No app desktop, abra **Grade → Google Calendar** e cole o **Client ID/Secret** uma vez (vão para o keyring).
5. Clique **Conectar Google** → autorize no navegador → o app recebe o callback (loopback + PKCE) e guarda o refresh token.
6. Clique **Enviar grade para o Google** para criar os eventos recorrentes (com fallback `.ics`).

### IA (opcional)
- Providers: **opencode go** (padrão `opencode-go/deepseek-v4-pro`) e **Gemini API**, cada um com **seletor em cascata** de modelos.
- Chaves no **keyring do SO**. O Cockpit funciona **sem IA** (insights determinísticos).

> Nenhum segredo é commitado. Ver `.gitignore` (inclui `secrets/`).

---

## 🛡️ Privacidade e segurança

- Dados do usuário (perfil, notas, grade) ficam **localmente** (SQLite).
- Sem telemetria, sem analytics, sem servidor central.
- Integrações opcionais (Google Calendar, IA) só enviam dados **com seu consentimento**.
- Segredos no **keyring do SO**.

Detalhes completos em [PRIVACY.md](PRIVACY.md).

---

## 🗺️ Roadmap

- [x] **Fase 0** — Planejamento + scaffold (Tauri + Vite + React) + docs
- [x] **Fase 1** — Fundação (sidebar retrátil Framer Motion, tema, tokens)
- [x] **Fase 2** — Scraper + SQLite + comandos (primeira passada)
- [x] **Fase 4** — Matriz curricular (flags, pré-requisitos, progresso)
- [x] **Fase 5** — Grade semanal (drag & drop + conflitos em tempo real)
- [x] **Fase 7–8** — Perfil + notas (regra 7/3/exame)
- [x] **Fase 10** — Cockpit + IA live (opencode go / Gemini)
- [x] **Fase 3** — Calendário acadêmico (parser CRA + recessos no export)
- [x] **Fase 6** — Ecossistema (professores, projetos, outros cursos)
- [x] **Fase 9** — Export: ICS + OAuth Google (código pronto)
- [x] **Fase 11** — Polish + lançamento

Plano completo em [`plan.md`](plan.md) e checklist em [`todo.md`](todo.md).

---

## 📦 Release

- **Fonte offline:** **Chakra Petch** empacotada em `public/fonts` (licença SIL OFL 1.1 — ver `public/fonts/OFL.txt`).
- **Binário de release:** `bun run tauri build --no-bundle` → `src-tauri/target/release/`.
- **Pacotes (deb/AppImage/rpm):** `bun run tauri build` — requer ferramentas de empacotamento (`dpkg-deb`, `linuxdeploy`, `appimagetool`).

---

## 📄 Licença

Distribuído sob a licença **MIT**. Veja [LICENSE](LICENSE).

---

## 🤝 Contribuindo

Issues e PRs são bem-vindos. Rode `bunx vitest run` e `cargo test` antes de abrir um PR.

## 📬 Contato

- GitHub: [@eduardorwll](https://github.com/eduardorwll)

---

<p align="center"><sub>Feito com ☕ e 🦀 para a comunidade de Ciência da Computação da UFPel.</sub></p>
