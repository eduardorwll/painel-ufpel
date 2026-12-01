export function parseISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** O semestre terminou quando hoje passou da data de fim (Último dia letivo). */
export function deveAvancar(fim: string, hoje: Date = new Date()): boolean {
  if (!fim) return false;
  return hoje.getTime() > parseISODate(fim).getTime();
}

/** Próximo semestre, sem ultrapassar o máximo do curso. */
export function proximoSemestre(atual: number, max: number): number {
  return Math.min(atual + 1, Math.max(1, max));
}
