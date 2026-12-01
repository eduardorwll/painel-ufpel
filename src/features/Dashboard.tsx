import { AlertTriangle, ArrowRight, BookOpen, CalendarDays, GraduationCap } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { Course } from "../lib/types";
import { allDisciplines } from "../lib/sample-data";
import { inTauri, scrapeCourse } from "../lib/data";
import { cargaHorariaSemanal, computeConflitos, resolveGrade, totalCreditos } from "../lib/grade";
import { situacao } from "../lib/grade-rules";
import { useAppStore } from "../store/app-store";
import { Badge, Button, Card, ProgressBar, Reveal } from "../components/ui";
import type { TabId } from "../components/Sidebar";

export function Dashboard({
  course,
  onNavigate,
}: {
  course: Course;
  onNavigate: (t: TabId) => void;
}) {
  const { semestreAtual, selecionadas, notas, tetoCreditos } = useAppStore();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const obrigatorias = course.semestres
    .flatMap((s) => s.disciplinas)
    .filter((d) => d.carater === "OBRIGATORIA");

  const aprovadas = new Set(
    notas.filter((n) => situacao(n.nota, n.exame) === "APROVADO").map((n) => n.disciplinaCodigo),
  );
  const cursadasCod = aprovadas;
  const cursadasHoras = allDisciplines(course)
    .filter((d) => cursadasCod.has(d.codigo))
    .reduce((acc, d) => acc + d.horas, 0);

  const totalObrigHoras = obrigatorias.reduce((acc, d) => acc + d.horas, 0);
  const grade = resolveGrade(course, selecionadas);
  const conflitos = computeConflitos(course, selecionadas, {
    cursadas: [...cursadasCod],
    tetoCreditos,
  });
  const bloqueantes = conflitos.filter((c) => c.severidade === "BLOQUEANTE").length;
  const creditos = totalCreditos(grade);
  const carga = cargaHorariaSemanal(grade);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Visão geral</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {course.nome} · semestre atual {semestreAtual}
        </p>
      </header>

      <Reveal>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500 dark:text-slate-400">Progresso (horas)</span>
            <GraduationCap size={18} className="text-blue-600" />
          </div>
          <p className="tnum mt-2 text-2xl font-semibold">
            {cursadasHoras}
            <span className="text-sm font-normal text-slate-400"> / {totalObrigHoras}h</span>
          </p>
          <ProgressBar value={cursadasHoras} max={totalObrigHoras} />
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500 dark:text-slate-400">Disciplinas na grade</span>
            <CalendarDays size={18} className="text-violet-600" />
          </div>
          <p className="tnum mt-2 text-2xl font-semibold">{grade.length}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">carga {carga}h/semana</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500 dark:text-slate-400">Créditos</span>
            <BookOpen size={18} className="text-emerald-600" />
          </div>
          <p className="tnum mt-2 text-2xl font-semibold">
            {creditos}
            <span className="text-sm font-normal text-slate-400"> / {tetoCreditos}</span>
          </p>
          <ProgressBar value={creditos} max={tetoCreditos} />
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500 dark:text-slate-400">Conflitos</span>
            <AlertTriangle
              size={18}
              className={bloqueantes > 0 ? "text-rose-600" : "text-slate-400"}
            />
          </div>
          <p className="tnum mt-2 text-2xl font-semibold">
            {bloqueantes > 0 ? (
              <span className="text-rose-600">{bloqueantes} bloqueante(s)</span>
            ) : (
              <span className="text-emerald-600">Nenhum</span>
            )}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{conflitos.length} aviso(s)</p>
        </Card>
      </div>
      </Reveal>

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Dados do portal</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {inTauri
              ? (msg ?? "Varredura sob demanda do portal da UFPel (matriz + turmas).")
              : "No navegador, usando dados de exemplo. No desktop, varre o portal de verdade."}
          </p>
        </div>
        <Button
          disabled={!inTauri || busy}
          onClick={async () => {
            setBusy(true);
            try {
              const r = await scrapeCourse();
              setMsg(r ? `Atualizado: ${r.disciplinas} disciplinas.` : null);
              await qc.invalidateQueries({ queryKey: ["course"] });
            } catch (e) {
              setMsg("Falha ao atualizar: " + (e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Atualizando…" : "Atualizar do portal"}
        </Button>
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Atalhos</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Monte a grade e verifique conflitos em tempo real.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => onNavigate("matriz")} variant="outline">
            Ver matriz
          </Button>
          <Button onClick={() => onNavigate("grade")}>
            Abrir grade <ArrowRight size={16} />
          </Button>
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Stack (MVP)</h2>
        <div className="flex flex-wrap gap-2">
          <Badge tone="blue">Framer Motion</Badge>
          <Badge tone="violet">SQLite + Rust</Badge>
          <Badge tone="green">OAuth Google</Badge>
          <Badge tone="amber">IA opcional</Badge>
          <Badge tone="slate">bun</Badge>
        </div>
      </Card>
    </div>
  );
}
