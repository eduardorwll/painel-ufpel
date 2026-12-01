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

test("onboarding escolhe curso na gaveta e persiste o código", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");

  await page.getByRole("button", { name: "Escolher curso" }).click();
  await expect(page.getByTestId("curso-drawer")).toBeVisible();

  await page.getByPlaceholder(/Buscar curso/).fill("engenharia");
  await page.getByRole("button", { name: /Engenharia de Computação/ }).click();
  await expect(page.getByRole("button", { name: "Escolher curso" })).toContainText(
    "Engenharia de Computação",
  );

  await page.getByPlaceholder("Seu nome").fill("Aluno Eng");
  await page.getByRole("button", { name: "Começar" }).click();
  await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible();

  const salvo = await page.evaluate(() => localStorage.getItem("painel-ufpel"));
  expect(salvo).toContain('"cursoCodigo":"3910"');
});
