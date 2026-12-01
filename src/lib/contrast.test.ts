import { describe, expect, test } from "bun:test";

/**
 * Task 5 — contraste da paleta (WCAG 2.1 AA: texto normal ≥ 4.5:1).
 * Lê os tokens reais de src/index.css, então mudar a cor sem checar quebra o teste.
 */
const css = await Bun.file(new URL("../index.css", import.meta.url)).text();

function token(re: RegExp): string {
  const m = css.match(re);
  if (!m) throw new Error(`token não encontrado: ${re}`);
  return m[1];
}

function canais(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
}

function luminancia(hex: string): number {
  const [r, g, b] = canais(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string): number {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const accent = token(/--accent:\s*(#[0-9a-fA-F]{6})/);
const bodyBg = token(/body\s*\{[^}]*background:\s*(#[0-9a-fA-F]{6})/);
const bodyFg = token(/body\s*\{[^}]*color:\s*(#[0-9a-fA-F]{6})/);
const darkBg = token(/\.dark body\s*\{[^}]*background:\s*(#[0-9a-fA-F]{6})/);
const darkFg = token(/\.dark body\s*\{[^}]*color:\s*(#[0-9a-fA-F]{6})/);

describe("contraste da paleta", () => {
  test("texto sobre o fundo claro (off-white)", () => {
    expect(contraste(bodyFg, bodyBg)).toBeGreaterThanOrEqual(4.5);
  });

  test("texto sobre o fundo escuro", () => {
    expect(contraste(darkFg, darkBg)).toBeGreaterThanOrEqual(4.5);
  });

  test("texto branco sobre o azul institucional", () => {
    expect(contraste("#ffffff", accent)).toBeGreaterThanOrEqual(4.5);
  });

  test("o azul institucional é o #00408f", () => {
    expect(accent.toLowerCase()).toBe("#00408f");
  });
});
