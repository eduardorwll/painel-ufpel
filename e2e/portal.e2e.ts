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

test("projetos: busca e detalhe com equipe/financeiro quando houver", async ({ page }) => {
  await entrar(page, "Projetos");
  await page.getByPlaceholder(/Buscar projeto/).fill("grafos");
  await page.getByRole("button", { name: /Prova de Teoremas/ }).first().click();
  await expect(page.getByRole("heading", { name: /Prova de Teoremas/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Ver no portal/ })).toBeVisible();
});

test("professores: busca e detalhe com Lattes", async ({ page }) => {
  await entrar(page, "Professores");
  await page.getByPlaceholder(/Buscar professor/).fill("guilherme");
  await page.getByRole("button", { name: /GUILHERME/ }).first().click();
  await expect(page.getByRole("link", { name: /Currículo Lattes/ })).toBeVisible();
});

test("unidades: busca e hierarquia", async ({ page }) => {
  await entrar(page, "Unidades");
  await page.getByPlaceholder(/Buscar unidade/).fill("física");
  await page.getByRole("button", { name: /Departamento de Física/ }).first().click();
  await expect(page.getByText("Unidade superior", { exact: true })).toBeVisible();
});
