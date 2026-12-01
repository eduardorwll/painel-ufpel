#!/usr/bin/env bash
# Indexa a base local e os arquivos do app para o chat de IA (D4):
# graft/prowl para código e graphify (obrigatório) para o grafo.
#
# Reutiliza a MESMA chave do OpenCode Go do app:
#   export OPENCODE_API_KEY="sua-chave"      # a mesma salva em Configurações
#   bash scripts/indexar-base.sh
#
# (o graphify usa o backend OpenAI-compatible do OpenCode Go:
#  OPENAI_BASE_URL=https://opencode.ai/zen/go/v1)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# Mesma credencial do OpenCode Go, exposta ao backend OpenAI do graphify.
if [ -n "${OPENCODE_API_KEY:-}" ] && [ -z "${OPENAI_API_KEY:-}" ]; then
  export OPENAI_API_KEY="$OPENCODE_API_KEY"
  export OPENAI_BASE_URL="${OPENAI_BASE_URL:-https://opencode.ai/zen/go/v1}"
  export OPENAI_MODEL="${OPENAI_MODEL:-kimi-k3}"
  echo "→ usando OpenCode Go (${OPENAI_BASE_URL}) como backend do graphify"
fi

echo "→ graft"
if command -v graft >/dev/null 2>&1; then graft build "$ROOT" || echo "graft: falhou"; else echo "graft indisponível"; fi

echo "→ graphify"
if command -v graphify >/dev/null 2>&1; then
  BACKEND="${GRAPHIFY_BACKEND:-}"
  if [ -z "$BACKEND" ] && [ -n "${OPENAI_API_KEY:-}" ]; then BACKEND="openai"; fi
  if [ -n "$BACKEND" ]; then
    graphify extract "$ROOT" --backend "$BACKEND" --out "$ROOT/graphify-out" || echo "graphify: falhou"
  else
    graphify extract "$ROOT" --out "$ROOT/graphify-out" || echo "graphify: falhou"
  fi
else
  echo "graphify indisponível"
fi

echo "→ prowl"
if command -v prowl >/dev/null 2>&1; then prowl init "$ROOT" || echo "prowl: falhou"; else echo "prowl indisponível"; fi

echo "base local indexada"
