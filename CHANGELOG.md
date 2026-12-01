# Changelog

Todas as mudanças relevantes do **e-UFPEL** são registradas aqui.

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e
[SemVer](https://semver.org/lang/pt-BR/).

## [0.1.2] — 2026-12-01

### Adicionado
- **Scraper real de professor** (Lattes/projetos/disciplinas) + **índice dinâmico de anos** do calendário.
- **Persistência em SQLite** (espelho) + **backup/restore** JSON.
- Sidebar **responsivo** (colapsa em telas < 900px), foco visível e `prefers-reduced-motion`.
- **CI de testes** (build + `bun test` + `cargo test`).

### Corrigido
- Instaladores agora refletem o código mais recente.

## [0.1.1] — 2026-12-01

### Adicionado
- Aba **Ecossistema**: professores (Lattes/áreas/projetos/disciplinas), projetos e matrizes de outros cursos.
- **IA live** no Cockpit: opencode go (OpenAI-compatible) e Gemini, com chave no keyring.
- **OAuth Google Calendar** (PKCE + loopback + keyring) + envio de eventos recorrentes.
- Parser do **calendário acadêmico (CRA)** alimentando o export (recessos/`EXDATE`).
- **Persistência em SQLite** espelhando o estado do usuário + **backup/restore** em JSON.
- **Fonte Chakra Petch offline** (SIL OFL) e marca **e-UFPEL** (isótipo próprio).
- Acessibilidade: foco visível, `prefers-reduced-motion`, labels/aria.
- Workflows de **CI** (testes) e **Release** (Linux + Windows).

### Corrigido
- Perfil limitado ao tamanho real do curso (**8 semestres**) e remoção da "carga máxima".
- Selects legíveis no tema escuro; sidebar sem sobreposição no estado colapsado.
- Grade com painel de turmas por disciplina e arraste da pill inteira.

## [0.1.0] — 2026-12-01

### Adicionado
- MVP: matriz curricular, grade semanal com drag & drop e conflitos, página de disciplina,
  notas (regra 7/3/exame), cockpit com insights determinísticos e export `.ics`.
- Scraper Rust do portal (matriz + turmas + horários) + SQLite.
