import { expect, test } from "@playwright/test";
import { entrar } from "./helpers";

test("chat: busca na base, permissão para alterar e desfazer", async ({ page }) => {
  await entrar(page);

  await page.getByRole("button", { name: "Abrir assistente" }).click();
  await expect(page.getByRole("complementary", { name: "Assistente e-UFPEL" })).toBeVisible();

  await page.getByRole("textbox", { name: "Mensagem" }).fill("algoritmos");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("ALGORITMOS E PROGRAMAÇÃO").first()).toBeVisible();

  const adicionar = page.getByRole("button", { name: "Adicionar à grade" }).first();
  await expect(adicionar).toBeDisabled();

  await page.getByRole("checkbox", { name: "Permitir alterações" }).check();
  await expect(adicionar).toBeEnabled();
  await adicionar.click();

  await expect(page.getByText("Disciplina adicionada.")).toBeVisible();
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(page.getByText("Disciplina adicionada.")).toHaveCount(0);

  await page
    .getByRole("complementary", { name: "Assistente e-UFPEL" })
    .getByRole("button", { name: "Histórico" })
    .click();
  await expect(page.getByTestId("chat-history")).toBeVisible();
});

test("chat busca no portal sob demanda (com permissão)", async ({ page }) => {
  await entrar(page);
  await page.getByRole("button", { name: "Abrir assistente" }).click();
  await page.getByRole("textbox", { name: "Mensagem" }).fill("zzzznaoexiste");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText(/Ative a permissão/)).toBeVisible();

  await page.getByRole("checkbox", { name: "Permitir alterações" }).check();
  await page.getByRole("button", { name: "Buscar no portal" }).click();
  await expect(page.getByText(/Dados do portal atualizados/)).toBeVisible();
});
