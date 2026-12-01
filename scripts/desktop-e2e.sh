#!/usr/bin/env bash
# E2E gráfico do app desktop (Tauri/WebKitGTK) — sem WebKitWebDriver.
#
# Sobe um display X virtual (Xvfb), o dev server (Vite) e o binário de release,
# então interage de verdade (xdotool) e valida por screenshots:
#   onboarding → Dashboard → abas → toggle "Worst case" (break-ui) na Grade.
#
# Pré-requisitos: Xvfb, xdotool, xwininfo, ImageMagick (import/compare/identify).
# Sem root: bash scripts/fetch-e2e-tools.sh  (extrai tudo em .tools/)
#
# Uso: bash scripts/desktop-e2e.sh
#   KEEP=1        mantém as screenshots e o perfil em /tmp
#   OUTDIR=...    diretório das screenshots (default: test-results/desktop)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUTDIR="${OUTDIR:-$ROOT/test-results/desktop}"
BIN="${APP_BIN:-$ROOT/src-tauri/target/release/painel-ufpel}"
PORT="${PORT:-1420}"
DISP="${DISPLAY_NUM:-96}"
SCREEN_W="${SCREEN_W:-1440}"
SCREEN_H="${SCREEN_H:-1000}"
PROFILE="${PROFILE:-/tmp/e-ufpel-e2e-profile}"

export PATH="$ROOT/.tools/bin:$PATH"
export LD_LIBRARY_PATH="$ROOT/.tools/lib:${LD_LIBRARY_PATH:-}"

for b in Xvfb xdotool xwininfo import compare identify; do
  command -v "$b" >/dev/null || {
    echo "faltando: $b — rode: bash scripts/fetch-e2e-tools.sh" >&2
    exit 1
  }
done
[ -x "$BIN" ] || {
  echo "binário ausente: $BIN" >&2
  echo "rode: bun run tauri build --no-bundle  (ou: cd src-tauri && cargo build --release)" >&2
  exit 1
}

rm -rf "$OUTDIR"; mkdir -p "$OUTDIR"
# Perfil isolado: onboarding sempre aparece e os dados do usuário não são tocados.
rm -rf "$PROFILE"; mkdir -p "$PROFILE"/{data,cache,config,runtime}
chmod 700 "$PROFILE/runtime"
export XDG_DATA_HOME="$PROFILE/data"
export XDG_CACHE_HOME="$PROFILE/cache"
export XDG_CONFIG_HOME="$PROFILE/config"
export XDG_RUNTIME_DIR="$PROFILE/runtime"

cleanup() {
  [ -n "${APP_PID:-}" ] && kill "$APP_PID" 2>/dev/null || true
  [ -n "${XVFB_PID:-}" ] && kill "$XVFB_PID" 2>/dev/null || true
  [ -n "${VITE_PID:-}" ] && kill "$VITE_PID" 2>/dev/null || true
}
trap cleanup EXIT

# --- 1. dev server -----------------------------------------------------------
if ! curl -sf "http://localhost:$PORT" >/dev/null 2>&1; then
  ( cd "$ROOT" && bun run dev >/tmp/e-ufpel-e2e-vite.log 2>&1 & echo $! >/tmp/e-ufpel-e2e-vite.pid )
  VITE_PID="$(cat /tmp/e-ufpel-e2e-vite.pid)"
  for _ in $(seq 1 80); do
    curl -sf "http://localhost:$PORT" >/dev/null 2>&1 && break
    sleep 0.5
  done
fi
curl -sf "http://localhost:$PORT" >/dev/null 2>&1 || { echo "dev server não respondeu" >&2; exit 1; }
echo "✓ dev server em :$PORT"

# --- 2. display virtual ------------------------------------------------------
Xvfb ":$DISP" -screen 0 "${SCREEN_W}x${SCREEN_H}x24" -nolisten tcp >/tmp/e-ufpel-e2e-xvfb.log 2>&1 &
XVFB_PID=$!
sleep 2
export DISPLAY=":$DISP"
export LIBGL_ALWAYS_SOFTWARE=1
export WEBKIT_DISABLE_COMPOSITING_MODE=1
export WEBKIT_DISABLE_DMABUF_RENDERER=1
export GDK_BACKEND=x11
echo "✓ Xvfb :$DISP ${SCREEN_W}x${SCREEN_H}"

# --- 3. app ------------------------------------------------------------------
"$BIN" >/tmp/e-ufpel-e2e-app.log 2>&1 &
APP_PID=$!
WID=""
for _ in $(seq 1 60); do
  WID="$(xdotool search --onlyvisible --name 'e-UFPEL' 2>/dev/null | head -1 || true)"
  [ -n "$WID" ] && break
  sleep 0.5
done
[ -n "$WID" ] || { echo "janela não apareceu" >&2; tail -20 /tmp/e-ufpel-e2e-app.log >&2; exit 1; }
sleep 3
xdotool windowfocus --sync "$WID" 2>/dev/null || true
echo "✓ janela $WID"

eval "$(xdotool getwindowgeometry --shell "$WID")"
WIN_W="$WIDTH"; WIN_H="$HEIGHT"
echo "  geometria: ${WIN_W}x${WIN_H}+${X}+${Y}"

FAILS=0
shot() { import -window root "$OUTDIR/$1.png"; }
colors() { identify -format '%k' "$OUTDIR/$1.png"; }
diff_ae() { compare -metric AE "$OUTDIR/$1.png" "$OUTDIR/$2.png" null: 2>&1 | awk '{print int($1)}' || true; }

expect_change() { # expect_change <antes> <depois> <min> <rótulo>
  local ae; ae="$(diff_ae "$1" "$2")"
  printf '  Δ(%-18s → %-18s) = %s px\n' "$1" "$2" "$ae"
  if [ "${ae:-0}" -lt "$3" ]; then
    echo "  ✗ FALHA: $4 (esperado ≥ $3 px de diferença)" >&2
    FAILS=$((FAILS + 1))
  fi
}
click() { xdotool mousemove --window "$WID" "$1" "$2" click 1; }

# --- 4. onboarding (campo Nome com autofocus; Enter conclui) -----------------
shot 00-onboarding
ONB_COLORS="$(colors 00-onboarding)"
echo "→ onboarding (cores=$ONB_COLORS)"
[ "$ONB_COLORS" -ge 100 ] || { echo "  ✗ onboarding não renderizou" >&2; FAILS=$((FAILS + 1)); }

xdotool type --delay 30 "Estudante E2E"
sleep 0.3
xdotool key Return
sleep 3
shot 01-dashboard
echo "→ dashboard (cores=$(colors 01-dashboard))"
expect_change 00-onboarding 01-dashboard 20000 "onboarding não concluiu"

# --- 5. navegação pelas abas (sidebar) ---------------------------------------
# y dos itens: Dashboard 118, Simulador 158, Grade 198, Configurações 238,
#              Notas 278, Histórico 318, Cockpit 358, Ecossistema 398.
prev="01-dashboard"
idx=2
for spec in "simulador:158" "grade:198" "configuracoes:238" "notas:278" \
            "historico:318" "cockpit:358" "ecossistema:398" "dashboard:118"; do
  name="${spec%%:*}"; y="${spec##*:}"
  click 120 "$y"
  sleep 1.8
  file="$(printf '%02d-%s' "$idx" "$name")"
  shot "$file"
  echo "→ aba $name (cores=$(colors "$file"))"
  expect_change "$prev" "$file" 2000 "aba $name não abriu"
  prev="$file"; idx=$((idx + 1))
done

# --- 6. break-ui no desktop: toggle "Worst case" (dev-only) ------------------
# Toggle fixo no rodapé central (bottom-3).
click $((WIN_W / 2)) $((WIN_H - 28))
sleep 4
shot 10-worst-dashboard
click 120 198   # Grade com dados worst-case
sleep 2
shot 11-worst-grade
echo "→ worst case na Grade (cores=$(colors 11-worst-grade))"
expect_change 03-grade 11-worst-grade 5000 "toggle Worst case não aplicou os dados"

# --- 7. resultado ------------------------------------------------------------
echo
if [ "$FAILS" -gt 0 ]; then
  echo "✗ $FAILS falha(s). Screenshots em $OUTDIR" >&2
  tail -15 /tmp/e-ufpel-e2e-app.log >&2 || true
  exit 2
fi
echo "✓ E2E gráfico do desktop OK — $(ls "$OUTDIR"/*.png | wc -l) screenshots em $OUTDIR"
