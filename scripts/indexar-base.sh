#!/usr/bin/env bash
# Indexa a base local e os arquivos do app para o chat de IA (D4):
# graft/prowl para código e graphify (obrigatório) para o grafo.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "→ graft"
if command -v graft >/dev/null 2>&1; then graft build "$ROOT" || echo "graft: falhou"; else echo "graft indisponível"; fi

echo "→ graphify"
if command -v graphify >/dev/null 2>&1; then graphify extract "$ROOT" --out "$ROOT/graphify-out" || echo "graphify: falhou"; else echo "graphify indisponível"; fi

echo "→ prowl"
if command -v prowl >/dev/null 2>&1; then prowl init "$ROOT" || echo "prowl: falhou"; else echo "prowl indisponível"; fi

echo "base local indexada"
