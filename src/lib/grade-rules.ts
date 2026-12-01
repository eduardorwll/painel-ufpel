export type Situacao = "CURSANDO" | "APROVADO" | "EXAME" | "REPROVADO";

/**
 * Regra UFPel (Ciência da Computação):
 * - média semestral >= 7,0  -> APROVADO
 * - média semestral < 3,0   -> REPROVADO
 * - entre 3,0 e 7,0         -> EXAME (se ainda sem exame)
 * - com exame: (média + exame) / 2 >= 5 -> APROVADO, senão REPROVADO
 */
export function situacao(nota: number | null, exame: number | null): Situacao {
  if (nota === null || Number.isNaN(nota)) return "CURSANDO";
  if (nota >= 7) return "APROVADO";
  if (nota < 3) return "REPROVADO";
  if (exame === null || Number.isNaN(exame)) return "EXAME";
  return (nota + exame) / 2 >= 5 ? "APROVADO" : "REPROVADO";
}

/** Nota mínima no exame para passar: (nota + x) / 2 >= 5  =>  x >= 10 - nota. */
export function notaMinimaExame(notaSemestral: number): number {
  if (notaSemestral >= 7) return 0;
  return Math.max(0, 10 - notaSemestral);
}
