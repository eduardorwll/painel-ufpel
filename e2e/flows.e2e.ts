import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { entrar, pill } from "./helpers";

async function abrirGrade(page: import("@playwright/test").Page) {
  await entrar(page, "Grade");
  await expect(page.getByRole("heading", { name: "Grade semanal" })).toBeVisible();
}

async function abrirSimulador(page: import("@playwright/test").Page) {
  await entrar(page, "Simulador de rematrícula");
  await expect(page.getByRole("heading", { name: "Simulador de rematrícula" })).toBeVisible();
}

test("arrasta a disciplina da lista para a grade (dnd-kit)", async ({ page }) => {
  await abrirSimulador(page);

  const origem = pill(page, "ALGORITMOS E PROGRAMAÇÃO");
  await expect(origem).toBeVisible();
  const alvo = page.getByTestId("drop-grid");
  await expect(alvo).toBeVisible();

  const a = await origem.boundingBox();
  const b = await alvo.boundingBox();
  if (!a || !b) throw new Error("sem bounding box para arrastar");

  // PointerSensor exige 6px de movimento para ativar o drag.
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 12, a.y + a.height / 2 + 12, { steps: 5 });
  await page.mouse.move(b.x + b.width / 2, b.y + 80, { steps: 12 });
  await page.mouse.up();

  await expect(page.getByText(/^\s*1 disciplina\(s\)/)).toBeVisible();
  await expect(page.getByText("Nenhuma disciplina selecionada.")).toHaveCount(0);
});

test("acusa conflito de horário ao juntar duas disciplinas no mesmo slot", async ({ page }) => {
  await abrirSimulador(page);
  const filtro = page.getByPlaceholder(/Filtrar disciplinas/);

  // SISTEMAS DISCRETOS e CÁLCULO 1 usam o mesmo slot (SEG/QUA 13:30–15:10).
  for (const nome of ["SISTEMAS DISCRETOS", "CÁLCULO 1"]) {
    await filtro.fill(nome);
    const linha = pill(page, nome);
    await expect(linha).toBeVisible();
    await linha.getByRole("button", { name: "Adicionar", exact: true }).click();
  }

  await expect(page.getByText(/^\s*2 disciplina\(s\)/)).toBeVisible();
  const badge = page.getByText(/\d+ conflito\(s\) bloqueante\(s\)/);
  await expect(badge).toBeVisible();
  await expect(badge).toHaveText(/^\s*[1-9]\d* conflito/);
  await expect(page.getByText("HORARIO").first()).toBeVisible();
});

test("calcula o relatório do semestre a partir das notas", async ({ page }) => {
  await entrar(page, "Notas");
  await expect(page.getByRole("heading", { name: "Notas" })).toBeVisible();

  await page.getByRole("spinbutton", { name: "Nota de ALGORITMOS E PROGRAMAÇÃO" }).fill("2");
  await page.getByRole("button", { name: "Calcular" }).click();

  const relatorio = page.getByTestId("relatorio");
  await expect(relatorio.getByRole("heading", { name: "Relatório do semestre" })).toBeVisible();
  await expect(relatorio.getByText(/Foco: .*ALGORITMOS E PROGRAMAÇÃO/)).toBeVisible();
  await expect(relatorio.getByText("REPROVADO")).toBeVisible();
});

test("alterna o tema, troca o provider de IA e persiste após recarregar", async ({ page }) => {
  await entrar(page, "Configurações");
  await expect(page.getByRole("heading", { name: "Configurações" })).toBeVisible();

  const html = page.locator("html");
  const eraDark = await html.evaluate((el) => el.classList.contains("dark"));
  const temaDepois = eraDark ? "light" : "dark";

  await page.getByRole("button", { name: "Alternar tema" }).click();
  await expect(page.getByText(`Tema atual: ${temaDepois}`)).toBeVisible();

  // IA: trocar o provider atualiza a Base URL e o catálogo de modelos.
  await page.getByLabel("Provider").selectOption("gemini");
  await expect(page.getByLabel("Base URL")).toHaveValue("https://generativelanguage.googleapis.com");
  await expect(page.getByLabel("Modelo")).toHaveValue(/gemini/);

  await page.reload();
  await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible();
  await page.getByRole("button", { name: "Configurações" }).click();
  await expect(page.getByText(`Tema atual: ${temaDepois}`)).toBeVisible();
  await expect(page.getByLabel("Provider")).toHaveValue("gemini");
});

test("exporta .ics com a aula, o fim do semestre e o início dos exames", async ({ page }) => {
  await abrirSimulador(page);
  await page.getByRole("button", { name: "Adicionar", exact: true }).first().click();
  await expect(page.getByText(/^\s*1 disciplina\(s\)/)).toBeVisible();

  await page.getByRole("button", { name: "Grade", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Grade semanal" })).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /Exportar \.ics/ }).click(),
  ]);

  expect(download.suggestedFilename()).toBe("e-ufpel.ics");
  const caminho = await download.path();
  if (!caminho) throw new Error("download sem caminho local");
  const ics = await readFile(caminho, "utf8");

  expect(ics).toContain("BEGIN:VCALENDAR");
  expect(ics).toContain("END:VCALENDAR");
  // Aula da disciplina selecionada (T1 = SEG/QUA 08:00).
  expect(ics).toContain("SUMMARY:ALGORITMOS E PROGRAMAÇÃO (T1)");
  expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO");
  expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=WE");
  // Facultativo de 2026-10-28 (quarta) vira EXDATE.
  expect(ics).toContain("EXDATE:20261028T080000");
  // Fim do semestre e exames.
  expect(ics).toContain("UNTIL=20261212T235959Z");
  expect(ics).toContain("SUMMARY:Início dos exames");
  expect(ics).toContain("DTSTART;VALUE=DATE:20261214");
});

test("tema é um interruptor no rodapé da sidebar", async ({ page }) => {
  await entrar(page);
  const sw = page.getByRole("switch", { name: "Tema" });
  await expect(sw).toBeVisible();
  const antes = await sw.getAttribute("aria-checked");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", antes === "true" ? "false" : "true");
  // Configurações permanece acessível no rodapé (só ícone).
  await expect(page.getByRole("button", { name: "Configurações" })).toBeVisible();
});

test("configurações reindexa a base local do chat", async ({ page }) => {
  await entrar(page, "Configurações");
  await expect(page.getByText("Base local (chat)")).toBeVisible();
  await page.getByRole("button", { name: "Reindexar base" }).click();
  await expect(page.getByText(/Base reindexada/)).toBeVisible();
});

test("histórico de grades virou painel lateral na Grade", async ({ page }) => {
  await abrirGrade(page);
  await page.getByRole("button", { name: "Histórico", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Histórico", exact: true })).toBeVisible();
});

test("notas: sem presets, seletor de semestre e salvar explícito", async ({ page }) => {
  await entrar(page, "Notas");
  await expect(page.getByRole("heading", { name: "Notas" })).toBeVisible();

  // Presets removidos.
  await expect(page.getByTitle("Nota 7")).toHaveCount(0);

  // Seletor de semestre de referência.
  await expect(page.getByLabel("Semestre de referência")).toBeVisible();

  await page.getByRole("spinbutton", { name: "Nota de ALGORITMOS E PROGRAMAÇÃO" }).fill("8");
  await page.getByRole("button", { name: "Salvar notas" }).click();
  await expect(page.getByText("Notas salvas.")).toBeVisible();
});

test("dashboard lista módulos de scraping e roda um", async ({ page }) => {
  await entrar(page); // Dashboard
  await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible();
  const main = page.locator("main");
  await expect(main.getByText("Módulos de scraping")).toBeVisible();
  await main.getByRole("button", { name: /^Projetos/ }).click();
  await expect(main.getByText(/Projetos: 3 item\(ns\) em cache/)).toBeVisible();
});

test("configurações limpa cache e ajusta retenção do GC", async ({ page }) => {
  await entrar(page, "Configurações");
  await expect(page.getByText("Cache e armazenamento")).toBeVisible();

  await page.getByLabel("Reter dados por").selectOption("90");
  await expect(page.getByText(/Retenção do cache: 90 dias/)).toBeVisible();

  await page.getByRole("button", { name: "Limpar cache" }).click();
  await expect(page.getByText(/Cache limpo:/)).toBeVisible();
});
