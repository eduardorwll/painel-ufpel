import type { Course, Discipline, TurmaSelecionada } from "./types";
import { allDisciplines } from "./sample-data";
import { detectaConflitos, type Conflito, type Selecionada } from "./conflict-engine";

/**
 * Disciplinas de OUTROS cursos (optativas externas) registradas em runtime.
 * A matriz do curso tem precedência; este mapa cobre o que não está nela.
 */
const EXTRAS = new Map<string, Discipline>();

export function registrarDisciplina(d: Discipline): void {
  EXTRAS.set(d.codigo, d);
}

/** Resolve as seleções (disciplina + turma) contra o curso carregado + extras. */
export function resolveGrade(course: Course, selecionadas: TurmaSelecionada[]): Selecionada[] {
  const map = new Map<string, Discipline>([
    ...EXTRAS,
    ...allDisciplines(course).map((d) => [d.codigo, d] as [string, Discipline]),
  ]);
  const out: Selecionada[] = [];
  for (const s of selecionadas) {
    const disciplina = map.get(s.disciplinaCodigo);
    if (!disciplina) continue;
    const turma = disciplina.turmas.find((t) => t.id === s.turmaId) ?? disciplina.turmas[0];
    if (!turma) continue;
    out.push({ disciplina, turma });
  }
  return out;
}

export function computeConflitos(
  course: Course,
  selecionadas: TurmaSelecionada[],
  opts: { cursadas?: string[]; tetoCreditos?: number } = {},
): Conflito[] {
  return detectaConflitos(resolveGrade(course, selecionadas), opts);
}

/** Horas semanais de aula de uma grade (soma dos blocos). */
export function cargaHorariaSemanal(selecionadas: Selecionada[]): number {
  let minutos = 0;
  for (const s of selecionadas) {
    for (const b of s.turma.horarios) {
      const [hi, mi] = b.inicio.split(":").map(Number);
      const [hf, mf] = b.fim.split(":").map(Number);
      minutos += hf * 60 + mf - (hi * 60 + mi);
    }
  }
  return Math.round((minutos / 60) * 10) / 10;
}

export function totalCreditos(selecionadas: Selecionada[]): number {
  return selecionadas.reduce((acc, s) => acc + s.disciplina.creditos, 0);
}
