import type { Discipline, TimeBlock, Turma } from "./types";

export type ConflictType = "HORARIO" | "PRE_REQ" | "CREDITOS";
export type Severidade = "BLOQUEANTE" | "AVISO";

export interface Conflito {
  tipo: ConflictType;
  severidade: Severidade;
  a: string;
  b?: string;
  mensagem: string;
}

export interface Selecionada {
  disciplina: Discipline;
  turma: Turma;
}

/** Dois blocos se sobrepõem se forem do mesmo dia e os intervalos se cruzam. */
export function sobrepoe(a: TimeBlock, b: TimeBlock): boolean {
  return a.dia === b.dia && a.inicio < b.fim && b.inicio < a.fim;
}

/**
 * Motor puro de conflitos. Determinístico, sem efeitos colaterais.
 * - HORARIO: duas turmas se sobrepõem (BLOQUEANTE)
 * - PRE_REQ: pré-requisito não cursado nem selecionado (AVISO)
 * - CREDITOS: soma de créditos excede o teto (AVISO)
 */
export function detectaConflitos(
  selecionadas: Selecionada[],
  opts: { cursadas?: string[]; tetoCreditos?: number } = {},
): Conflito[] {
  const conflitos: Conflito[] = [];

  for (let i = 0; i < selecionadas.length; i++) {
    for (let j = i + 1; j < selecionadas.length; j++) {
      const a = selecionadas[i];
      const b = selecionadas[j];
      const choque = a.turma.horarios.some((ba) =>
        b.turma.horarios.some((bb) => sobrepoe(ba, bb)),
      );
      if (choque) {
        conflitos.push({
          tipo: "HORARIO",
          severidade: "BLOQUEANTE",
          a: `${a.disciplina.codigo} (${a.turma.identificador})`,
          b: `${b.disciplina.codigo} (${b.turma.identificador})`,
          mensagem: "Conflito de horário entre turmas",
        });
      }
    }
  }

  const cursadas = new Set(opts.cursadas ?? []);
  const selecionadasCod = new Set(selecionadas.map((s) => s.disciplina.codigo));
  for (const s of selecionadas) {
    for (const pre of s.disciplina.prerequisitos) {
      if (!cursadas.has(pre) && !selecionadasCod.has(pre)) {
        conflitos.push({
          tipo: "PRE_REQ",
          severidade: "AVISO",
          a: s.disciplina.codigo,
          b: pre,
          mensagem: `Pré-requisito pendente: ${pre}`,
        });
      }
    }
  }

  const total = selecionadas.reduce((acc, s) => acc + s.disciplina.creditos, 0);
  if (opts.tetoCreditos && total > opts.tetoCreditos) {
    conflitos.push({
      tipo: "CREDITOS",
      severidade: "AVISO",
      a: "grade",
      mensagem: `Carga de ${total} créditos excede o teto de ${opts.tetoCreditos}`,
    });
  }

  return conflitos;
}

export function temBloqueante(conflitos: Conflito[]): boolean {
  return conflitos.some((c) => c.severidade === "BLOQUEANTE");
}
