import { test } from "@playwright/test";

const widths = [1440, 768, 390];

for (const w of widths) {
  test(`break-ui @ ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto("/?data=worst");

    const nome = page.getByPlaceholder("Seu nome");
    if (await nome.isVisible().catch(() => false)) {
      await nome.fill("Estudante");
      await page.getByRole("button", { name: "Começar" }).click();
    }
    await page.waitForTimeout(250);
    await page.screenshot({ path: `test-results/break-ui/dashboard-${w}.png`, fullPage: true });

    // Simulador + primeira disciplina (drawer com nome longo e muitos pré-requisitos).
    await page.getByRole("button", { name: "Simulador de rematrícula" }).click();
    await page.waitForTimeout(250);
    const first = page
      .locator("main button")
      .filter({ hasText: "INTRODUÇÃO ÀS METODOLOGIAS" })
      .first();
    if (await first.isVisible().catch(() => false)) {
      await first.click();
      await page.waitForTimeout(200);
    }
    await page.screenshot({ path: `test-results/break-ui/simulador-${w}.png`, fullPage: true });

    // Notas (lista longa/estado vazio).
    await page.getByRole("button", { name: "Notas" }).click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: `test-results/break-ui/notas-${w}.png`, fullPage: true });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    console.log(`[break-ui ${w}] overflowX=${overflow}`);
  });
}
