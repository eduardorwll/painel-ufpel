# Planejamento Final — e-UFPEL v3 (Portal 1:1 + Chat de IA)

> **Gates:** (1) mapeamento ✅ concluído — ver `mapeamento/REPORT.md`; (2) este planejamento
> aguarda **averiguação do dono**; (3) checklist de execução só após confirmação.
> **Base:** `docs/mapeamento-portal.md` §8 (RQ-01…RQ-17) + `mapeamento/REPORT.md`.
> **Skills:** spec-driven-development (capability map + specs), planning-and-task-breakdown
> (tarefas), api-and-interface-design (contratos), TDD (cada bug ganha teste antes do fix).

---

## 1. Capability Map (módulos estáveis)

| Módulo (id) | Responsabilidade | Depende de |
|---|---|---|
| `scraper-core` | HTTP + rate-limit + **cache SQLite com TTL** + **GC** + erros humanizados | `persistence` |
| `scraper-cursos` | índice + detalhe de curso; **meta de formatura** | `scraper-core` |
| `scraper-disciplinas` | índice global + detalhe on-demand + **mapa codigo↔id** | `scraper-core` |
| `scraper-professores` | índice + detalhe de servidor | `scraper-core` |
| `scraper-projetos` | índice + detalhe (equipe/financeiro) | `scraper-core`, `scraper-professores` |
| `scraper-unidades` | índice + hierarquia de unidade | `scraper-core` |
| `scraper-calendario` | já existe; estender para anos dinâmicos | `scraper-core` |
| `onboarding` | menu de gaveta com **todos os cursos** + meta estática | `scraper-cursos` |
| `disciplinas-page` | aba "Disciplinas" (índice/filtros, sem adicionar) | `scraper-disciplinas` |
| `projetos-page` | aba "Projetos" (lista/filtros/detalhe) | `scraper-projetos` |
| `professores-page` | subcategoria "Ecossistema → Professores" | `scraper-professores` |
| `simulador` | calendário simulado em tempo real + optativas de outros cursos | `scraper-disciplinas`, `calendar-grid` |
| `grade` | visualizador/exportador + histórico em card lateral | `grade-official` |
| `notas` | sem presets; salvar com confirmação condicional | `grades-ux` |
| `config` | endpoints corretos + limpar cache + config de GC | `scraper-core`, `ai-config` |
| `dashboard` | repaginado + botões por módulo scraper | todos os scrapers |
| `navigation` | sidebar reorganizada (rodapé config+tema, categorias) | — |
| `ia-chat` | chat flutuante (permissão/desfazer) + índice local + scrapers | todos os scrapers |
| `chat-graph` | grafo do graphify **empacotado** (dev/CI) consultado pelo chat | `ia-chat`, assets |

**Ordem de build (sem ciclos):**

```
scraper-core
  └─ scraper-{cursos, disciplinas, professores, projetos, unidades}
       ├─ onboarding · disciplinas-page · projetos-page · professores-page · dashboard
       ├─ simulador (usa scraper-disciplinas)
       ├─ grade · notas (não dependem de scraper, exceto histórico)
       └─ config (limpar cache / GC)
  └─ navigation (paralelo, só UI)
  └─ ia-chat (consome scrapers + índice)
       └─ chat-graph (grafo empacotado + enriquecimento do prompt)
```

---

## 2. Contratos (api-and-interface-design)

### 2.1 Comandos Tauri (novos)

```
list_cursos() -> Vec<CursoResumo>                 // índice completo (cache/TTL)
get_curso(codigo) -> CursoDetalhe                 // + meta de formatura (nº semestres)
list_disciplinas() -> Vec<DisciplinaResumo>       // índice global (codigo↔id)
get_disciplina(id|codigo) -> DisciplinaDetalhe    // on-demand
list_servidores() / get_servidor(id)
list_projetos(filtros) / get_projeto(id)
list_unidades() / get_unidade(id)
scrape_status() -> { itens_por_tipo, idade_cache }  // para o Dashboard
limpar_cache() -> ok                                // exceto curso configurado
set_gc_period(unidade, valor)                       // dias/semanas/meses
chat_ask(mensagens) -> Resposta                     // IA com contexto local
chat_apply(acao, alvo, dados) -> { ok, undo_id }    // modificação autorizada
chat_undo(undo_id) -> ok
```

### 2.2 Tipos-chave (novos)

```ts
CursoResumo { codigo, nome, nivel, grau, turno, unidade? }
CursoDetalhe { ...CursoResumo, semestres: number, matriz: DisciplinaRef[] }
// Chave primária única de disciplina = `codigo` (TEXT, UNIQUE, indexada).
// `id` fica como alias secundário (nullable) para resolver /disciplinas/id/{id}.
DisciplinaResumo { codigo, id?, nome, unidade }
DisciplinaDetalhe { ...atual, id?: number }
ProjetoResumo { id, titulo, categoria, unidade, areaCnpq?, inicio, fim }
ProjetoDetalhe { ...ProjetoResumo, coordenador, resumo, objetivoGeral,
                 justificativa?, metodologia?, indicadores?, equipe: Membro[],
                 financeiro?: ProjetoFinanceiro }
ProjetoFinanceiro { fontes: { sigla, valor, administrador }[],
                    plano?: { descricao, valor }[] }   // ausente quando vazio no site
ServidorResumo/Detalhe · UnidadeResumo/Detalhe
```

> **Financeiro (confirmado em projeto real):** `#financeiro` traz a tabela
> **Fontes Financiadoras** (`Sigla / Nome`, `Valor`, `Administrador`) e, em alguns
> projetos, **Plano de Aplicação de Despesas** (`Descrição`, `Valor`). Muitos
> projetos têm a seção **vazia** → `financeiro` ausente (`RQ-03`).

### 2.3 Schema de cache (SQLite — `scraper-core`)

`scraped(url PK, kind, id, json, fetched_at, last_access)` — TTL re-busca se
`fetched_at > 1 dia`; GC remove `last_access > N meses`.

---

## 3. Tarefas (com checkpoint)

> S/M = ≤ 5 arquivos. Cada tarefa: Acceptance / Verify / Deps / Files.

### Fase A — Fundação de scraping

- **A1 · `scraper-core`** — módulo HTTP + cache SQLite (TTL 1 dia) + GC (default 2 meses) + erros `{code,message}`.
  - Verify: `cargo test` (TTL/GC com clock mock).
  - Files: `src-tauri/src/scraper_core.rs`, `repository.rs`, `models.rs`.
- **A2 · `scraper-cursos`** — `list_cursos` (índice 358) + `get_curso` (ficha + matriz + nº semestres).
  - Verify: `cargo test` (fixture real) + `bun test`.
  - Deps: A1 · Files: `src-tauri/src/scraper_cursos.rs`, `commands.rs`.
- **A3 · `scraper-disciplinas`** — `list_disciplinas` (índice 7186) + `get_disciplina` on-demand + mapa `codigo↔id`.
  - Verify: `cargo test` (fixture com as duas rotas).
  - Deps: A1 · Files: `src-tauri/src/scraper_disciplinas.rs`, `commands.rs`.
- **A4 · `scraper-professores`** — `list_servidores` + `get_servidor` (ficha + lattes + lotação).
  - Verify: `cargo test`.
  - Deps: A1 · Files: `src-tauri/src/scraper_servidores.rs`, `commands.rs`.
- **A5 · `scraper-projetos`** — `list_projetos(filtros)` + `get_projeto` (ficha + objetivo + equipe + financeiro).
  - Verify: `cargo test` (fixture com e sem financeiro).
  - Deps: A1, A4 · Files: `src-tauri/src/scraper_projetos.rs`, `commands.rs`.
- **A6 · `scraper-unidades`** — `list_unidades` + `get_unidade` (hierarquia).
  - Verify: `cargo test`.
  - Deps: A1 · Files: `src-tauri/src/scraper_unidades.rs`, `commands.rs`.

**Checkpoint A:** `cargo test` verde; `scrape_status` reflete os 5 tipos; um índice real carregado
em `< 2s` com cache.

### Fase B — Navegação e páginas de índice

- **B1 · `navigation`** — sidebar: Configurações só ícone no rodapé; tema como **interruptor**; categorias; remover aba "Histórico" e "Ecossistema" (vira subcategoria).
  - Verify: `bun test` + Playwright (navegação).
  - Files: `src/components/Sidebar.tsx`, `src/App.tsx`.
- **B2 · `onboarding`** — menu de gaveta com todos os cursos (busca/filtros) + meta estática do curso escolhido.
  - Verify: Playwright (seleciona curso e persiste).
  - Deps: A2 · Files: `src/features/Onboarding.tsx`, `src/store/app-store.ts`.
- **B3 · `disciplinas-page`** — aba "Disciplinas": índice com sort/filtros, abre página local (scrape on-demand).
  - Verify: Playwright + `cargo test`.
  - Deps: A3, B1 · Files: `src/features/Disciplinas.tsx` (novo), `src/features/Disciplina.tsx`.
- **B4 · `projetos-page`** — aba "Projetos": lista/filtros/ordenação + detalhe (coordenador/equipe com links internos).
  - Verify: Playwright + `cargo test`.
  - Deps: A5, B1 · Files: `src/features/Projetos.tsx` (novo).
- **B5 · `professores-page`** — subcategoria "Ecossistema → Professores": busca/filtros + resumo + lattes + projetos + disciplinas.
  - Verify: Playwright.
  - Deps: A4, B1 · Files: `src/features/Professores.tsx` (novo).

**Checkpoint B:** navegação nova funcional; onboarding lista cursos reais; Disciplinas/Projetos/
Professores abrem e buscam no portal com cache.

### Fase C — Fluxo do aluno

- **C1 · `simulador`** — embutir calendário simulado em tempo real; menu de arraste maior à esquerda; segunda subaba com optativas de outros cursos.
  - Verify: Playwright (arrasta e vê na grade ao vivo) + `bun test`.
  - Deps: A3 · Files: `src/features/Matriz.tsx`, `src/features/Calendar.tsx`.
- **C2 · `grade`** — vira visualizador/exportador; histórico em card lateral; export ICS+Google juntos.
  - Verify: Playwright (export).
  - Deps: C1 · Files: `src/features/Calendar.tsx`, `src/features/Historico.tsx` (absorvido).
- **C3 · `notas`** — remover presets; subtítulo amigável; escolha de semestre com confirmação condicional no salvar.
  - Verify: `bun test` (store) + Playwright.
  - Deps: C2 · Files: `src/features/Grades.tsx`, `src/store/app-store.ts`.
- **C4 · `dashboard`** — repaginado (nomes descritivos) + botão por módulo scraper com descrição.
  - Verify: Playwright.
  - Deps: A1–A6 · Files: `src/features/Dashboard.tsx`.
- **C5 · `config`** — corrigir endpoints; "Limpar cache"; config de GC (dias/semanas/meses, default 2 meses).
  - Verify: `cargo test` (endpoint) + `bun test`.
  - Deps: A1 · Files: `src/features/Configuracoes.tsx`, `src-tauri/src/ai.rs`, `commands.rs`.

**Checkpoint C:** fluxo completo do aluno verde (onboarding → simulador → grade → notas → export).

### Fase D — Chat de IA (RQ-05)

- **D1 · base indexada** — indexar base local (páginas + links) com graft/prowl + `graphify`.
- **D2 · `ia-chat`** — botão flutuante → janela direita; histórico em cache; **permissão booleana** para modificar; **desfazer**; executa scrapers em background sob demanda; verificação de atualização (< 1 dia) no início da sessão.
  - Verify: Playwright (chat + undo) + `cargo test` (guard de permissão).
  - Deps: A1–A6, C5 · Files: `src/features/Chat.tsx` (novo), `src-tauri/src/chat.rs`, `commands.rs`.

**Checkpoint D:** chat responde a partir da base, pede permissão, aplica e desfaz.

---

## 4. Riscos e mitigações

| Risco | Impacto | Mitigação |
|---|---|---|
| Layout do portal muda | scraper quebra | fixtures congelados + fallback IA + cache |
| 14.043 entidades × TTL | tráfego | on-demand para detalhe; só índices no catálogo |
| Dupla chave de disciplina | busca inconsistente | mapa `codigo↔id` persistido (A3) |
| Chat modifica base sem controle | dados corrompidos | permissão booleana + undo + guard no backend |
| Índice local (graft/graphify) caro | lentidão | indexar incrementalmente; só páginas sob demanda |

## 5. Decisões confirmadas (D1–D4)

1. **Chave primária única** — Disciplina usa **`codigo`** (TEXT, UNIQUE, indexada) como PK; `id`
   é alias secundário. Demais entidades mantêm a chave natural (`curso.codigo`, `projeto.id`,
   `servidor.id`, `unidade.id`).
2. **Projetos** — seções confirmadas em projeto real; `financeiro` é opcional (ausente quando
   vazio no site), com `fontes` e `plano` de despesas.
3. **Servidores sob demanda** — não crawlear os 2.771 detalhes no catálogo; só sob demanda
   (como disciplinas), com cache/TTL.
4. **Índice do chat** — SQLite + graft/prowl + **graphify** (obrigatório), schema confirmado
   (D1 em `src-tauri/src/chat.rs`, dados em `scraped` + índice local).

## 6. Checklist de execução

Ver [`todo-v3.md`](file:///home/eduardorwll/Projects/Sandbox/src/painel-ufpel/todo-v3.md).

---

## 6. Fim do gate

Este documento é o **planejamento final**. A checklist de execução (tarefas discretas com passos
e evidências) só será escrita **após a confirmação do dono** sobre este plano e sobre as 4 open
questions.

---

## 7. Extensão — grafo em runtime (ADR-001)

> Decisão: [`docs/decisions/0001-graph-runtime.md`](file:///home/eduardorwll/Projects/Sandbox/src/painel-ufpel/docs/decisions/0001-graph-runtime.md).
> **Nenhuma CLI roda em runtime**: o grafo é gerado em dev/CI e empacotado como asset.

```mermaid
flowchart LR
    accTitle: Grafo empacotado (dev/CI)
    accDescr: O graphify roda em dev/CI, o graph.json vira asset e o app o carrega em memoria para enriquecer o chat.

    dev["indexar-base.sh<br/>(dev/CI, OpenCode Go)"] --> gjson["graph.json"]
    gjson --> asset["src-tauri/assets/graph.json"]
    asset --> loader["loader lazy (graph_context)"]
    loader --> chat["chat_ask<br/>SQLite + 1 hop"]
```

### 7.1 Contratos

```ts
chat_graph_status() -> {
  available: boolean, nodes: number, edges: number, communities: number, generatedAt?: string
}
chat_graph_query(term: string, limit?: number) -> {
  nodes: GraphNode[], edges: GraphEdge[]
}
GraphNode { id, label, kind?, community? }
GraphEdge { from, to, rel }
```

- `chat_ask` passa a montar o contexto com **SQLite (`chat_index`) + vizinhos (1 hop) do grafo**
  para os nós casados; se o grafo não existir, cai no comportamento atual (sem quebrar).
- `chat_search` continua só no SQLite (busca textual); o grafo é usado apenas na resposta.

### 7.2 Indexação automática (já implementada)

- `scraper_core::put` incrementa `scraped_version`; `chat_index::ensure_fresh` reindexa **só se a
  versão mudou**, chamado por `chat_ask`/`chat_search`.
- O **grafo** tem ciclo de vida separado: regenerado no script de dev/CI (`indexar-base.sh`) e
  empacotado; o app apenas o carrega.

### 7.3 Tarefas

- **E1 · empacotar + carregar o grafo** — `scripts/empacotar-grafo.sh` copia `graph.json` para
  `src-tauri/assets/graph.json`; `tauri.conf.json` inclui o recurso; `graph_context.rs` carrega
  (lazy) e `chat_graph_status` reporta.
  - Verify: `cargo test` (loader com fixture pequena) + `bun run build`.
  - Files: `scripts/empacotar-grafo.sh`, `src-tauri/assets/graph.json`, `src-tauri/src/graph_context.rs`.
- **E2 · consulta + enriquecimento** — `chat_graph_query` (busca por label/id, 1 hop) e
  `chat_ask` incluindo os vizinhos no prompt; função pura `enrich_prompt` testada.
  - Verify: `cargo test` + teste de `chat_ask` sem chave (fallback local).
  - Deps: E1 · Files: `graph_context.rs`, `commands.rs`.
- **E3 · "Reindexar base"** — botão em Configurações chama `chat_reindex` e atualiza o status do
  grafo; feedback humanizado.
  - Verify: Playwright (clica, vê status).
  - Deps: E1 · Files: `src/features/Configuracoes.tsx`, `src/lib/chat.ts`.
- **E4 · regenerar no CI** — passo no workflow de release que roda `indexar-base.sh` e falha se o
  grafo não for gerado (com chave no secret).
  - Deps: E1 · Files: `.github/workflows/release.yml`.
- **E5 · scrapers sob demanda no chat** — quando a busca local não acha, o chat **pede permissão**
  e dispara o módulo scraper correspondente em background, então reindexa.
  - Deps: E3 · Files: `commands.rs`, `Chat.tsx`.
