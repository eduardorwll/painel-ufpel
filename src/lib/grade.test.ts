import { describe, expect, test } from "bun:test";
import { cargaHorariaSemanal, registrarDisciplina, resolveGrade, totalCreditos } from "./grade";
import type { Course, Discipline, TimeBlock, Turma } from "./types";

const b = (dia: TimeBlock["dia"], inicio: string, fim: string): TimeBlock => ({ dia, inicio, fim });

const turma = (id: string, horarios: TimeBlock[]): Turma => ({
  id,
  disciplinaCodigo: "x",
  identificador: id.toUpperCase(),
  periodo: "2026/2",
  vagas: 30,
  matriculados: 0,
  cursos: ["3900"],
  professores: [],
  horarios,
});

const disc = (codigo: string, creditos: number, turmas: Turma[]): Discipline => ({
  codigo,
  nome: codigo,
  carater: "OBRIGATORIA",
  creditos,
  horas: creditos * 15,
  semestre: 1,
  prerequisitos: [],
  turmas,
});

const course = (disciplinas: Discipline[]): Course => ({
  codigo: "3900",
  nome: "Ciência da Computação",
  semestres: [{ numero: 1, disciplinas }],
  optativas: [],
  complementares: [],
});

describe("cargaHorariaSemanal", () => {
  test("soma os blocos de uma disciplina", () => {
    const sel = [{ disciplina: disc("A", 4, []), turma: turma("t1", [b("SEG", "08:00", "10:00"), b("QUA", "10:00", "12:00")]) }];
    expect(cargaHorariaSemanal(sel)).toBe(4);
  });

  test("soma entre disciplinas distintas", () => {
    const sel = [
      { disciplina: disc("A", 4, []), turma: turma("t1", [b("SEG", "08:00", "09:40")]) },
      { disciplina: disc("B", 2, []), turma: turma("t2", [b("TER", "10:00", "11:40")]) },
    ];
    // 100 + 100 minutos = 200 min = 3,333... → arredonda para 3,3
    expect(cargaHorariaSemanal(sel)).toBe(3.3);
  });

  test("grade vazia => 0", () => {
    expect(cargaHorariaSemanal([])).toBe(0);
  });
});

describe("totalCreditos", () => {
  test("soma os créditos das disciplinas selecionadas", () => {
    const sel = [
      { disciplina: disc("A", 4, []), turma: turma("t1", []) },
      { disciplina: disc("B", 6, []), turma: turma("t2", []) },
    ];
    expect(totalCreditos(sel)).toBe(10);
  });

  test("grade vazia => 0", () => {
    expect(totalCreditos([])).toBe(0);
  });
});

describe("resolveGrade", () => {
  test("resolve a turma pelo id escolhido", () => {
    const d = disc("A", 4, [turma("t1", []), turma("t2", [])]);
    const out = resolveGrade(course([d]), [{ disciplinaCodigo: "A", turmaId: "t2" }]);
    expect(out).toHaveLength(1);
    expect(out[0].turma.id).toBe("t2");
  });

  test("cai na primeira turma quando o id não existe", () => {
    const d = disc("A", 4, [turma("t1", [])]);
    const out = resolveGrade(course([d]), [{ disciplinaCodigo: "A", turmaId: "inexistente" }]);
    expect(out[0].turma.id).toBe("t1");
  });

  test("ignora disciplina que não está no curso", () => {
    const out = resolveGrade(course([disc("A", 4, [turma("t1", [])])]), [
      { disciplinaCodigo: "ZZZ", turmaId: "t1" },
    ]);
    expect(out).toHaveLength(0);
  });

  test("resolve disciplina registrada de outro curso", () => {
    registrarDisciplina(disc("X9", 4, [turma("t1", [])]));
    const out = resolveGrade(course([]), [{ disciplinaCodigo: "X9", turmaId: "t1" }]);
    expect(out).toHaveLength(1);
    expect(out[0].disciplina.codigo).toBe("X9");
  });

  test("ignora disciplina sem turma", () => {
    const out = resolveGrade(course([disc("A", 4, [])]), [{ disciplinaCodigo: "A", turmaId: "t1" }]);
    expect(out).toHaveLength(0);
  });
});
