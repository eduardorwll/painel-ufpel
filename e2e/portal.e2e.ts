import { expect, test } from "@playwright/test";
import { entrar } from "./helpers";

test("disciplinas: busca e abre detalhe com link de origem", async ({ page }) => {
  await entrar(page, "Disciplinas");
  await expect(page.getByRole("heading", { name: "Disciplinas" })).toBeVisible();

  await page.getByPlaceholder(/Buscar disciplina/).fill("algoritmos");
  await page.getByRole("button", { name: /ALGORITMOS E PROGRAMAÇÃO/ }).first().click();

  await expect(page.getByRole("heading", { name: "ALGORITMOS E PROGRAMAÇÃO" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Ver no portal/ })).toBeVisible();
  await expect(page.getByText("Ementa")).toBeVisible();
});
