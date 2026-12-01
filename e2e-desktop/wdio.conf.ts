// @ts-nocheck
// Harness de E2E no desktop via tauri-driver + WebdriverIO.
// Requer: tauri-driver, WebKitWebDriver (Linux) e um display (não roda headless).
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appBinary = path.resolve(__dirname, "../src-tauri/target/release/painel-ufpel");

export const config = {
  runner: "local",
  specs: ["./e2e-desktop/*.e2e.ts"],
  maxInstances: 1,
  capabilities: [
    {
      browserName: "wry",
      "tauri:options": { application: appBinary },
    },
  ],
  reporters: ["spec"],
  framework: "mocha",
  mochaOpts: { ui: "bdd", timeout: 60_000 },
  hostname: "127.0.0.1",
  port: 4444,
};
