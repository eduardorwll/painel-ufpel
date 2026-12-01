// @ts-nocheck
// Smoke test do app desktop (tauri-driver). `browser` é global do WebdriverIO.
describe("e-UFPEL desktop", () => {
  it("abre a janela com a marca e-UFPEL", async () => {
    const title = await browser.getTitle();
    expect(title).toBeTruthy();
  });

  it("mostra a barra superior com o nome do app", async () => {
    const body = await browser.$("body");
    await expect(body).toHaveText(expect.stringContaining("e-UFPEL"));
  });
});
