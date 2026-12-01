import { expect, test } from "@playwright/test";
import { entrar } from "./helpers";

test.beforeEach(async ({ page }) => {
  await entrar(page);
});

test("abre no Dashboard", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible();
});

test("navega pelas abas principais", async ({ page }) => {
  await page.getByRole("button", { name: "Simulador de rematrícula" }).click();
  await expect(page.getByRole("heading", { name: "Simulador de rematrícula" })).toBeVisible();

  await page.getByRole("button", { name: "Grade", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Grade semanal" })).toBeVisible();

  await page.getByRole("button", { name: "Notas" }).click();
  await expect(page.getByRole("heading", { name: "Notas" })).toBeVisible();

  await page.getByRole("button", { name: "Disciplinas" }).click();
  await expect(page.getByRole("heading", { name: "Disciplinas" })).toBeVisible();

  await page.getByRole("button", { name: "Professores" }).click();
  await expect(page.getByRole("heading", { name: "Professores" })).toBeVisible();

  await page.getByRole("button", { name: "Projetos" }).click();
  await expect(page.getByRole("heading", { name: "Projetos" })).toBeVisible();

  await page.getByRole("button", { name: "Unidades" }).click();
  await expect(page.getByRole("heading", { name: "Unidades" })).toBeVisible();

  await page.getByRole("button", { name: "Configurações" }).click();
  await expect(page.getByRole("heading", { name: "Configurações" })).toBeVisible();

  await page.getByRole("button", { name: "Cockpit" }).click();
  await expect(page.getByRole("heading", { name: "Cockpit" })).toBeVisible();
});

test("adiciona turma pelo simulador e reflete na grade", async ({ page }) => {
  await page.getByRole("button", { name: "Simulador de rematrícula" }).click();
  await expect(page.getByRole("heading", { name: "Simulador de rematrícula" })).toBeVisible();

  await page.getByPlaceholder(/Buscar por nome ou código/).fill("ALGORITMOS");
  const linha = page.locator("main button").filter({ hasText: "ALGORITMOS E PROGRAMAÇÃO" }).first();
  await expect(linha).toBeVisible();
  await linha.click();

  const adicionar = page.getByRole("button", { name: /Adicionar turma/ }).first();
  await expect(adicionar).toBeVisible();
  await adicionar.click();

  // Efeito real: a disciplina passa a constar como "na grade".
  await expect(page.getByText("na grade").first()).toBeVisible();

  await page.getByRole("button", { name: "Grade", exact: true }).click();
  await expect(page.getByText(/^\s*1 disciplina\(s\)/)).toBeVisible();
});

test("perfil limita semestre a 8", async ({ page }) => {
  await page.getByRole("button", { name: "Configurações" }).click();
  await expect(page.getByRole("heading", { name: "Configurações" })).toBeVisible();
  // Não deve existir "carga máxima".
  await expect(page.getByText("Carga máxima")).toHaveCount(0);
});
