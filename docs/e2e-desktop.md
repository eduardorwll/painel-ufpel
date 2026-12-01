# E2E no desktop

O app desktop (Tauri + WebKitGTK) é testado de duas formas:

| Caminho | Comando | Precisa de | Status |
|---|---|---|---|
| **Gráfico (interativo)** | `bun run e2e:desktop:graphics` | Xvfb + xdotool + ImageMagick | ✅ funciona sem root |
| WebDriver (tauri-driver) | `bun run e2e:desktop` | `WebKitWebDriver` + display | ⚠️ bloqueado no Arch |

O E2E **web** continua no Playwright: `bun run e2e`.

---

## 1. E2E gráfico (Xvfb + xdotool) — funciona aqui

Sobe um display X virtual, o dev server e o binário de release; interage de
verdade (digita o nome no onboarding, pressiona Enter, clica nas abas) e valida
por screenshots com asserções de diferença de pixels.

```bash
# uma vez: extrai Xvfb, xdotool e xwininfo em .tools/ (sem root)
bun run e2e:desktop:tools

# gera o binário (o app carrega o dev server em :1420)
bun run tauri build --no-bundle

# roda o E2E gráfico
bun run e2e:desktop:graphics
```

O que ele valida:

1. **Onboarding** renderiza; nome digitado + `Enter` conclui (campo com `autoFocus`).
2. **Dashboard** aparece (Δ ≥ 20 000 px vs. onboarding).
3. **8 abas** da sidebar abrem: simulador, grade, configurações, notas, histórico,
   cockpit, ecossistema e dashboard (Δ ≥ 2 000 px entre cada).
4. **break-ui no desktop**: clica no toggle dev-only **Worst case** e confere que a
   Grade passa a exibir os dados extremos (Δ ≥ 5 000 px).

Perfil isolado (`XDG_DATA_HOME=/tmp/e-ufpel-e2e-profile`): o onboarding sempre
aparece e **nenhum dado do usuário é tocado**. Screenshots em
`test-results/desktop/` (12 PNGs, gitignored).

Saída real:

```
✓ dev server em :1420
✓ Xvfb :96 1440x1000
✓ janela 2097156
  geometria: 1280x860+0+0
→ onboarding (cores=1133)
→ dashboard (cores=2263)
  Δ(00-onboarding      → 01-dashboard      ) = 50131 px
  Δ(01-dashboard       → 02-simulador      ) = 37781 px
  Δ(02-simulador       → 03-grade          ) = 63026 px
  ...
→ worst case na Grade (cores=2652)
  Δ(03-grade           → 11-worst-grade    ) = 5628 px
✓ E2E gráfico do desktop OK — 12 screenshots
```

### Por que não WebDriver aqui?
O `tauri-driver` precisa do `WebKitWebDriver`, que **não é distribuído** pelo
pacote `webkit2gtk-4.1` do Arch (2.54.3) — verificado baixando o pacote oficial
do mirror. Compilar o WebKit com `-DENABLE_WEBDRIVER=ON` é inviável no dia a dia.

Para usar o WebDriver de verdade, você precisa de um dos dois:
- uma distro/pacote que traga `WebKitWebDriver` (ex.: Ubuntu `webkit2gtk-driver`), ou
- compilar o WebKitGTK com WebDriver habilitado.

Com isso, `tauri-driver` + `bun run e2e:desktop` funcionam (harness em
`e2e-desktop/`).

---

## 2. Harness WebDriver (para quando o driver existir)

Pré-requisitos: `cargo install tauri-driver --locked`, `WebKitWebDriver` no `PATH`
(Linux) ou `msedgedriver` (Windows), e um display.

```bash
bun run tauri build --no-bundle
tauri-driver --port 4444      # terminal 1
bun run e2e:desktop           # terminal 2
```

O binário esperado é `src-tauri/target/release/painel-ufpel` (ajuste em
`e2e-desktop/wdio.conf.ts` se necessário).

## CI
O workflow `ci.yml` roda o E2E web (Playwright) e os testes unitários. O E2E
gráfico do desktop depende de Xvfb/xdotool/binário nativo e pode ser adicionado
num job separado (`workflow_dispatch`) com `xvfb-run`.
