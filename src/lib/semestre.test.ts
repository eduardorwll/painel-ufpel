import { describe, expect, test } from "bun:test";
import { deveAvancar, proximoSemestre } from "./semestre";

describe("deveAvancar", () => {
  test("após o último dia letivo => true", () => {
    expect(deveAvancar("2026-12-19", new Date(2026, 11, 20))).toBe(true);
  });
  test("antes do último dia letivo => false", () => {
    expect(deveAvancar("2026-12-19", new Date(2026, 11, 1))).toBe(false);
  });
  test("sem data => false", () => {
    expect(deveAvancar("")).toBe(false);
  });
});

describe("proximoSemestre", () => {
  test("avança e respeita o máximo", () => {
    expect(proximoSemestre(7, 8)).toBe(8);
    expect(proximoSemestre(8, 8)).toBe(8);
    expect(proximoSemestre(1, 8)).toBe(2);
  });
});
