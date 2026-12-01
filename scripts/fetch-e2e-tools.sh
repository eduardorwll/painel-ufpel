#!/usr/bin/env bash
# Baixa (sem root) os binários necessários para o E2E gráfico do desktop:
#   Xvfb (display virtual), xdotool (cliques/teclado) e xwininfo (inspeção).
# Os pacotes oficiais do Arch são extraídos em .tools/ (gitignored).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${DEST:-$ROOT/.tools}"
MIRROR="${MIRROR:-https://geo.mirror.pkgbuild.com}"
PKGS=(xorg-server-xvfb xdotool xorg-xwininfo)

mkdir -p "$DEST/bin" "$DEST/lib" "$DEST/tmp"
command -v curl >/dev/null || { echo "curl é necessário" >&2; exit 1; }
command -v python3 >/dev/null || { echo "python3 é necessário" >&2; exit 1; }

for pkg in "${PKGS[@]}"; do
  meta="$(curl -sf "https://archlinux.org/packages/extra/x86_64/$pkg/json/")" || {
    echo "aviso: $pkg não encontrado no repo extra (pulando)" >&2
    continue
  }
  file="$(printf '%s' "$meta" | python3 -c 'import sys,json;print(json.load(sys.stdin)["filename"])')"
  echo "→ $pkg ($file)"
  curl -sfL -o "$DEST/tmp/$pkg.pkg.tar.zst" "$MIRROR/extra/os/x86_64/$file"
  tar --zstd -xf "$DEST/tmp/$pkg.pkg.tar.zst" -C "$DEST/tmp" usr/bin usr/lib 2>/dev/null || true
done

[ -d "$DEST/tmp/usr/bin" ] && cp -a "$DEST/tmp/usr/bin/." "$DEST/bin/"
[ -d "$DEST/tmp/usr/lib" ] && cp -a "$DEST/tmp/usr/lib/." "$DEST/lib/" 2>/dev/null || true

for b in Xvfb xdotool xwininfo; do
  if [ -x "$DEST/bin/$b" ]; then echo "✓ $b"; else echo "✗ $b (não extraído)" >&2; fi
done
echo
echo "Use com:"
echo "  PATH=\"$DEST/bin:\$PATH\" LD_LIBRARY_PATH=\"$DEST/lib:\${LD_LIBRARY_PATH:-}\" bash scripts/desktop-e2e.sh"
