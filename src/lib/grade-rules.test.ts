import { describe, expect, test } from "bun:test";
import { notaMinimaExame, situacao } from "./grade-rules";

describe("situacao", () => {
  test("sem nota => CURSANDO", () => {
    expect(situacao(null, null)).toBe("CURSANDO");
  });
  test("nota >= 7 => APROVADO", () => {
    expect(situacao(7, null)).toBe("APROVADO");
    expect(situacao(9.5, null)).toBe("APROVADO");
  });
  test("nota < 3 => REPROVADO", () => {
    expect(situacao(2.9, null)).toBe("REPROVADO");
  });
  test("nota entre 3 e 7 sem exame => EXAME", () => {
    expect(situacao(5, null)).toBe("EXAME");
  });
  test("exame: media (nota+exame)/2 >= 5 => APROVADO", () => {
    expect(situacao(4, 6)).toBe("APROVADO"); // (4+6)/2 = 5
    expect(situacao(6, 4)).toBe("APROVADO"); // (6+4)/2 = 5
  });
  test("exame: media < 5 => REPROVADO", () => {
    expect(situacao(4, 5)).toBe("REPROVADO"); // 4.5
  });
});

describe("notaMinimaExame", () => {
  test("nota 7 => 0 (já aprovado)", () => {
    expect(notaMinimaExame(7)).toBe(0);
  });
  test("nota 6 => 4", () => {
    expect(notaMinimaExame(6)).toBe(4);
  });
  test("nota 4 => 6", () => {
    expect(notaMinimaExame(4)).toBe(6);
  });
  test("nota 3 => 7", () => {
    expect(notaMinimaExame(3)).toBe(7);
  });
});
