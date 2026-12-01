import { useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Input } from "../components/ui";
import { getGradeOficial, type GradeOficial } from "../lib/data";
import { notaMinimaExame, situacao, type Situacao } from "../lib/grade-rules";
import { allDisciplines } from "../lib/sample-data";
import type { Course } from "../lib/types";
import { useAppStore } from "../store/app-store";

const TONE: Record<Situacao, "slate" | "green" | "amber" | "red"> = {
  CURSANDO: "slate",
  APROVADO: "green",
  EXAME: "amber",
  REPROVADO: "red",
};
const PRESETS = [7, 6, 5, 4, 3];

export function Grades({ course }: { course: Course }) {
  const { notas, upsertNota, semestreAtual: semestreRaw } = useAppStore();
  const semestreAtual = Math.min(semestreRaw, course.semestres.length || 1);
  const notaMap = useMemo(() => new Map(notas.map((n) => [n.disciplinaCodigo, n])), [notas]);
  const [oficial, setOficial] = useState<GradeOficial | null>(null);
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    let alive = true;
    getGradeOficial(semestreAtual).then((g) => {
      if (alive) setOficial(g);
    });
    return () => {
      alive = false;
    };
  }, [semestreAtual]);

  const disciplinas = useMemo(() => {
    const all = allDisciplines(course);
    if (oficial && oficial.itens.length > 0) {
      const codes = new Set(oficial.itens.map((i) => i.disciplinaCodigo));
      return all.filter((d) => codes.has(d.codigo));
    }
    const s = course.semestres.find((x) => x.numero === semestreAtual);
    const base = s ? s.disciplinas : course.semestres.flatMap((x) => x.disciplinas);
    return all.filter((d) => [...base, ...course.optativas].some((x) => x.codigo === d.codigo));
  }, [course, semestreAtual, oficial]);

  const report = disciplinas.map((d) => {
    const n = notaMap.get(d.codigo);
    return { nome: d.nome, st: situacao(n?.nota ?? null, n?.exame ?? null), nota: n?.nota ?? null };
  });
  const foco = report.filter((r) => r.st === "EXAME" || r.st === "REPROVADO");

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Notas</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Semestre {semestreAtual} · regra: ≥7 aprovado · &lt;3 reprovado · senão exame (média ≥5)
        </p>
        {!oficial && (
          <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
            Salve a grade oficial no Simulador para listar as disciplinas matriculadas.
          </p>
        )}
      </header>

      <Card>
        {disciplinas.length === 0 && (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Nenhuma disciplina na grade oficial deste semestre.
          </p>
        )}
        <div className="space-y-2">
          {disciplinas.map((d) => {
            const n = notaMap.get(d.codigo);
            const st = situacao(n?.nota ?? null, n?.exame ?? null);
            return (
              <div
                key={d.codigo}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 p-2 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{d.nome}</div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="tnum">{d.codigo}</span>
                    <Badge tone={TONE[st]}>{st}</Badge>
                    {st === "EXAME" && n?.nota != null && (
                      <span>precisa ≥ {notaMinimaExame(n.nota).toFixed(1)} no exame</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    placeholder="nota"
                    aria-label={`Nota de ${d.nome}`}
                    value={n?.nota ?? ""}
                    onChange={(e) =>
                      upsertNota({
                        disciplinaCodigo: d.codigo,
                        periodo: "2026/2",
                        nota: e.target.value === "" ? null : Number(e.target.value),
                        exame: n?.exame ?? null,
                      })
                    }
                    className="w-20"
                  />
                  <Input
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    placeholder="exame"
                    aria-label={`Exame de ${d.nome}`}
                    value={n?.exame ?? ""}
                    onChange={(e) =>
                      upsertNota({
                        disciplinaCodigo: d.codigo,
                        periodo: "2026/2",
                        nota: n?.nota ?? null,
                        exame: e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    className="w-20"
                  />
                  <div className="flex gap-1">
                    {PRESETS.map((p) => (
                      <button
                        key={p}
                        onClick={() =>
                          upsertNota({
                            disciplinaCodigo: d.codigo,
                            periodo: "2026/2",
                            nota: p,
                            exame: n?.exame ?? null,
                          })
                        }
                        className="rounded-md border border-slate-300 px-1.5 py-0.5 text-xs text-slate-600 transition hover:bg-slate-100 active:scale-[0.95] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        title={`Nota ${p}`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="flex justify-end">
        <Button onClick={() => setShowReport((v) => !v)} disabled={disciplinas.length === 0}>
          Calcular
        </Button>
      </div>

      {showReport && (
        <div data-testid="relatorio">
          <Card>
            <h2 className="mb-2 text-sm font-semibold">Relatório do semestre</h2>
            <ul className="space-y-1 text-sm">
              {report.map((r) => (
                <li key={r.nome} className="flex items-center justify-between gap-2">
                  <span className="truncate">{r.nome}</span>
                  <Badge tone={TONE[r.st]}>{r.st}</Badge>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              {foco.length > 0
                ? `Foco: ${foco.map((f) => f.nome).join(", ")}.`
                : "Nenhuma disciplina em exame/reprovação. Bom trabalho!"}
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
