// Extração limpa HTML → JSON, executada DENTRO do navegador via page.evaluate.
// Deve ser autossuficiente (sem fechamento sobre o módulo): o Playwright serializa
// o corpo desta função.
export function extractPage() {
  const root =
    (document.getElementById("conteudo") as HTMLElement) ||
    (document.querySelector("main") as HTMLElement) ||
    document.body;

  const clone = root.cloneNode(true) as HTMLElement;

  // Remove "lixo" da página: scripts, mídia, busca, ícones, navegação e elementos
  // de acessibilidade/impressão. NÃO toca no conteúdo editorial (tabelas, fichas, acordeões).
  const noise =
    "script,style,noscript,form,button,input,select,textarea,iframe,canvas,svg,video,audio,img," +
    "nav,header,footer,aside,[aria-hidden='true'],.sr-only,.no-print,.acessibilidade," +
    ".btn-imprimir,.imprimir,.social,.redes-sociais,.share,.compartilhar,.breadcrumb";
  clone.querySelectorAll(noise).forEach((el) => el.remove());

  // Links internos/relacionais (para o grafo 1:1).
  const links = Array.from(clone.querySelectorAll<HTMLAnchorElement>("a[href]"))
    .map((a) => ({ href: a.getAttribute("href") || "", text: (a.textContent || "").trim() }))
    .filter((l) => l.href && !l.href.startsWith("#") && !l.href.startsWith("javascript:"));

  // Pares rótulo/valor (.ficha-label + .ficha-campo).
  const ficha: Record<string, string> = {};
  clone.querySelectorAll(".ficha-label").forEach((lbl) => {
    const key = (lbl.textContent || "").trim();
    if (!key) return;
    const v = lbl.nextElementSibling;
    ficha[key] = (v?.textContent || "").trim().replace(/\s+/g, " ");
  });

  // Tabelas → matrizes de células.
  const tables = Array.from(clone.querySelectorAll("table")).map((t) =>
    Array.from(t.rows).map((r) => Array.from(r.cells).map((c) => (c.textContent || "").trim())),
  );

  // Acordeões (ementa/objetivos/conteúdo/bibliografia/turmas…).
  const accordions = Array.from(clone.querySelectorAll(".accordion")).map((a) => {
    const h = a.querySelector("h3,[data-control]");
    const c = a.querySelector(".accordion-content");
    return {
      heading: (h?.textContent || "").trim(),
      text: (c?.textContent || "").replace(/\s+/g, " ").trim(),
    };
  });

  // Texto corrido (limpo, normalizado) para busca/IA.
  const text = (clone.textContent || "").replace(/\s+/g, " ").trim();

  return {
    title: document.title,
    h1: (root.querySelector("h1")?.textContent || "").trim(),
    ficha,
    tables,
    accordions,
    links,
    text,
  };
}
