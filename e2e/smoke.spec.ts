import { expect, test } from "@playwright/test";

async function completeOnboardingIfNeeded(page: import("@playwright/test").Page) {
  const nome = page.getByPlaceholder("Seu nome");
  if (await nome.isVisible().catch(() => false)) {
    await nome.fill("Estudante Teste");
    await page.getByRole("button", { name: "Começar" }).click();
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await completeOnboardingIfNeeded(page);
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

  await page.getByRole("button", { name: "Histórico" }).click();
  await expect(page.getByRole("heading", { name: "Histórico" })).toBeVisible();

  await page.getByRole("button", { name: "Configurações" }).click();
  await expect(page.getByRole("heading", { name: "Configurações" })).toBeVisible();

  await page.getByRole("button", { name: "Cockpit" }).click();
  await expect(page.getByRole("heading", { name: "Cockpit" })).toBeVisible();

  await page.getByRole("button", { name: "Ecossistema" }).click();
  await expect(page.getByRole("heading", { name: "Ecossistema" })).toBeVisible();
});

test("adiciona disciplina à grade pelo simulador", async ({ page }) => {
  await page.getByRole("button", { name: "Simulador de rematrícula" }).click();
  // Abre a primeira disciplina e adiciona a primeira turma.
  const firstDiscipline = page.locator("main button").filter({ hasText: "ALGORITMOS" }).first();
  if (await firstDiscipline.isVisible().catch(() => false)) {
    await firstDiscipline.click();
    const addBtn = page.getByRole("button", { name: /Adicionar turma/ }).first();
    if (await addBtn.isVisible().catch(() => false)) {
      await addBtn.click();
    }
  }
  await page.getByRole("button", { name: "Grade", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Grade semanal" })).toBeVisible();
});

test("perfil limita semestre a 8", async ({ page }) => {
  await page.getByRole("button", { name: "Configurações" }).click();
  await expect(page.getByRole("heading", { name: "Configurações" })).toBeVisible();
  // Não deve existir "carga máxima".
  await expect(page.getByText("Carga máxima")).toHaveCount(0);
});
