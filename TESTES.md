# Testes — e-UFPEL v0.1.2

> Baixe os instaladores em https://github.com/eduardorwll/painel-ufpel/releases/latest
> (Linux `.deb`/`.AppImage`, Windows `.exe`).

## Como responder
Responda no chat, por ID, neste formato:
- `T1 ok` (funcionou)
- `T4 falhou: <o que aconteceu + print/erro>`
- `T5 ok (Linux) / falhou (Windows): ...` (quando for específico de SO)

Anote também **SO** e, se possível, **print** dos erros.

---

## A. Instalação e abertura
- **T1** Instalar e abrir o app (Linux e/ou Windows) → abre com a marca **e-UFPEL** e a sidebar.
- **T2** Fechar e reabrir o app → **tema, semestre, grade e notas persistem**.
- **T3** (Multiplataforma) Instalar em **Linux** e em **Windows** → reporte se algum falha.

## B. Dados do portal
- **T4** Dashboard → **"Atualizar do portal"** → busca matriz/turmas reais (ou erro claro).
- **T5** Abrir **Matriz Curricular** → exibe **1º ao 8º semestre** + **Optativas** + **Complementares**.
- **T6** Digitar na busca da matriz (nome/código) → lista filtra corretamente.

## C. Matriz e turmas
- **T7** Clicar numa disciplina → o **painel de turmas desliza** (slide-down) com horário/professor/vagas.
- **T8** **Adicionar turma** inclui na grade; **Remover** tira.
- **T9** Disciplina com 2+ turmas → escolher **outra turma** muda o horário na grade.

## D. Grade
- **T10** **Arrastar a pill inteira** (não só o grip) para a grade → funciona.
- **T11** Menu da grade separado por **1º…8º / Optativas / Complementares**.
- **T12** Colocar 2 turmas no mesmo horário → **conflito bloqueante** destacado + lista.
- **T13** Adicionar disciplina com **pré-requisito pendente** → aviso `PRE_REQ`.
- **T14** Em **Minha grade**, trocar a turma → bloco se reposiciona e conflitos recalculam.
- **T15** **Exportar .ics** → importa num calendário com **eventos recorrentes** e **recessos** (`EXDATE`).
- **T16** Conferir “créditos” e “h/semana” no topo da grade batem com as disciplinas.

## E. Disciplina
- **T17** Abrir página da disciplina → **ementa, objetivos, bibliografia** e **turmas com lotação**.

## F. Notas
- **T18** Nota `7` → **aprovado**; `6` sem exame → **exame** (mostra nota mínima);
  `4 + 6` no exame → **aprovado**; `4 + 5` → **reprovado**.

## G. Perfil, persistência e backup
- **T19** Sliders **semestre atual** e **meta** vão só até **8**; **não existe** “carga máxima”.
- **T20** **Exportar backup** (JSON) → **Importar backup** → dados restaurados.
- **T21** **Redefinir** → limpa perfil/notas/grade.

## H. Cockpit e IA
- **T22** **Cockpit** → insights **determinísticos** aparecem sem configurar IA.
- **T23** Ligar **IA** → provider/modelo/base URL/chave → **"Gerar insights com IA"** retorna texto
  (ou erro claro se faltar chave/provider).
- **T24** Com IA **desligada** → volta ao modo determinístico (sem erro).

## I. Ecossistema
- **T25** **Ecossistema → Professores** → selecionar um professor → carrega do portal
  (formação, áreas, Lattes, projetos, disciplinas) no **desktop**.
- **T26** **Projetos** (agrupados por Pesquisa/Extensão/Ensino) e **Outros cursos**
  (matrizes de Eng. de Computação/Materiais).

## J. OAuth Google Calendar
- **T27** Grade → **Google Calendar** → salvar **Client ID/Secret** → **Conectar** →
  consentimento no navegador → status **“conectado”**.
- **T28** **Enviar grade para o Google** → eventos **recorrentes** criados no calendário.

## K. Responsivo, acessibilidade e offline
- **T29** (Web) `bun run dev` em **1440/768/390px** → layout não quebra; sidebar colapsa em telas estreitas.
  (No desktop a janela mínima é 1024px.)
- **T30** Alternar **tema claro/escuro** → **selects legíveis**; fonte **Chakra Petch** carrega **offline**.
- **T31** Navegação por **teclado** → **foco visível**; com “reduzir movimento” do SO as animações suavizam.

---

## Observações
- **T4/T25** dependem de rede (portal). Se falhar, anexe a mensagem de erro.
- **T27/T28** dependem de credenciais OAuth válidas (e o app publicado para token não expirar em 7 dias).
- **T23** depende de chave real do provider (opencode go ou Gemini).
