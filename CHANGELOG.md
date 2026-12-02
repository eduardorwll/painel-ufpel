# Changelog

Todas as mudanças relevantes do **e-UFPEL** são registradas aqui.

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e
[SemVer](https://semver.org/lang/pt-BR/).

## [0.3.0] — 2026-12-01

### Adicionado
- **Mapeamento 1:1 do portal** (14.043 entidades) com crawler Playwright e relatório.
- **Scrapers modulares**: `scraper-core` (cache com TTL de 1 dia + GC configurável), cursos (matriz
  dinâmica), disciplinas (PK `codigo` + alias `id`), servidores sob demanda, projetos (equipe +
  financeiro opcional) e unidades (hierarquia).
- **Onboarding em gaveta** com todos os cursos da UFPel e matriz do curso escolhido.
- **Páginas Disciplinas/Professores/Projetos/Unidades** com busca, detalhe e link de origem.
- **Sidebar por categorias**; Configurações no rodapé (ícone) e tema como interruptor.
- **Simulador com calendário ao vivo** + subaba de optativas de outros cursos; **Grade** vira
  visualizador/exportador com histórico lateral.
- **Notas** sem presets, seletor de semestre e **salvar explícito** (confirma só em passado).
- **Dashboard** com módulos de scraping; **Configurações** com "Limpar cache" e retenção do GC.
- **Chat de IA flutuante**: busca local, permissão para alterar, desfazer, scrape sob demanda,
  índice SQLite auto-fresco e **grafo empacotado** (graphify) consultado a 1 hop.
- **Grafo no CI** (workflow `Grafo`) gerado com OpenCode Go e empacotado no bundle.

### Corrigido
- Endpoint do OpenCode Go (OpenAI-compatible `/zen/go/v1/chat/completions`) + `x-opencode-session`.
- Chave do OpenCode Go resolvida do keyring do app (ou `.env`) para o graphify.

### Qualidade
- 60 testes Rust, 44 unitários, 29 E2E; CI verde com grafo (1465 nós / 3000 arestas).

## [0.2.0] — 2026-12-01

### Adicionado
- **Configurações unificadas** (Perfil + IA + aparência), chave mascarada no keyring,
  endpoints opencode go/Gemini e erros humanizados.
- **Scraper de disciplina** com turmas/professores reais, ementa/objetivos/bibliografia e
  **origem visível** (links para o portal).
- **Calendário CRA** com exames e dias facultativos; `.ics` com `EXDATE` e evento de exames.
- **Fallback de parsing por IA** quando ementa/bibliografia vêm vazios.
- **Grade oficial por semestre** + aba **Histórico**; semestres passados editáveis com dupla confirmação.
- **Notas** só da grade oficial, presets e botão **"Calcular"** com relatório ("foco em X").
- **Auto-avanço de semestre** ao fim do último dia letivo.
- **Onboarding** (nome/curso/semestre) com `Enter` para concluir.
- **Drag & drop** por turma com drop zone clara e badge de pré-requisito.
- **Export `.ics`** com diálogo nativo de destino e datas corretas do calendário.
- Toggle dev **Demo/Worst case** com fixtures extremas (break-ui).
- **E2E**: 13 testes Playwright + E2E gráfico do desktop (Xvfb + xdotool) + harness tauri-driver no CI.

### Corrigido
- Drag & drop não registrava o drop (`DndContext` envolvia só a lista).
- Salvar a grade de um semestre passado gravava no semestre atual.
- Badge de pré-requisitos quebrava no mobile; nomes truncados sem tooltip; "Prof. Exemplo" removido.
- Spec do Playwright conflitava com `bun test` (renomeado para `.e2e.ts`).

### Qualidade
- 43 testes unitários, 21 testes Rust, 13 E2E, contraste WCAG verificado por teste.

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
