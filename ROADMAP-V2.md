# Roadmap de Ajustes — e-UFPEL v2 (pós-testes)

> Base: retorno dos testes T1–T31. Prioridades: **P0** = crítico · **P1** = alto · **P2** = médio.

---

## WS1 · Scraper do portal (P0 — raiz de T4, T17, T25, T15-datas)

Hoje só a matriz vem do portal; professores, horários, ementa, objetivos, bibliografia e
conteúdo programático **não** são extraídos (faltam na disciplina) e as turmas usam
"Prof. Exemplo".

- **Estudar layouts** (documentar, antes de codar): página de disciplina
  (`/disciplinas/cod/{codigo}` — ementa/objetivos/conteúdo/bibliografia/turmas multi-curso),
  página de professor (`/servidores/id/{id}`) e os **últimos 4 calendários** da CRA
  (`/calendarios-academicos/`).
- **Disciplina**: extrair ementa, objetivos, conteúdo programático, bibliografia (básica/complementar)
  e **turmas com horário + professores reais** (com o id do servidor).
- **Calendário**: extrair `Último dia letivo de YYYY/S.` (fim), `INÍCIO: semestre`, recessos,
  feriados, início dos exames e dias facultativos — alimentar o export `.ics` (EXDATE correto).
- **Fallback por IA** (opencode go / Gemini) quando o parsing determinístico falhar
  (mesmo mecanismo do Cockpit).
- **Origem visível**: link da página de origem em cada dado scrapeado.

## WS2 · Central de Configurações (P1)

- Nova aba **Configurações** unindo **Perfil + IA + aparência** (e remove o seletor de IA do Cockpit).
- IA: provider/modelo/API key com **mascaramento após salvar**; URLs corretas
  (opencode go `/api/experimental/generate/text`; Gemini `generateContent`); erros **humanizados**.
- Aparência: paleta **UFPel**, fundo **off-white**, mais contraste em pills/células.

## WS3 · Notas + Histórico acadêmico (P0)

- Notas apenas das disciplinas **matriculadas** (grade oficial do semestre).
- Input numérico **sem setinhas** + botões de preset + botão **"Calcular"** com **mini-relatório**.
- **Tabela de histórico** de grades por semestre (BD) e **auto-avanço** do semestre quando o
  período de exames termina / recesso de fim de ano inicia (segundo o calendário).
- Nova aba **Histórico** (consultar por semestre).

## WS4 · Simulador de rematrícula + grades por semestre (P1)

- Renomear **"Matriz Curricular" → "Simulador de rematrícula"**.
- Calendário simulado com **"Salvar como grade oficial"**.
- **Salvar grade por semestre**; histórico específico por semestre; a **última versão salva** é a vigente;
  semestres passados editáveis com **dupla confirmação**.

## WS5 · Grade: drag & drop, conflitos e export (P0)

- **Drag**: pill não pode sumir atrás do calendário (z-index) e precisa de **drop zone clara/snap**.
- **Pré-requisito** visível e claro (T13).
- **Conflitos**: garantir exemplos reais na amostra + teste.
- **Export `.ics`**: diálogo de **destino** (Tauri dialog) + datas corretas do calendário
  (fim = `Último dia letivo`) + recessos/feriados/exames/facultativos.

## WS6 · UI/UX (P1)

- **Flexbox** no layout (app e web).
- Sidebar colapsada com **ícones centralizados** (sem margem maior à direita).
- **Welcome/onboarding** (nome, curso, semestre) — modular.
- **"Outros cursos"** como subjanela/contexto (hoje solta); reorganizar o Ecossistema.

## WS7 · Testes (P0)

- Testes de unidade de **carga/creditos** (T16) e do parser (fixtures).
- **E2E** de todos os fluxos (Playwright no web; avaliar tauri-driver para desktop).

## WS8 · Build/CI (P1)

- **Windows** validado via GitHub Actions (sem máquina local).
- CI de testes já existe; adicionar E2E.

---

## Mapa bug → fix

| Teste | Problema | Frente |
|---|---|---|
| T1 | ícones da sidebar descentralizados ao colapsar | WS6 |
| T2 | seletores de +/- nas notas | WS3 |
| T4/T17/T25 | dados da disciplina/professor não extraídos | WS1 |
| T10 | drag some atrás do calendário, sem snap | WS5 |
| T13 | pré-requisito invisível | WS5 |
| T15 | .ics: destino + data final + recessos/feriados/exames | WS5 + WS1 |
| T16 | sem teste de carga/creditos | WS7 |
| T18 | notas: setinhas, sem relatório, sem histórico | WS3 |
| T19 | meta fixa; modular p/ onboarding | WS6 |
| T23 | URL da IA errada; sem feedback; sem máscara da chave | WS2 |
| T24 | pill "IA" desnecessária | WS2 |
| T25 | scraping modular + origem visível | WS1 |
| T26 | "Outros cursos" sem contexto | WS6 |
| T29 | flexbox | WS6 |
| T30 | paleta UFPel + off-white + contraste | WS2 |
| T31 | clareza de acessibilidade | WS6 |

---

## Decisões confirmadas

1. **Configurações** — aba única (Perfil + IA + aparência); Cockpit só métricas + botão "gerar insights".
2. **Notas** — listar **só** as disciplinas da **grade oficial** do semestre.
3. **Semestre** — **arquivar e avançar automaticamente** quando o calendário indicar fim dos exames/recesso.
4. **Grades** — "Simulador de rematrícula" → **Salvar como grade oficial** por semestre → **Histórico** (grades + notas); a última versão salva é a vigente; semestres passados editáveis com dupla confirmação.
5. **Onboarding** — tela de boas-vindas no primeiro uso (nome + curso + semestre).
6. **Drag** — disciplina cai **pela turma escolhida**, com drop zone clara (sem escolher horário pelo local).
7. **Paleta** — **aproximação** (azul institucional) por ora; ajustável.
8. **Scraping** — determinístico + **fallback por IA**.
9. **Endpoints IA** — opencode go: `https://opencode.ai/api/experimental/generate/text` (Bearer); Gemini: **verificar** `/v1beta/interactions` (ou `:generateContent`).
10. **E2E** — **Playwright (web)** + **tauri-driver (desktop)**.
