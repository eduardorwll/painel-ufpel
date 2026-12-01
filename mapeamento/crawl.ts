// Crawler de mapeamento 1:1 do Portal Institucional UFPel.
//
// Uso:
//   bun mapeamento/crawl.ts --sample 15       # listas completas + 15 páginas de detalhe por tipo
//   bun mapeamento/crawl.ts --full            # varredura completa de detalhe (checkpoint)
//   bun mapeamento/crawl.ts --kinds cursos,projetos
//
// Artefatos (mapeamento/out/ — gitignored):
//   index/{kind}.json        lista completa de entidades (id + colunas do índice)
//   pages/{kind}/{id}.json   conteúdo limpo por página de detalhe
//   site-map.jsonl           nó por página visitada
//   schema.json              campos (ficha) e acordeões observados por tipo
//   report.md                resumo
import { chromium } from "@playwright/test";
import { extractPage } from "./extract";
import { existsSync, mkdirSync, appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = "https://institucional.ufpel.edu.br";
const OUT = join(import.meta.dir, "out");

const KINDS = {
  cursos: { index: "/cursos", link: "/cursos/cod/" },
  disciplinas: { index: "/disciplinas", link: "/disciplinas/id/" },
  projetos: { index: "/projetos", link: "/projetos/id/" },
  servidores: { index: "/servidores", link: "/servidores/id/" },
  unidades: { index: "/unidades", link: "/unidades/id/" },
} as const;
type Kind = keyof typeof KINDS;

function arg(name: string, fallback = ""): string {
  const i = process.argv.indexOf(name);
  return i >= 0 ? (process.argv[i + 1] ?? fallback) : fallback;
}
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
const strip = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Extrai a lista de entidades do índice (HTML bruto, sem DataTables). */
function parseIndexList(html: string, prefix: string): { id: string; cells: string[] }[] {
  const out: { id: string; cells: string[] }[] = [];
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  for (const rm of html.matchAll(rowRe)) {
    const row = rm[1];
    const m = row.match(new RegExp(`href="${esc(prefix)}([^"]+)"`));
    if (!m) continue;
    const cells = [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => strip(c[1]));
    if (cells.length) out.push({ id: m[1].split("/")[0], cells });
  }
  return out;
}

async function main() {
  const sample = Number(arg("--sample", "15"));
  const full = process.argv.includes("--full");
  const kindsArg = arg("--kinds", "");
  const kinds = (kindsArg ? kindsArg.split(",") : Object.keys(KINDS)) as Kind[];

  mkdirSync(OUT, { recursive: true });
  const schema: Record<string, { ficha: string[]; accordions: string[] }> = {};
  const indexSummary: Record<string, number> = {};

  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ userAgent: "e-UFPEL-map/0.2 (+painel-ufpel)" });
  const page = await ctx.newPage();

  for (const kind of kinds) {
    const cfg = KINDS[kind];
    const resp = await ctx.request.get(BASE + cfg.index);
    const html = (await resp.text()) || "";

    // 1) Lista completa do índice.
    const list = parseIndexList(html, cfg.link);
    indexSummary[kind] = list.length;
    mkdirSync(join(OUT, "index"), { recursive: true });
    writeFileSync(join(OUT, "index", `${kind}.json`), JSON.stringify(list, null, 2));

    // 2) Detalhe: amostra (documentação) ou varredura completa.
    const target = full ? list : list.slice(0, sample);
    console.log(`[${kind}] ${list.length} itens · detalhe: ${target.length}`);

    const fichaKeys = new Set<string>();
    const accKeys = new Set<string>();
    for (const item of target) {
      const id = item.id;
      const pageFile = join(OUT, "pages", kind, `${id}.json`);
      if (existsSync(pageFile)) continue;

      const url = `${BASE}${cfg.link}${id}`;
      const node: Record<string, unknown> = { kind, id, url };
      try {
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
        const data = (await page.evaluate(extractPage)) as Record<string, unknown>;
        Object.keys(data.ficha as object).forEach((k) => fichaKeys.add(k));
        (data.accordions as { heading: string }[]).forEach((a) => accKeys.add(a.heading));
        node.title = data.title;
        node.h1 = data.h1;
        node.n_links = (data.links as unknown[]).length;
        node.n_tables = (data.tables as unknown[]).length;
        mkdirSync(join(OUT, "pages", kind), { recursive: true });
        writeFileSync(pageFile, JSON.stringify({ url, ...data }, null, 2));
        node.status = "ok";
      } catch (e) {
        node.status = "error";
        node.error = String(e);
      }
      appendFileSync(join(OUT, "site-map.jsonl"), JSON.stringify(node) + "\n");
      await delay(350);
    }
    schema[kind] = { ficha: [...fichaKeys], accordions: [...accKeys] };
  }

  await browser.close();
  writeFileSync(join(OUT, "schema.json"), JSON.stringify(schema, null, 2));

  const lines = Object.entries(indexSummary)
    .map(([k, n]) => `- **${k}**: ${n} entidades`)
    .join("\n");
  writeFileSync(
    join(OUT, "report.md"),
    `# Mapeamento — resumo\n\n## Índices\n\n${lines}\n\n## Schema por tipo\n\n\`\`\`json\n${JSON.stringify(schema, null, 2)}\n\`\`\`\n`,
  );
  console.log("concluído. índices:", JSON.stringify(indexSummary));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
