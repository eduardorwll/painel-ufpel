import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

async function abrirGrade(page: import("@playwright/test").Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const nome = page.getByPlaceholder("Seu nome");
  if (await nome.isVisible().catch(() => false)) {
    await nome.fill("Estudante E2E");
    await page.getByRole("button", { name: "Começar" }).click();
  }
  await page.getByRole("button", { name: "Grade", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Grade semanal" })).toBeVisible();
}

test("arrasta a disciplina da lista para a grade (dnd-kit)", async ({ page }) => {
  await abrirGrade(page);

  const origem = page.locator('[aria-roledescription="draggable"]').first();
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

  await expect(page.getByText(/1 disciplina\(s\)/)).toBeVisible();
  await expect(page.getByText("Nenhuma disciplina selecionada.")).toHaveCount(0);
});

test("exporta .ics com fim do semestre e início dos exames", async ({ page }) => {
  await abrirGrade(page);
  await page.getByRole("button", { name: "Adicionar", exact: true }).first().click();
  await expect(page.getByText(/1 disciplina\(s\)/)).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /Exportar \.ics/ }).click(),
  ]);

  expect(download.suggestedFilename()).toBe("e-ufpel.ics");
  const caminho = await download.path();
  const ics = await readFile(caminho, "utf8");

  expect(ics).toContain("BEGIN:VCALENDAR");
  expect(ics).toContain("END:VCALENDAR");
  expect(ics).toContain("UNTIL=20261212T235959Z"); // Último dia letivo
  expect(ics).toContain("SUMMARY:Início dos exames");
  expect(ics).toContain("DTSTART;VALUE=DATE:20261214");
});
