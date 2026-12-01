import { AlertTriangle, ArrowRight, BookOpen, CalendarDays, GraduationCap } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { Course } from "../lib/types";
import { allDisciplines } from "../lib/sample-data";
import { inTauri, listCursos, scrapeCourse } from "../lib/data";
import { listDisciplinas, listProjetos, listServidores, listUnidades } from "../lib/portal";
import { cargaHorariaSemanal, computeConflitos, resolveGrade, totalCreditos } from "../lib/grade";
import { situacao } from "../lib/grade-rules";
import { useAppStore } from "../store/app-store";
import { Button, Card, ProgressBar, Reveal } from "../components/ui";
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
  const [moduloMsg, setModuloMsg] = useState<string | null>(null);
  const [moduloBusy, setModuloBusy] = useState<string | null>(null);

  const MODULOS: { nome: string; desc: string; run: () => Promise<unknown[]> }[] = [
    { nome: "Cursos", desc: "busca todos os cursos e salva em cache", run: listCursos },
    { nome: "Disciplinas", desc: "índice de disciplinas ofertadas", run: listDisciplinas },
    { nome: "Professores", desc: "servidores e Lattes sob demanda", run: listServidores },
    { nome: "Projetos", desc: "projetos, equipe e financeiro", run: listProjetos },
    { nome: "Unidades", desc: "unidades e hierarquia", run: listUnidades },
  ];

  async function rodarModulo(m: { nome: string; run: () => Promise<unknown[]> }) {
    setModuloBusy(m.nome);
    setModuloMsg(null);
    try {
      const r = await m.run();
      setModuloMsg(`${m.nome}: ${r.length} item(ns) em cache.`);
    } catch (e) {
      setModuloMsg(`${m.nome}: falhou (${(e as Error).message})`);
    } finally {
      setModuloBusy(null);
    }
  }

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
          {course.nome} · semestre atual {Math.min(semestreAtual, course.semestres.length)}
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

      <Card className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Módulos de scraping</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Atualize cada base sob demanda (cache com validade de 1 dia).
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {MODULOS.map((m) => (
            <button
              key={m.nome}
              onClick={() => void rodarModulo(m)}
              disabled={moduloBusy === m.nome}
              className="rounded-xl border border-slate-200 p-3 text-left transition hover:border-[#00408f] hover:bg-slate-50 active:scale-[0.995] disabled:opacity-60 dark:border-slate-800 dark:hover:bg-slate-800/50"
            >
              <p className="text-sm font-medium">
                {m.nome}
                {moduloBusy === m.nome ? "…" : ""}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{m.desc}</p>
            </button>
          ))}
        </div>
        {moduloMsg && <p className="text-xs text-slate-500 dark:text-slate-400">{moduloMsg}</p>}
      </Card>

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
            Abrir simulador
          </Button>
          <Button onClick={() => onNavigate("grade")}>
            Abrir grade <ArrowRight size={16} />
          </Button>
        </div>
      </Card>

    </div>
  );
}
