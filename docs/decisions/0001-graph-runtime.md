# ADR-001: grafo do graphify empacotado (não em runtime)

## Status
Aceito

## Data
2026-12-01

## Contexto
O requisito RQ-05 pede que a base local do chat seja indexada com **graft + prowl** e que o
**graphify seja obrigatório** para a IA do app. Rodar essas ferramentas **em runtime** dentro do
app é inviável:

- `graphify` é uma CLI Python externa, exige um backend LLM (custo e latência por pergunta) e
  não é embarcável no binário Tauri.
- `prowl` exige TTY/painel e não é um serviço.
- O app já tem um índice **SQLite** (`chat_index`) com atualização automática por versão
  (`ensure_fresh`), que cobre busca textual/local.

Ao mesmo tempo, o grafo agrega valor: relações entre disciplinas/professores/projetos/unidades e
comunidades ajudam a IA a responder com contexto estrutural.

## Decisão
Gerar o grafo **em desenvolvimento/CI** e **empacotar** o `graph.json` como asset read-only do app:

1. `scripts/indexar-base.sh` roda `graphify extract` (OpenCode Go via proxy) e
   `scripts/empacotar-grafo.sh` copia o `graph.json` para `src-tauri/assets/graph.json`.
2. O app carrega o grafo preguiçosamente em memória e expõe `chat_graph_status`/`chat_graph_query`.
3. `chat_ask` enriquece o prompt com o índice SQLite **e** com os vizinhos (1 hop) dos nós
   casados no grafo.
4. `graft` continua sendo ferramenta de navegação de código (dev); `prowl` é opcional.
5. **Nenhuma CLI é executada em runtime.** O botão "Reindexar base" nas Configurações reindexa o
   SQLite e recarrega o grafo empacotado.

## Alternativas consideradas

### Rodar graphify em runtime
- Prós: grafo sempre fresco.
- Contras: CLI externa, custo/latência de LLM por pergunta, dependência de Python no usuário.
- Rejeitado: torna a resposta do chat dependente de uma extração de minutos.

### Ignorar o grafo e usar só o SQLite
- Prós: simples, sem asset.
- Contras: não cumpre a intenção do RQ-05 (contexto relacional).
- Rejeitado: perde a navegação estrutural que o requisito pede.

### Embarcar os cards do graft
- Prós: já gerados.
- Contras: são resumos por arquivo, não um grafo consultável com arestas/comunidades.
- Rejeitado: não responde "quem se relaciona com X".

## Consequências
- O grafo fica **estático por release**; precisa ser regenerado no CI/release e versionado.
- Bundle cresce ~1 MB (`graph.json`); aceitável para desktop.
- Zero custo de LLM em runtime para o grafo.
- O `chat_index` continua sendo atualizado automaticamente a cada scrape (versão → `ensure_fresh`),
  então o grafo e o SQLite têm ciclos de vida diferentes — documentado no plano (E1–E3).
- Testes: loader com fixture pequena + função pura de enriquecimento de prompt.
