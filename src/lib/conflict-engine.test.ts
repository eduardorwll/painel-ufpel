import { describe, expect, test } from "bun:test";
import { detectaConflitos, sobrepoe } from "./conflict-engine";
import type { Discipline, TimeBlock, Turma } from "./types";

const disc = (codigo: string, prereqs: string[] = [], creditos = 4): Discipline => ({
  codigo,
  nome: codigo,
  carater: "OBRIGATORIA",
  creditos,
  horas: 60,
  semestre: 1,
  prerequisitos: prereqs,
  turmas: [],
});

const turma = (id: string, horarios: TimeBlock[]): Turma => ({
  id,
  disciplinaCodigo: "x",
  identificador: "T1",
  periodo: "2026/2",
  vagas: 30,
  matriculados: 0,
  cursos: ["3900"],
  professores: [],
  horarios,
});

const b = (dia: TimeBlock["dia"], inicio: string, fim: string): TimeBlock => ({ dia, inicio, fim });

describe("sobrepoe", () => {
  test("detecta sobreposição parcial no mesmo dia", () => {
    expect(sobrepoe(b("SEG", "08:00", "09:40"), b("SEG", "08:50", "10:00"))).toBe(true);
  });
  test("intervalos adjacentes não sobrepõem", () => {
    expect(sobrepoe(b("SEG", "08:00", "08:50"), b("SEG", "08:50", "09:40"))).toBe(false);
  });
  test("dias diferentes não sobrepõem", () => {
    expect(sobrepoe(b("SEG", "08:00", "09:40"), b("TER", "08:00", "09:40"))).toBe(false);
  });
});

describe("detectaConflitos", () => {
  test("acusa conflito de horário bloqueante", () => {
    const sel = [
      { disciplina: disc("A"), turma: turma("A-T1", [b("SEG", "08:00", "09:40")]) },
      { disciplina: disc("B"), turma: turma("B-T1", [b("SEG", "08:50", "10:00")]) },
    ];
    const c = detectaConflitos(sel);
    expect(c.some((x) => x.tipo === "HORARIO" && x.severidade === "BLOQUEANTE")).toBe(true);
  });

  test("sem conflito em dias distintos", () => {
    const sel = [
      { disciplina: disc("A"), turma: turma("A-T1", [b("SEG", "08:00", "09:40")]) },
      { disciplina: disc("B"), turma: turma("B-T1", [b("TER", "08:00", "09:40")]) },
    ];
    expect(detectaConflitos(sel)).toHaveLength(0);
  });

  test("acusa pré-requisito pendente", () => {
    const sel = [{ disciplina: disc("C", ["Z"]), turma: turma("C-T1", [b("SEG", "08:00", "09:40")]) }];
    const c = detectaConflitos(sel);
    expect(c.some((x) => x.tipo === "PRE_REQ")).toBe(true);
  });

  test("não acusa pré-requisito se cursado", () => {
    const sel = [{ disciplina: disc("C", ["Z"]), turma: turma("C-T1", [b("SEG", "08:00", "09:40")]) }];
    const c = detectaConflitos(sel, { cursadas: ["Z"] });
    expect(c.some((x) => x.tipo === "PRE_REQ")).toBe(false);
  });

  test("acusa excesso de créditos", () => {
    const sel = [
      { disciplina: disc("A", [], 4), turma: turma("A-T1", [b("SEG", "08:00", "09:40")]) },
      { disciplina: disc("B", [], 4), turma: turma("B-T1", [b("TER", "08:00", "09:40")]) },
    ];
    const c = detectaConflitos(sel, { tetoCreditos: 6 });
    expect(c.some((x) => x.tipo === "CREDITOS")).toBe(true);
  });
});
