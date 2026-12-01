#!/usr/bin/env bash
# Indexa a base local e os arquivos do app para o chat de IA (D4):
# graft/prowl para código e graphify (obrigatório) para o grafo.
#
# A chave do OpenCode Go é resolvida nesta ordem:
#   1) variável de ambiente OPENCODE_API_KEY
#   2) arquivos .env / .env.local na raiz (dev; gitignored)
#   3) keyring do SO — a MESMA entrada salva pelo app
#      (service "e-ufpel", user "ai-key-opencode-go")
#
# O graphify usa o backend OpenAI-compatible do OpenCode Go:
#   OPENAI_BASE_URL=https://opencode.ai/zen/go/v1
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# 1) .env / .env.local (dev)
if [ -z "${OPENCODE_API_KEY:-}" ] && [ -f "$ROOT/.env" ]; then
  set -a; . "$ROOT/.env"; set +a
fi
if [ -z "${OPENCODE_API_KEY:-}" ] && [ -f "$ROOT/.env.local" ]; then
  set -a; . "$ROOT/.env.local"; set +a
fi

# 2) keyring do SO — mesmo caminho configurado no app
if [ -z "${OPENCODE_API_KEY:-}" ] && [ -f "$ROOT/src-tauri/Cargo.toml" ] && command -v cargo >/dev/null 2>&1; then
  OPENCODE_API_KEY="$(cargo run --quiet --manifest-path "$ROOT/src-tauri/Cargo.toml" --bin export_key -- opencode-go 2>/dev/null || true)"
  if [ -n "$OPENCODE_API_KEY" ]; then
    echo "→ chave lida do keyring do app (ai-key-opencode-go)"
  fi
fi

if [ -z "${OPENCODE_API_KEY:-}" ]; then
  echo "aviso: chave do OpenCode Go não encontrada."
  echo "       configure em Configurações → Inteligência Artificial,"
  echo "       ou crie .env com OPENCODE_API_KEY=... (veja .env.example)."
fi

# Mesma credencial exposta ao backend OpenAI do graphify.
PROXY_PID=""
cleanup() { [ -n "$PROXY_PID" ] && kill "$PROXY_PID" 2>/dev/null || true; }
trap cleanup EXIT

if [ -n "${OPENCODE_API_KEY:-}" ] && [ -z "${OPENAI_API_KEY:-}" ]; then
  export OPENAI_API_KEY="$OPENCODE_API_KEY"
  if [ -z "${OPENAI_BASE_URL:-}" ]; then
    # O Go exige x-opencode-session; o proxy local injeta o header.
    PROXY_PORT="${PROXY_PORT:-8787}"
    OPENCODE_API_KEY="$OPENCODE_API_KEY" PROXY_PORT="$PROXY_PORT" \
      bun "$ROOT/scripts/opencode-proxy.ts" >/tmp/e-ufpel-proxy.log 2>&1 &
    PROXY_PID=$!
    READY=0
    for _ in $(seq 1 60); do
      if curl -sf "http://127.0.0.1:$PROXY_PORT/health" >/dev/null 2>&1; then READY=1; break; fi
      sleep 0.25
    done
    if [ "$READY" != "1" ]; then
      echo "aviso: proxy não subiu; veja /tmp/e-ufpel-proxy.log"
      tail -5 /tmp/e-ufpel-proxy.log 2>/dev/null || true
    fi
    export OPENAI_BASE_URL="http://127.0.0.1:$PROXY_PORT/v1"
  fi
  export OPENAI_MODEL="${OPENAI_MODEL:-qwen4-max}"
  echo "→ OpenCode Go (${OPENAI_BASE_URL}) como backend do graphify"
fi

echo "→ graft"
if command -v graft >/dev/null 2>&1; then graft build "$ROOT" || echo "graft: falhou"; else echo "graft indisponível"; fi

echo "→ graphify"
if command -v graphify >/dev/null 2>&1; then
  BACKEND="${GRAPHIFY_BACKEND:-}"
  if [ -z "$BACKEND" ] && [ -n "${OPENAI_API_KEY:-}" ]; then BACKEND="openai"; fi
  BUDGET_ARGS=()
  if [ -n "${GRAPHIFY_TOKEN_BUDGET:-}" ]; then
    BUDGET_ARGS=(--token-budget "$GRAPHIFY_TOKEN_BUDGET")
  fi
  if [ -n "$BACKEND" ]; then
    graphify extract "$ROOT" --backend "$BACKEND" "${BUDGET_ARGS[@]}" --out "$ROOT/graphify-out" || echo "graphify: falhou"
  else
    graphify extract "$ROOT" "${BUDGET_ARGS[@]}" --out "$ROOT/graphify-out" || echo "graphify: falhou"
  fi
else
  echo "graphify indisponível"
fi

echo "→ prowl"
if command -v prowl >/dev/null 2>&1; then prowl init "$ROOT" || echo "prowl: falhou"; else echo "prowl indisponível"; fi

echo "base local indexada"
