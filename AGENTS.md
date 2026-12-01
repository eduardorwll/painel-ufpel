# AGENTS.md — Painel UFPel (contexto obrigatório do projeto)

> Contrato de contexto para **qualquer agente** que trabalhe neste repositório.
> Leia antes de explorar código, e siga a ordem de ferramentas abaixo.

---

## 1. Ferramentas de contexto obrigatórias (nesta ordem)

Use o grafo antes de `grep -rn` ou leitura cega de arquivos. Ambos estão instalados globalmente.

### 1.1 `graft` — grafo de código (markdown + wiring graph)
- **Localização:** `~/.local/bin/graft` (v0.30.1, `npm i -g @nanonets/graft`).
- **Regra:** para *localizar/entender* código, chame graft primeiro; `grep`/`read` só depois.
- Comandos (estruturais, sem chave):
  - `graft map [dir]` — orientação de repo desconhecido.
  - `graft ask "<pergunta>" [dir] --source` — localizar + entender (retorna `file:line`).
  - `graft grep "<padrão>" [dir]` — busca exaustiva agrupada por símbolo.
  - `graft skeleton <arquivo> [dir]` — superfície da API de um arquivo (~200 tokens).
  - `graft callers <símbolo> [dir] [--direction out] [--depth N|all]` — raio de impacto antes de refatorar/renomear.
  - `graft build [dir]` / `graft check [dir]` — ciclo de vida (as ferramentas de consulta fazem auto-refresh).
- Ao usar qualquer ferramenta graft, feche a resposta com a linha de economia:
  `🌱 graft saved ~N tokens this turn (M calls)`.

### 1.2 `graphify` — knowledge graph via Tree-sitter (AST)
- **Localização:** `~/.local/bin/graphify` (v0.9.124, `uv tool install graphifyy`).
- **Regra:** gerar o grafo uma vez e consultar antes de reler arquivos.
- Comandos:
  - `graphify extract . --out .` — gera `graphify-out/{graph.json,graph.html,GRAPH_REPORT.md}`.
  - `graphify update .` — atualiza após mudanças grandes.
  - `graphify query "<pergunta>"` / `graphify explain "X"` / `graphify path "A" "B"` — consultas.
- Registre a skill (opcional): `graphify install --platform opencode`.

### 1.3 `prowl` — complementar
- `~/.bin/prowl` também está disponível (índice local citado). Use como alternativa; graft/graphify têm prioridade neste repo.

---

## 2. Decisões de engenharia travadas (não renegociar sem o dono)

| Decisão | Valor |
|---|---|
| Stack frontend | React + TypeScript + Vite + Tailwind + shadcn/ui |
| Gerenciador | bun |
| Shell desktop | Tauri 2.x (Rust) |
| Animações | **Framer Motion** |
| Export calendário | **OAuth Google Calendar API** (não apenas .ics) |
| IA do Cockpit | providers **opencode go** (padrão `opencode-go/deepseek-v4-pro`, 24 modelos) e **Gemini API** (`v1beta/models`), cada um com seletor em cascata; chaves no **keyring do SO** |
| Segredos (chave IA + refresh token Google) | **keyring do SO** (padrão de mercado: `keyring` crate → Secret Service/Keychain/Credential Manager); nunca em SQLite/repo/plaintext |
| Calendário acadêmico | índice dinâmico de anos; MVP fixa 2026 |
| Turmas de outros cursos | liberar qualquer turma; optativas de outros cursos com visualização dedicada no produto final |
| Nome do produto | **e-UFPEL** (isótipo próprio simplificado + fonte display Chakra Petch) |

---

## 3. Regras do Sandbox (resumo vinculante)

- **Tríade:** Plan-First → Why-First → Review-Before-Done.
- **TDD obrigatório:** Red → Green → Refactor (`safe-refactor`).
- **UI craft:** `design-taste-frontend` + `impeccable` + `emil-design-eng`/`animate` + `break-ui`.
- **Economia de tokens:** graft/graphify/prowl primeiro; subagentes retornam formato compacto.
- **Plano vivo:** `plan.md` (spec+plano) e `todo.md` (checklist) são a fonte da verdade.
