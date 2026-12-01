import { useMemo } from "react";
import { Badge, Card, Input } from "../components/ui";
import { allDisciplines } from "../lib/sample-data";
import { notaMinimaExame, situacao, type Situacao } from "../lib/grade-rules";
import type { Course } from "../lib/types";
import { useAppStore } from "../store/app-store";

const TONE: Record<Situacao, "slate" | "green" | "amber" | "red"> = {
  CURSANDO: "slate",
  APROVADO: "green",
  EXAME: "amber",
  REPROVADO: "red",
};

export function Grades({ course }: { course: Course }) {
  const { notas, upsertNota, semestreAtual: semestreRaw } = useAppStore();
  const semestreAtual = Math.min(semestreRaw, course.semestres.length || 1);
  const notaMap = useMemo(() => new Map(notas.map((n) => [n.disciplinaCodigo, n])), [notas]);

  const semestreAtualDisciplinas = useMemo(() => {
    const s = course.semestres.find((x) => x.numero === semestreAtual);
    const base = s ? s.disciplinas : course.semestres.flatMap((x) => x.disciplinas);
    return [...base, ...course.optativas];
  }, [course, semestreAtual]);

  const disciplinas = allDisciplines(course).filter((d) =>
    semestreAtualDisciplinas.some((x) => x.codigo === d.codigo),
  );

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Notas</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Semestre {semestreAtual} · regra: ≥7 aprovado · &lt;3 reprovado · senão exame (média ≥5)
        </p>
      </header>

      <Card>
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
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="tnum">{d.codigo}</span>
                    <Badge tone={TONE[st]}>{st}</Badge>
                    {st === "EXAME" && n?.nota != null && (
                      <span>precisa ≥ {notaMinimaExame(n.nota).toFixed(1)} no exame</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    placeholder="nota"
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
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
