#!/usr/bin/env bash
# Copia o graph.json gerado pelo graphify para o asset do app (dev/CI).
# Uso: bash scripts/empacotar-grafo.sh [caminho-do-graph.json]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${1:-$ROOT/graphify-out/graphify-out/graph.json}"
DEST="$ROOT/src-tauri/assets/graph.json"

if [ ! -f "$SRC" ]; then
  echo "grafo não encontrado: $SRC (rode: bash scripts/indexar-base.sh)" >&2
  exit 1
fi
mkdir -p "$(dirname "$DEST")"
cp "$SRC" "$DEST"
echo "grafo empacotado em $DEST ($(du -h "$DEST" | cut -f1))"
