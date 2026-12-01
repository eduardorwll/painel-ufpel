# Relatório de Mapeamento 1:1 — Portal Institucional UFPel

> **Fase:** Mapeamento concluído. **Próximo passo:** planejamento final (spec + capability map + tasks).
> Ferramenta: Playwright (Chromium) + extração HTML→JSON. Crawler em `mapeamento/crawl.ts`.

---

## 1. Resumo executivo

O Portal Institucional da UFPel (`institucional.ufpel.edu.br`) foi inventariado de ponta a
ponta. Foram mapeadas **14.043 entidades** distribuídas em **5 tipos**, com o schema de campos
de cada página de detalhe e as relações entre entidades. Não há paginação de servidor: cada
índice é uma **tabela única renderizada por DataTables no cliente** — o servidor envia a lista
completa no HTML, o que permite extrair todos os itens com uma única requisição.

| Entidade | Índice | Total |
|---|---|---|
| Cursos | `/cursos` | **358** |
| Disciplinas | `/disciplinas` | **7.186** |
| Projetos | `/projetos` | **3.172** |
| Servidores | `/servidores` | **2.771** |
| Unidades | `/unidades` | **556** |

---

## 2. Padrões de URL

| Entidade | Índice | Detalhe | Observação |
|---|---|---|---|
| Curso | `/cursos` + filtros (`/cursos/nivel/*`, `/cursos/grau/*`) | `/cursos/cod/{codigo}` | `codigo` 3–5 dígitos |
| Disciplina | `/disciplinas` | `/disciplinas/id/{id}` **e** `/disciplinas/cod/{codigo}` | **duas rotas** (ver §6) |
| Projeto | `/projetos` | `/projetos/id/p{id}` | prefixo `p` |
| Servidor | `/servidores` + `/servidores/categoria/{docente,ta}` | `/servidores/id/{id}` | — |
| Unidade | `/unidades` | `/unidades/id/{id}` | hierárquica |
| Calendário | `wp.ufpel.edu.br/cra/calendarios-academicos/` | `…/calendario-academico-{ano}/` | satélite WordPress |

`robots.txt` libera tudo **exceto `/pesquisa`**. Não há `sitemap.xml`; o índice canônico é
`/sobre/mapa-do-site`.

---

## 3. Schema de campos por tipo (observado nas páginas de detalhe)

### 3.1 Cursos — ficha
`Nome do Curso`, `Nível / Grau`, `Modalidade`, `Turno`, `Código UFPel`, `Código e-MEC`,
`Unidade`, `Coordenador`, `Vagas e Formas de Ingresso`, `Criação e Reconhecimento`,
`Código CAPES`, `Programa` — **acordeões**: Contextualização, Objetivos, Perfil do Egresso,
Competências e habilidades, Organização Curricular, Metodologias, Avaliação, Integração com a
Pesquisa, Acompanhamento de Egressos, PPC, e a **matriz por semestre** (`1º Semestre`, `2º Semestre`…).

> **Meta de formatura (RQ-12)**: o número de semestres da matriz curricular está nos acordeões
> `Nº Semestre` — extraível de `/cursos/cod/{codigo}`.

### 3.2 Disciplinas — ficha
`Nome da Atividade`, `CÓDIGO`, `Carga Horária`, `Tipo de Atividade`, `Periodicidade`,
`Modalidade`, `Unidade responsável`, `CARGA HORÁRIA PRÁTICA/TEÓRICA/OBRIGATÓRIA/EXERCÍCIOS`,
`Professor responsável pela turma` — **acordeões**: Ementa, Objetivos, Conteúdo Programático,
Bibliografia.

### 3.3 Projetos — ficha
`Nome do Projeto`, `Ênfase`, `Data inicial - Data final`, `Unidade de Origem`,
`Coordenador Atual`, `Área CNPq`, `Resumo` — **acordeão**: `Objetivo Geral` (contém objetivos e
metas). **Equipe** vem como tabela (`Nome | CH Semanal | Data inicial | Data final`).

### 3.4 Servidores — ficha
`Nome do Servidor`, `Matrícula SIAPE`, `Categoria`, `Data de ingresso no serviço público/na
UFPel/no cargo`, `Cargo`, `Classe / Nível`, `Titulação`, `Lotação`, `Regime / Jornada`,
`Situação`, `Informações extraídas do Lattes`, `Função / Unidade`.

### 3.5 Unidades — ficha
`Nome da Unidade`, `Descrição`, `Código SIORG`, `SIGLA`, `Unidade Superior`, `Coordenador`,
`Assessor`, `Assistente`, `Chefe`, `Chefe Substituto`.

---

## 4. Relações observadas (arestas do grafo)

| Origem | Relação | Destino (padrão de link) |
|---|---|---|
| Curso | matriz | Disciplina (`/disciplinas/cod/{codigo}`) |
| Curso | oferta | Unidade (`/unidades/id/{id}`) |
| Curso | coordenação | Servidor (`/servidores/id/{id}`) |
| Disciplina | ministra | Servidor (`/servidores/id/{id}`) |
| Disciplina | responsável | Unidade (`/unidades/id/{id}`) |
| Projeto | origem | Unidade (`/unidades/id/{id}`) |
| Projeto | coordenador/equipe | Servidor (`/servidores/id/{id}`) |
| Servidor | lotação | Unidade (`/unidades/id/{id}`) |
| Unidade | superior | Unidade (`/unidades/id/{id}`) |

---

## 5. Descobertas críticas (impactam o planejamento)

1. **Disciplina tem duas chaves.** `/disciplinas/cod/{codigo}` (usada na matriz dos cursos; o
   scraper atual já usa) e `/disciplinas/id/{id}` (usada no índice `/disciplinas`). Ambas retornam
   200 sem redirect. O planejamento precisa de um **mapa `codigo ↔ id`** para o índice de
   Disciplinas (RQ-07) e para as páginas internas.
2. **Índices sem paginação de servidor.** DataTables renderiza só a 1ª página no DOM, mas o HTML
   bruto contém todos os itens → crawler usa HTTP (request API) e regex, não o DOM.
3. **Um mesmo nome de curso tem vários `codigo`** (ex.: Administração 4510/4520; Computação
   8102/7057; Filosofia/EaD por polo 18000–18019). O onboarding (RQ-01) precisa desambiguar por
   `codigo` + nível/grau/turno.
4. **Projetos: seções adicionais** (justificativa, metodologia, indicadores, financeiro) não
   apareceram como acordeões distintos na amostra de 15 — o `Objetivo Geral` concentra objetivos/
   metas e o Resumo vem na ficha. Necessário **checagem dirigida** em um projeto que tenha
   "financeiro" preenchido antes de fechar o contrato do `scraper-projetos`.
5. **Volume**: 14.043 entidades. Crawlear **todos os detalhes** (6.842 páginas, exceto os 7.186
   de disciplinas que serão on-demand) é inviável em uma sessão; o mapa de índices + schema + 75
   amostras de detalhe já cobre o "1:1" em nível de catálogo.

---

## 6. Artefatos gerados

| Artefato | Local (local, gitignored) |
|---|---|
| Listas completas de índice | `mapeamento/out/index/{cursos,disciplinas,projetos,servidores,unidades}.json` |
| Detalhe (amostra 15/tipo) | `mapeamento/out/pages/{kind}/{id}.json` |
| Nós visitados | `mapeamento/out/site-map.jsonl` |
| Schema por tipo | `mapeamento/out/schema.json` |
| Crawler + extrator | `mapeamento/crawl.ts`, `mapeamento/extract.ts` (versionados) |

---

## 7. Critérios de aceite da fase de mapeamento

- [x] `robots.txt` verificado (só `/pesquisa` bloqueado).
- [x] Índices de **todas** as entidades descobertos e persistidos em JSON (14.043 itens).
- [x] Padrões de URL documentados (incluindo a dupla chave de Disciplina).
- [x] Schema de campos por tipo documentado (§3).
- [x] Relações (arestas) documentadas (§4).
- [x] Exceções e descobertas críticas explicitadas (§5).
- [x] Subdomínios externos identificados (`ufpel.edu.br`, `cobalto`, `wp.ufpel.edu.br/cra`).

---

## 8. Open questions (para o planejamento final)

1. Disciplina: manter **ambas** as rotas no modelo (codigo + id) ou normalizar para `id` com
   `codigo` como alias?
2. Projetos: confirmar em um projeto com financeiro preenchido quais seções existem (justificativa,
   metodologia, indicadores, financeiro, equipe) antes de fixar o schema do `scraper-projetos`.
3. Servidores: 2.771 detalhes — crawlear todos no GC inicial ou só sob demanda (como disciplinas)?
4. Onde a base local do chat (RQ-05) será indexada (SQLite + graft/prowl + graphify) — schema final.
