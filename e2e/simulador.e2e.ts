import { expect, test } from "@playwright/test";
import { entrar } from "./helpers";

test("simulador embute o calendário e esconde exportação", async ({ page }) => {
  await entrar(page, "Simulador de rematrícula");
  await expect(page.getByRole("heading", { name: "Simulador de rematrícula" })).toBeVisible();
  await expect(page.getByTestId("drop-grid")).toBeVisible();
  await expect(page.getByText("Minha grade")).toBeVisible();
  await expect(page.getByRole("button", { name: /Exportar \.ics/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Salvar grade oficial/ })).toBeVisible();
});

test("subaba outros cursos adiciona optativa à grade simulada", async ({ page }) => {
  await entrar(page, "Simulador de rematrícula");
  await page.getByRole("button", { name: "Outros cursos" }).click();
  await expect(page.getByTestId("outros-cursos")).toBeVisible();

  await page.getByPlaceholder(/Filtrar disciplinas/).fill("tópicos");
  await page.getByRole("button", { name: "Adicionar", exact: true }).first().click();

  await expect(page.getByText(/^\s*1 disciplina\(s\)/)).toBeVisible();
  await expect(page.getByText("TÓPICOS ESPECIAIS EM COMPUTAÇÃO").first()).toBeVisible();
});
