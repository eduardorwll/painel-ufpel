# Mapeamento 1:1 do Portal UFPel — Plano de Diagnóstico

> **Fase:** Mapeamento (anterior a qualquer planejamento final).
> **Regra de sequência (definida pelo dono):** este documento descreve **como** a análise
> Playwright será feita. Só depois de o mapeamento estar **concluído e documentado** é que se
> monta o planejamento final + checklist — e só após a **confirmação do dono** a execução começa.

---

## 0. Objetivo e escopo

Construir um **mapa 1:1 do Portal Institucional da UFPel** (e dos satélites relevantes) com
Playwright, de modo que o app possa, em seguida, oferecer:

- página descobrível para **toda** entidade indexada (curso, disciplina, servidor/professor,
  projeto, unidade, faculdade, calendário);
- link de redirecionamento para a página de origem de cada entidade;
- scraping **inteligente** (cache, TTL de 1 dia, GC, on-demand) dividido em **módulos**;
- um **chat de IA** com acesso à base local (páginas + links relacionais) e aos módulos scraper;
- onboarding com **todos os cursos** da UFPel e meta de formatura derivada do portal.

O mapa 1:1 é o **pré-requisito de verdade** de todos esses itens: antes de codar, precisamos
saber exatamente quais entidades existem, seus padrões de URL, campos e relações.

### Fora de escopo (nesta fase)

- Codificar os módulos scraper novos, o chat, a nova navegação ou qualquer UI.
- Raspar páginas protegidas por login (COBALTO/GUAIACA autenticado).
- Escrever a checklist de execução (vem depois do planejamento final).

---

## 1. Superfície de domínios (reconhecimento já feito)

Reconhecimento inicial (via `webfetch`) levantou a seguinte superfície:

| Domínio / caminho | Papel | Rastrear? |
|---|---|---|
| `https://institucional.ufpel.edu.br/` | Portal institucional (cursos, disciplinas, projetos, servidores, unidades, gestão, sobre) | **Sim (completo)** |
| `/sobre/mapa-do-site` | **Mapa do site HTML** (fonte canônica de descoberta) | **Sim** |
| `/cursos` (+ `/cursos/nivel/*`, `/cursos/grau/*`, `/cursos/cod/{codigo}`) | Catálogo de cursos | **Sim** |
| `/disciplinas` (+ `/disciplinas/cod/{codigo}`) | Catálogo de disciplinas | **Sim** |
| `/projetos` (+ `/projetos/id/p{id}`) | Projetos (3218+ linhas paginadas) | **Sim** |
| `/servidores` (+ `/servidores/categoria/{docente,ta}`, `/servidores/id/{id}`) | Servidores (docentes/TAs) | **Sim** |
| `/unidades` (+ `/unidades/id/{id}`) | Unidades/faculdades/departamentos | **Sim** |
| `/gestao`, `/sobre`, `/sobre/changelog`, `/sobre/acessibilidade` | Páginas institucionais | Registrar (não aprofundar) |
| `https://wp.ufpel.edu.br/cra/calendarios-academicos/` | Calendários acadêmicos (WordPress) | **Sim (parcial)** |
| `https://ufpel.edu.br` | Site-mãe | **Apenas registrar** (link de origem) |
| `https://cobalto.ufpel.edu.br` | SIG (autenticado) | **Não** (registrar como externo) |
| Outros subdomínios (`guaiaca`, `sistemas`, `wp.*`, …) | Repositório/sistemas | **Descobrir e registrar**, não aprofundar |

> `robots.txt` ainda não foi verificado (não há `sitemap.xml` — 404 confirmado). A fase de
> execução DEVE checar `https://institucional.ufpel.edu.br/robots.txt` antes do primeiro passo.

---

## 2. Metodologia Playwright (o "como")

O mapeamento é um **crawler de inventário**, não um scraper de dados. Ele descobre e classifica
páginas; a extração de conteúdo é responsabilidade dos módulos scraper (fase posterior).

### 2.1 Orquestrador

Um runner Playwright dedicado (fora do `e2e/`), com projeto separado no
`playwright.config.ts` (ex.: `mapeamento/`), para não misturar com os testes de UI. Usa
Chromium headless. Cada execução grava progresso incremental (idempotente, retomável).

### 2.2 Fontes de descoberta (em ordem)

1. **`/sobre/mapa-do-site`** — lista hierárquica canônica de todas as seções/filtros.
2. **Páginas-índice de cada seção** — `/cursos`, `/disciplinas`, `/projetos`, `/servidores`,
   `/unidades` — incluindo **paginação** e **filtros por query string**.
3. **Páginas de detalhe** — `cod/{id}` e `id/{id}` — extraindo os links relacionais
   (disciplina→professor, disciplina→curso, projeto→unidade, professor→projeto, …).

### 2.3 Regras de rastreio (BFS por camada)

```mermaid
flowchart TD
    accTitle: Fluxo de rastreio do mapa
    accDescr: Descoberta a partir do mapa do site, páginas-índice e páginas de detalhe, com classificação de entidade e persistência incremental.

    A["/sobre/mapa-do-site"] --> B["páginas-índice<br/>(cursos, disciplinas, projetos, servidores, unidades)"]
    B --> C["páginas de detalhe<br/>(cod/id, id/id)"]
    C --> D["links relacionais<br/>(professor, unidade, pré-req, projeto)"]
    D --> C

    C --> E["classificar entidade<br/>+ extrair campos-chave"]
    E --> F["gravar nó + arestas<br/>(JSONL + SQLite)"]
```

- **Camada 1 — índices:** descobrir todos os itens + padrões de paginação/filtro.
- **Camada 2 — detalhes:** visitar cada item de detalhe e extrair (a) campos-chave, (b) links
  relacionais para outras entidades.
- **Camada 3 — fechamento relacional:** seguir links relacionais até o grafo estabilizar
  (apenas entidades dentro do escopo institucional).

### 2.4 Coleta por página

Para cada URL visitada, registrar:

| Campo | Descrição |
|---|---|
| `url` | URL canônica (normalizada, sem query de tracking) |
| `title` | `<title>` / `h1` |
| `kind` | tipo de entidade (ver §3) |
| `breadcrumbs` | trilha de navegação (hierarquia de unidade) |
| `fields` | campos-chave por tipo (ver §3) |
| `outbound` | links de saída, classificados (entidade / subdomínio externo) |
| `selectors` | seletores CSS que identificam a estrutura (evidência para os módulos scraper) |
| `rendered` | se exigiu JS para o conteúdo aparecer |
| `status` / `final_url` | HTTP status e eventuais redirects |

### 2.5 Cortesia e segurança

- Respeitar `robots.txt`; **user-agent identificado** (`e-UFPEL-map/0.2 + contato`).
- **Delay politeness** (ex.: 300–800 ms entre requests) e **concorrência limitada** (1–2 workers).
- **Teto de páginas por execução** e **retomada por checkpoint** (nunca recomeçar do zero).
- **Nunca** seguir para subdomínios autenticados; registrar e parar.
- Playwright **não** baixa binários, JS, fontes ou mídia — só DOM serializado + texto.

### 2.6 Estimativa de superfície (a refinar na execução)

| Entidade | Índice | Tamanho estimado |
|---|---|---|
| Cursos | `/cursos` (404 linhas) | ~400–600 itens (inclui polos EaD) |
| Disciplinas | `/disciplinas` | milhares (a medir) |
| Projetos | `/projetos` (3218+ linhas) | 3–8 mil (paginado) |
| Servidores | `/servidores` | milhares (a medir) |
| Unidades | `/unidades` | centenas (a medir) |

> A execução começa por **1 amostra por seção** (10 itens) para calibrar tempo/volume antes da
> varredura completa — fail-fast com custo mínimo.

---

## 3. Taxonomia de entidades e grafo relacional

```mermaid
erDiagram
    CURSO ||--o{ DISCIPLINA : "matriz (semestre)"
    DISCIPLINA }o--o{ PROFESSOR : "turmas/ministra"
    PROFESSOR }o--o{ PROJETO : "coordena/participa"
    PROJETO }o--|| UNIDADE : "origem"
    PROFESSOR }o--|| UNIDADE : "lotação"
    DISCIPLINA }o--|| UNIDADE : "oferta"
    CURSO }o--|| UNIDADE : "oferta"
    DISCIPLINA }o--o{ DISCIPLINA : "pré-requisito"
    UNIDADE }o--|| UNIDADE : "hierarquia"
```

**Campos-chave por tipo (mínimos):**

- **Curso** `cod`: nome, nível (graduação/pós), grau (bacharelado/licenciatura/tecnólogo/
  mestrado/doutorado/especialização/residência), turno, **unidade**, matriz curricular,
  **duração/meta de formatura** (base para o requisito de "meta estática").
- **Disciplina** `cod`: nome, ementa, objetivos, conteúdo, bibliografia, créditos, carga,
  caráter, pré-requisitos, turmas (horário + professor), cursos a que pertence.
- **Servidor** `id`: nome, categoria (docente/TA), Lattes, lotação (unidade), projetos,
  disciplinas ministradas.
- **Projeto** `id` (`p{id}`): título, categoria, **unidade**, área CNPq, início, fim,
  coordenador, resumo, objetivo geral, justificativa, metodologia, indicadores/metas,
  **equipe** (vínculos a servidores), financeiro.
- **Unidade** `id`: nome, sigla, hierarquia (faculdade > departamento), cursos/professores/projetos.
- **Calendário** `ano`: início/fim, recessos, feriados, exames, facultativos.

> Detalhe importante descoberto no reconhecimento: **um mesmo nome de curso tem vários `cod`**
> (ex.: "Administração" 4510/4520; "Computação" 8102/7057; "Filosofia — Polo X" 18000–18019).
> O onboarding que lista "todos os cursos" precisa de `cod` + nível/grau/turno para desambiguar.

---

## 4. Artefatos de saída do mapeamento

1. **`mapeamento/site-map.jsonl`** — um registro por página (nós).
2. **`mapeamento/relations.jsonl`** — arestas `(from, to, rel)`.
3. **`mapeamento/site-map.sqlite`** — espelho consultável (mesmo schema futuro do app).
4. **`mapeamento/REPORT.md`** — contagens por entidade, padrões de URL, exceções, páginas
   quebradas/fora de escopo, e o **diagrama Mermaid** do grafo.
5. **Grafo `graphify`** — `graphify extract` sobre os artefatos para consulta citada.

**Critério de "mapeamento concluído"** (ver §9) é medido sobre estes artefatos.

---

## 5. Estado de máquina implícito do repositório

Antes de planejar a arquitetura, o mapa do repositório atual (via `graphify`/graft) identifica
as máquinas de estado que a nova arquitetura **não pode quebrar**:

```mermaid
stateDiagram-v2
    accTitle: Estados implícitos do app atual
    accDescr: Estados de onboarding, grade, notas e scraping que o novo desenho deve preservar.

    [*] --> Onboarding : primeiro uso
    Onboarding --> Pronto : nome/curso/semestre

    state Pronto {
      [*] --> Simulador
      Simulador --> Grade : arrastar/adicionar turma
      Grade --> GradeOficial : salvar
      GradeOficial --> Historico : arquivar
      Notas --> Notas : só grade oficial
      Historico --> EdicaoPassado : abrir semestre passado
      EdicaoPassado --> GradeOficial : salvar (confirma)
    }

    state Scraping {
      [*] --> CacheFrio
      CacheFrio --> CacheQuente : buscar
      CacheQuente --> CacheFrio : TTL > 1 dia
    }
```

**Fontes no código (a citar no planejamento final):**

| Máquina/estado | Onde vive |
|---|---|
| Roteamento de abas | `src/App.tsx` (estado local `tab`), `src/components/Sidebar.tsx` |
| Onboarding / perfil / tema / notas | `src/store/app-store.ts` (persist v4 + `migrate`, `editandoSemestre` transiente) |
| Grade selecionada / conflitos / créditos | `src/lib/grade.ts`, `src/lib/conflict-engine.ts` |
| Auto-avanço de semestre | `src/lib/semestre.ts` + efeito em `src/App.tsx` |
| Dados (curso/calendário/disciplina) | `src/lib/data.ts` (boundary `inTauri`, gate dev `?data=worst`) |
| Scraping atual (curso/disciplina/calendário/professor) | `src-tauri/src/{scraper,calendario,servidor}.rs` |
| Persistência (SQLite + backup) | `src-tauri/src/{repository,models,commands}.rs` |
| Regras de aprovação | `src/lib/grade-rules.ts` |
| Export ICS | `src/lib/ics.ts` |

**Contratos que o novo desenho precisa preservar ou migrar explicitamente:** o modelo de
`Course`/`Discipline`/`Turma`/`Professor` em `src/lib/types.ts`, e o schema SQLite
(`repository.rs`) — qualquer mudança de schema é "Ask first".

---

## 6. Arquitetura-alvo dos módulos scraper (contrato, não implementação)

O mapeamento alimenta um contrato de módulos **independentes / co-dependentes** (a detalhar e
fatiar no planejamento final):

```mermaid
flowchart LR
    accTitle: Módulos scraper alvo
    accDescr: Um núcleo compartilhado e módulos por entidade, todos consultando cache e TTL.

    core["scraper-core<br/>(HTTP, rate-limit, TTL, GC, cache, erros humanizados)"]
    core --> cursos["scraper-cursos"]
    core --> disciplinas["scraper-disciplinas"]
    core --> professores["scraper-professores"]
    core --> projetos["scraper-projetos"]
    core --> unidades["scraper-unidades"]
    core --> calendario["scraper-calendario"]
    core --> index["scraper-index (busca agregada)"]
    professores -.-> projetos
    disciplinas -.-> professores
    cursos -.-> disciplinas
```

- **`scraper-core`**: cliente HTTP com user-agent, rate-limit, **cache em SQLite com TTL**,
  **garbage collector** (limpa páginas não acessadas > N meses, default 2, configurável),
  erros humanizados (`{code,message}`).
- **Módulos de entidade**: conhecem **um** padrão de URL + seletores + campos; buscam a
  **sub-página sob demanda** (só quando o usuário pede) e guardam em cache.
- **Regra de TTL**: um mesmo item só é re-buscado se o dado mapeado for **mais velho que 1 dia**.
- **Co-dependência**: busca indexada (ex.: projetos por unidade/curso) aciona o módulo da
  entidade-relacionada quando o link ainda não foi coletado.

---

## 7. Regra obrigatória — economia de tokens (graft / graphify / prowl)

Aplicável a **100% das chamadas e execuções futuras** neste projeto (regra do Sandbox):

- **Antes de ler/entender código**: `graft` (map/ask/grep/callers) ou `prowl` — nunca `grep -rn` cego.
- **Antes de modificar assinaturas**: `graft callers` / `prowl impact` (blast radius).
- **Grafo do projeto**: `graphify extract`/`update` uma vez e `graphify query/path` nas consultas.
- **Obrigatório para a IA do chat** (requisito RQ-05): a base local **e os arquivos do app**
  devem ser indexados com graft + prowl, e o `graphify` é **obrigatório** para essa IA.
- **Fechamento de resposta**: linha consolidada de telemetria
  (`🕸️ graft saved ~N tokens | 🪨 compressão ~K | 🤝 delegação ~L`).

---

## 8. Backlog de requisitos (Adicionais OBRIGATÓRIOS) — entrada do plano final

> Capturados aqui para **não perder contexto**; NÃO são executados nesta fase. Cada `RQ-xx`
> será desdobrado em tarefas no planejamento final, após o mapeamento.

**RQ-01 · Onboarding lista todos os cursos.** O menu de boas-vindas deve listar todos os cursos
catalogados (via novo módulo scraper `scraper-cursos`), no lugar da caixa de texto atual, em
**menu de gaveta** (search + filtros nível/grau/turno).

**RQ-02 · Ecossistema → subcategoria na sidebar.** Remover a aba "Ecossistema" como página única;
criar subcategoria "Ecossistema" na sidebar com **aba Professores** (selecionar professor,
resumo completo, link do portal + Lattes, projetos e disciplinas ministradas, com busca/filtros
como a página de projetos).

**RQ-03 · Módulo + aba de Projetos.** Novo `scraper-projetos`; aba com projetos indexados por
lista/professor/curso/unidade (default por curso ou unidade, ex.: CDTec 443). Cada projeto com
link direto ao lado do nome, e ordenável/filtrável por nome, unidade, categoria, área CNPq,
início, fim. Ao clicar, abre a página do projeto com unidade, ênfase, datas, coordenador (link
interno), área CNPq, resumo, objetivo geral, justificativa, metodologia, indicadores/metas,
**equipe** (card/subaba com links internos) e **financeiro** (subaba, se não vazio).

**RQ-04 · Página descobrível para toda entidade + link de origem.** Professores, entidades,
unidades, coordenadores, alunos, disciplinas, faculdades — tudo indexado no portal e sub-páginas
deve ter página interna + link de redirecionamento. Arquitetura responsiva: erros humanizados,
balanceamento de carga se preciso, cache inteligente (busca sub-páginas só sob demanda).

**RQ-05 · Chat de IA flutuante com acesso à base + módulos scraper.** Botão circular (ícone IA)
que abre janela à direita com histórico (cache). Chat pede **permissão booleana** para modificar
qualquer base e oferece **desfazer**. Acesso à base local (páginas + links relacionais) e aos
módulos scraper em background quando a info não está na base. Base + arquivos indexados com
**graft + prowl + graphify (obrigatório)**, mesmas credenciais das Configurações. Output limpo e
direto; verificação única no início da sessão se o dado foi atualizado há < 1 dia (repete a cada
nova sessão).

**RQ-06 · Sidebar reorganizada.** Configurações **só ícone, no rodapé**; tema como **interruptor
booleano** (sol/lua) que desliza; rodapé transiciona para organização lateral quando aberto;
itens agrupados em categorias (como o menu de arraste da grade). Não duplicar código ao adicionar
itens ao rodapé.

**RQ-07 · Aba "Disciplinas".** Nova aba na sidebar listando **todas** as disciplinas ofertadas
(sem discernir curso), índice de busca/sort/filtros, **sem** botão de adicionar. Ao clicar, abre a
página local; scrape on-demand se a disciplina não for do curso configurado (varre a árvore de
links relevantes daquela página, incluindo professores).

**RQ-08 · Simulador com calendário em tempo real.** O simulador de rematrícula embute a grade
simulada (layout ~ aba Grade atual), menu de arraste maior à esquerda, card "Minha grade", sem
exportar/Google. Segunda subaba dentro do card de adicionar: **optativas ativas de todos os
outros cursos** (mesma indexação/filtro da aba Disciplinas).

**RQ-09 · Grade vira visualizador/exportador.** A aba Grade mostra só a grade atual + export
(ICS e Google juntos), e um **visualizador de histórico em card lateral** (abre/fecha como a
sidebar).

**RQ-10 · Notas sem presets; salvar com confirmação condicional.** Remover botões de preset;
subtítulo amigável com semestre + regras; card/botão de histórico para escolher o semestre de
referência; semestres passados só salvam com confirmação; semestre atual salva direto no botão
"Salvar".

**RQ-11 · Endpoints da aba Configurações corretos.** Corrigir as URLs dos providers (a conferir
contra a doc atual de opencode go e Gemini na fase de planejamento).

**RQ-12 · Meta de formatura estática.** Derivada do portal (módulo `scraper-cursos`) para o curso
escolhido no onboarding, em vez de editável/estática hardcoded.

**RQ-13 · Dashboard repaginado + botões por módulo scraper.** Nomes descritivos ("Matriz
curricular"); um botão com descrição curta por módulo ("Cursos — busca todos e salva em cache",
etc.).

**RQ-14 · Limpar cache.** Botão em Configurações que limpa todos os dados de scraping **exceto**
os do curso configurado.

**RQ-15 · TTL de 1 dia.** Módulos só re-buscam o mesmo item se o dado mapeado for > 1 dia.

**RQ-16 · Garbage collector.** Na inicialização, limpa páginas não acessadas há > 2 meses (padrão,
configurável em dias/semanas/meses nas Configurações).

**RQ-17 · Remover aba Histórico da sidebar.** Histórico vira subaba específica nas páginas que o
usam (Grade/Notas), conforme RQ-09/RQ-10.

---

## 9. Critérios de aceite da fase de mapeamento

- [ ] `robots.txt` verificado e regras registradas no `REPORT.md`.
- [ ] Todos os nós/arestas de **cursos, disciplinas, servidores, projetos, unidades** descobertos
      e persistidos (`site-map.jsonl` + `relations.jsonl` + SQLite).
- [ ] Padrões de URL de **todas** as entidades documentados (incluindo paginação e filtros).
- [ ] `REPORT.md` com contagens por entidade, exceções, e grafo Mermaid.
- [ ] Lista de **entidades sem página própria** (se houver) explicitada.
- [ ] Mapeamento de **campos por entidade** (especialmente: cursos com nível/grau/turno/unidade;
      projetos com categoria/unidade/área CNPq/início/fim/coordenador/equipe/financeiro).
- [ ] Subdomínios externos inventariados e classificados (rastrear vs registrar vs proibir).

## 10. Gate de sequenciamento

1. **(este documento)** Plano do mapeamento → revisão do dono.
2. Execução do mapeamento (Playwright) → artefatos + `REPORT.md`.
3. **Planejamento final** (spec + capability map + tasks) derivado dos `RQ-*` e do mapa → revisão.
4. **Checklist de execução** → somente após confirmação explícita do dono.

Nada além do item 1 está autorizado agora.

---

## Referências de contexto

- `docs/scraping.md` — seletores e padrões atuais dos parsers (curso/disciplina/professor/calendário).
- `plan.md` §13 — roadmap v2 concluído; §14 (novo) aponta para este documento.
- `src-tauri/src/scraper.rs`, `calendario.rs`, `servidor.rs` — parsers existentes.
- `src/lib/types.ts`, `src/store/app-store.ts` — modelo e estados atuais.
