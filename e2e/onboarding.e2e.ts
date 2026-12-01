import { expect, test } from "@playwright/test";

test("onboarding pede nome, conclui com Enter e persiste após recarregar", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");

  await expect(page.getByRole("heading", { name: /Bem-vindo ao e-UFPEL/ })).toBeVisible();

  const campo = page.getByPlaceholder("Seu nome");
  await expect(campo).toBeFocused(); // autofocus
  await expect(page.getByRole("button", { name: "Começar" })).toBeDisabled();

  await campo.fill("Estudante Persistente");
  await expect(page.getByRole("button", { name: "Começar" })).toBeEnabled();

  await campo.press("Enter"); // submit pelo teclado
  await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Bem-vindo/ })).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Bem-vindo/ })).toHaveCount(0);

  // Persistiu no localStorage (não apenas em memória).
  const salvo = await page.evaluate(() => localStorage.getItem("painel-ufpel"));
  expect(salvo).toContain("Estudante Persistente");
  expect(salvo).toContain('"onboarded":true');
});
