import { expect, type Page } from "@playwright/test";

export const NOME_E2E = "Estudante E2E";

/**
 * Completa o onboarding quando ele aparece (primeiro uso) e **garante** que o
 * app chegou ao Dashboard — evita que um teste passe sem onboarding nenhum.
 */
export async function completarOnboarding(page: Page, nome = NOME_E2E) {
  const campo = page.getByPlaceholder("Seu nome");
  if (await campo.isVisible().catch(() => false)) {
    await campo.fill(nome);
    await page.getByRole("button", { name: "Começar" }).click();
  }
  await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible();
}

/** Abre o app já com onboarding feito e, opcionalmente, navega até uma aba. */
export async function entrar(page: Page, aba?: string) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await completarOnboarding(page);
  if (aba) await page.getByRole("button", { name: aba, exact: true }).click();
}

/** Linha arrastável (pill) de uma disciplina na Grade. */
export function pill(page: Page, nome: string) {
  return page.locator('[aria-roledescription="draggable"]').filter({ hasText: nome }).first();
}
