import { expect, test } from "@playwright/test";
import { entrar } from "./helpers";

test("grade é visualizador: sem menu de arraste e exportações juntas", async ({ page }) => {
  await entrar(page, "Grade");
  await expect(page.getByRole("heading", { name: "Grade semanal" })).toBeVisible();

  // Sem o editor (o editor vive no Simulador).
  await expect(page.getByText("Adicionar (arraste a pill)")).toHaveCount(0);
  await expect(page.getByText("Minha grade")).toHaveCount(0);

  // Exportações próximas: .ics + Google + Histórico.
  await expect(page.getByRole("button", { name: /Exportar \.ics/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Google Calendar/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Histórico", exact: true })).toBeVisible();

  // Painel de histórico abre ao lado.
  await page.getByRole("button", { name: "Histórico", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Histórico", exact: true })).toBeVisible();
});
