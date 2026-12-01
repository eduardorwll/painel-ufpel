# E2E no desktop (tauri-driver)

Os testes E2E do **web** rodam com Playwright (`bun run e2e`). Os testes do
**app desktop** usam `tauri-driver` + WebdriverIO e exigem um ambiente gráfico.

## Pré-requisitos
- `tauri-driver` instalado: `cargo install tauri-driver --locked`
- **Linux:** `WebKitWebDriver` (vem com o `webkit2gtk`) no `PATH`
- **Windows:** `msedgedriver` correspondente à versão do WebView2
- Um **display** (não roda headless)

## Instalar as dependências do WebdriverIO
```bash
bun add -d @wdio/cli @wdio/local-runner @wdio/mocha-framework @wdio/spec-reporter webdriverio
```

## Rodar
1. Gere o binário de release: `bun run tauri build --no-bundle`
2. Suba o driver: `tauri-driver --port 4444`
3. Em outro terminal: `bun run e2e:desktop`

> O binário esperado é `src-tauri/target/release/painel-ufpel` (ajuste em
> `e2e-desktop/wdio.conf.ts` se necessário).

## CI
O workflow `ci.yml` roda apenas o E2E web (Playwright). O E2E desktop pode ser
adicionado a um runner com display (ex.: `xvfb-run`) numa etapa separada.
