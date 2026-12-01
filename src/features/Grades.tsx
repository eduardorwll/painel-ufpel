import { useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Input, Select } from "../components/ui";
import { getGradeOficial, saveGradeOficial, type GradeOficial } from "../lib/data";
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

type Linha = { nota: number | null; exame: number | null };

export function Grades({ course }: { course: Course }) {
  const { notas, upsertNota, semestreAtual: semestreRaw } = useAppStore();
  const semestreAtual = Math.min(semestreRaw, course.semestres.length || 1);
  const total = course.semestres.length || 1;

  const [semestreRef, setSemestreRef] = useState(semestreAtual);
  const [oficial, setOficial] = useState<GradeOficial | null>(null);
  const [draft, setDraft] = useState<Record<string, Linha>>({});
  const [showReport, setShowReport] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void getGradeOficial(semestreRef).then((g) => {
      if (!alive) return;
      setOficial(g);
      const base: Record<string, Linha> = {};
      if (semestreRef === semestreAtual) {
        for (const n of notas) base[n.disciplinaCodigo] = { nota: n.nota, exame: n.exame };
      }
      for (const n of g?.notas ?? []) {
        base[n.disciplinaCodigo] = { nota: n.nota, exame: n.exame };
      }
      setDraft(base);
    });
    return () => {
      alive = false;
    };
  }, [semestreRef, semestreAtual, notas]);

  const disciplinas = useMemo(() => {
    const all = allDisciplines(course);
    if (oficial && oficial.itens.length > 0) {
      const codes = new Set(oficial.itens.map((i) => i.disciplinaCodigo));
      return all.filter((d) => codes.has(d.codigo));
    }
    const s = course.semestres.find((x) => x.numero === semestreRef);
    const base = s ? s.disciplinas : course.semestres.flatMap((x) => x.disciplinas);
    return all.filter((d) => [...base, ...course.optativas].some((x) => x.codigo === d.codigo));
  }, [course, semestreRef, oficial]);

  const linha = (codigo: string): Linha => draft[codigo] ?? { nota: null, exame: null };

  const report = disciplinas.map((d) => {
    const n = linha(d.codigo);
    return { nome: d.nome, st: situacao(n.nota, n.exame), nota: n.nota };
  });
  const foco = report.filter((r) => r.st === "EXAME" || r.st === "REPROVADO");

  function editar(codigo: string, patch: Partial<Linha>) {
    setDraft((d) => ({ ...d, [codigo]: { ...linha(codigo), ...patch } }));
  }

  async function salvarNotas() {
    const passado = semestreRef < semestreAtual;
    if (passado && !window.confirm(`Salvar notas do ${semestreRef}º semestre?`)) return;

    const notasReg = Object.entries(draft).map(([disciplinaCodigo, v]) => ({
      disciplinaCodigo,
      periodo: "2026/2",
      nota: v.nota,
      exame: v.exame,
    }));

    if (semestreRef === semestreAtual) {
      for (const n of notasReg) upsertNota(n);
      if (oficial) await saveGradeOficial(semestreRef, oficial.itens, notasReg);
      setMsg("Notas salvas.");
      return;
    }

    const r = oficial ? await saveGradeOficial(semestreRef, oficial.itens, notasReg) : null;
    setMsg(r ? "Notas do semestre salvas." : "Salvar semestre passado está disponível no desktop.");
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Notas</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Semestre {semestreRef} de {total} · aprovado a partir de 7 · reprovado abaixo de 3 ·
          entre 3 e 7 vai para exame (média ≥ 5).
        </p>
        {!oficial && (
          <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
            Salve a grade oficial no Simulador para listar as disciplinas matriculadas.
          </p>
        )}
      </header>

      <Card className="flex flex-wrap items-end justify-between gap-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Semestre de referência
          </span>
          <Select
            value={semestreRef}
            onChange={(e) => setSemestreRef(Number(e.target.value))}
            className="w-56"
          >
            {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}º semestre{n === semestreAtual ? " (atual)" : n < semestreAtual ? " (passado)" : ""}
              </option>
            ))}
          </Select>
        </label>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowReport((v) => !v)} disabled={disciplinas.length === 0}>
            Calcular
          </Button>
          <Button onClick={() => void salvarNotas()} disabled={Object.keys(draft).length === 0}>
            Salvar notas
          </Button>
        </div>
      </Card>

      {msg && <p className="text-xs text-slate-500 dark:text-slate-400">{msg}</p>}

      <Card>
        {disciplinas.length === 0 && (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Nenhuma disciplina na grade oficial deste semestre.
          </p>
        )}
        <div className="space-y-2">
          {disciplinas.map((d) => {
            const n = linha(d.codigo);
            const st = situacao(n.nota, n.exame);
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
                    {st === "EXAME" && n.nota != null && (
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
                    value={n.nota ?? ""}
                    onChange={(e) =>
                      editar(d.codigo, {
                        nota: e.target.value === "" ? null : Number(e.target.value),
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
                    value={n.exame ?? ""}
                    onChange={(e) =>
                      editar(d.codigo, {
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
