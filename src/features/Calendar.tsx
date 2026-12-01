import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CalendarDays, Download, ExternalLink, GripVertical, History, Plus, Save, Trash2, TriangleAlert } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Input, Select } from "../components/ui";
import { cn } from "../lib/cn";
import { cargaHorariaSemanal, computeConflitos, registrarDisciplina, resolveGrade, totalCreditos } from "../lib/grade";
import { generateICS } from "../lib/ics";
import { exportIcs, inTauri, saveGradeOficial } from "../lib/data";
import { allDisciplines, findDiscipline } from "../lib/sample-data";
import { getDisciplinaPorId, listDisciplinas, type DisciplinaResumo } from "../lib/portal";
import { Historico } from "./Historico";
import type { AcademicCalendar, Course, Dia, Discipline } from "../lib/types";
import { useAppStore } from "../store/app-store";
import { GoogleCard } from "./Google";

const DAYS: Dia[] = ["SEG", "TER", "QUA", "QUI", "SEX"];
const DAY_LABEL: Record<Dia, string> = {
  SEG: "Seg",
  TER: "Ter",
  QUA: "Qua",
  QUI: "Qui",
  SEX: "Sex",
  SAB: "Sáb",
};
const START_HOUR = 8;
const END_HOUR = 19;
const PX_PER_MIN = 1;
const GRID_H = (END_HOUR - START_HOUR) * 60;
const COLORS = [
  "bg-blue-600",
  "bg-violet-600",
  "bg-emerald-600",
  "bg-amber-600",
  "bg-rose-600",
  "bg-cyan-600",
  "bg-fuchsia-600",
  "bg-lime-700",
];

const minutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const topOf = (t: string) => Math.max(0, (minutes(t) - START_HOUR * 60) * PX_PER_MIN);
const heightOf = (a: string, b: string) => Math.max(22, (minutes(b) - minutes(a)) * PX_PER_MIN);

/** Pill inteira arrastável (não só o grip). */
function DraggableRow({ id, children }: { id: string; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id });
  const style = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    position: "relative" as const,
    zIndex: isDragging ? 999 : undefined,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        "flex cursor-grab items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1.5 active:cursor-grabbing dark:border-slate-800 dark:bg-slate-900",
        isDragging && "opacity-60 shadow-lg",
      )}
    >
      <GripVertical size={14} className="shrink-0 text-slate-400" />
      {children}
    </div>
  );
}

function DroppableGrid({ children }: { children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: "grid" });
  return (
    <div
      ref={setNodeRef}
      data-testid="drop-grid"
      className={cn(
        "rounded-xl transition",
        isOver &&
          "ring-4 ring-[#00408f]/60 ring-offset-2 bg-[#00408f]/5 dark:bg-[#00408f]/10 dark:ring-offset-slate-950",
      )}
    >
      {children}
    </div>
  );
}

function Group({
  titulo,
  itens,
  onAdd,
}: {
  titulo: string;
  itens: Discipline[];
  onAdd: (d: Discipline) => void;
}) {
  if (itens.length === 0) return null;
  return (
    <div>
      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {titulo}
      </p>
      <div className="space-y-1.5">
        {itens.map((d) => (
          <DraggableRow key={d.codigo} id={d.codigo}>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{d.nome}</p>
              <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                {d.codigo} · {d.creditos}cr
              </p>
            </div>
            <button
              onClick={() => onAdd(d)}
              className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-blue-600 active:scale-[0.95] dark:hover:bg-slate-800"
              aria-label="Adicionar"
              title="Adicionar à grade"
            >
              <Plus size={14} />
            </button>
          </DraggableRow>
        ))}
      </div>
    </div>
  );
}

export function Calendar({
  course,
  calendar,
  mode = "grade",
  onNavigate,
}: {
  course: Course;
  calendar: AcademicCalendar;
  mode?: "grade" | "simulador";
  onNavigate?: (tab: "matriz" | "grade") => void;
}) {
  const { selecionadas, addSelecionada, removeSelecionada, setTurma, clearGrade, tetoCreditos, semestreAtual, notas, editandoSemestre, setEditandoSemestre } =
    useAppStore();
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [histOpen, setHistOpen] = useState(false);
  const [googleOpen, setGoogleOpen] = useState(false);
  const [aba, setAba] = useState<"meu" | "outros">("meu");
  const [outros, setOutros] = useState<DisciplinaResumo[]>([]);

  async function salvarOficial() {
    // Ao editar um semestre passado, grava NELE (nunca no atual) — com 2ª confirmação.
    const alvo = editandoSemestre ?? semestreAtual;
    if (
      editandoSemestre !== null &&
      !window.confirm(`Sobrescrever a grade oficial do ${editandoSemestre}º semestre?`)
    ) {
      return;
    }
    const itens = selecionadas.map((s) => ({
      disciplinaCodigo: s.disciplinaCodigo,
      turmaId: s.turmaId,
    }));
    const notasReg = notas.map((n) => ({
      disciplinaCodigo: n.disciplinaCodigo,
      periodo: n.periodo,
      nota: n.nota,
      exame: n.exame,
    }));
    const r = await saveGradeOficial(alvo, itens, notasReg);
    setMsg(
      r
        ? `Grade oficial do ${alvo}º semestre salva.`
        : "Salvar grade oficial está disponível no desktop.",
    );
    if (r) setEditandoSemestre(null);
  }

  const grade = resolveGrade(course, selecionadas);
  const conflitos = computeConflitos(course, selecionadas, { tetoCreditos });
  const bloqueantes = conflitos.filter((c) => c.severidade === "BLOQUEANTE").length;
  const creditos = totalCreditos(grade);
  const carga = cargaHorariaSemanal(grade);

  const hasConflict = (codigo: string) =>
    conflitos.some((c) => c.tipo === "HORARIO" && (c.a.includes(codigo) || c.b?.includes(codigo)));

  const colorIndex = new Map(grade.map((s, i) => [s.disciplina.codigo, i]));

  const grupos = useMemo(() => {
    const query = q.trim().toLowerCase();
    const match = (d: Discipline) =>
      d.turmas.length > 0 &&
      (!query || d.nome.toLowerCase().includes(query) || d.codigo.includes(query));
    return {
      semestres: course.semestres
        .map((s) => ({ titulo: `${s.numero}º semestre`, itens: s.disciplinas.filter(match) }))
        .filter((g) => g.itens.length > 0),
      optativas: course.optativas.filter(match),
      complementares: course.complementares.filter(match),
    };
  }, [course, q]);

  const codigosCurso = useMemo(
    () => new Set(allDisciplines(course).map((d) => d.codigo)),
    [course],
  );
  const outrosFiltrados = useMemo(() => {
    const query = q.trim().toLowerCase();
    return outros
      .filter(
        (d) =>
          !codigosCurso.has(d.codigo) &&
          (!query || d.nome.toLowerCase().includes(query) || d.codigo.includes(query)),
      )
      .slice(0, 100);
  }, [outros, codigosCurso, q]);

  useEffect(() => {
    if (mode !== "simulador" || aba !== "outros" || outros.length > 0) return;
    void listDisciplinas()
      .then(setOutros)
      .catch(() => setOutros([]));
  }, [mode, aba, outros.length]);

  async function addOutro(item: DisciplinaResumo) {
    const d = await getDisciplinaPorId(item.id);
    if (d?.turmas[0]) {
      registrarDisciplina(d);
      addSelecionada({ disciplinaCodigo: d.codigo, turmaId: d.turmas[0].id });
    }
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  function onDragEnd(e: DragEndEvent) {
    if (e.over?.id !== "grid") return;
    const d = findDiscipline(course, String(e.active.id));
    if (d?.turmas[0]) addSelecionada({ disciplinaCodigo: d.codigo, turmaId: d.turmas[0].id });
  }

  function add(d: Discipline) {
    if (d.turmas[0]) addSelecionada({ disciplinaCodigo: d.codigo, turmaId: d.turmas[0].id });
  }

  async function exportICS() {
    const events = grade.map((s) => ({
      uid: `${s.disciplina.codigo}-${s.turma.identificador}`,
      summary: `${s.disciplina.nome} (${s.turma.identificador})`,
      description: `Prof.: ${s.turma.professores.map((p) => p.nome).join(", ") || "—"}`,
      blocks: s.turma.horarios,
      start: calendar.inicio,
      end: calendar.fim,
      recessos: calendar.recessos,
    }));
    const ics = generateICS(events, {
      facultativos: calendar.facultativos,
      exames: calendar.exames,
    });
    if (inTauri) {
      const saved = await exportIcs(ics, "e-ufpel.ics");
      setMsg(saved ? `Arquivo salvo em ${saved}` : "Exportação cancelada.");
      return;
    }
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "e-ufpel.ics";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{mode === "simulador" ? "Simulador de rematrícula" : "Grade semanal"}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {grade.length} disciplina(s) · {creditos} créditos · {carga}h/semana
          </p>
          {/* Origem visível (Task 10): abre o calendário oficial da CRA. */}
          <a
            href="https://wp.ufpel.edu.br/cra/calendarios-academicos/"
            target="_blank"
            rel="noreferrer"
            title="Abrir o calendário acadêmico oficial da UFPel"
            className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 transition hover:text-[#00408f] dark:text-slate-400 dark:hover:text-blue-300"
          >
            <ExternalLink size={12} /> Calendário oficial {calendar.ano}
          </a>
        </div>
        <div className="flex flex-wrap gap-2">
          {mode === "grade" ? (
            <>
              <Button variant="outline" onClick={exportICS} disabled={grade.length === 0}>
                <Download size={16} /> Exportar .ics
              </Button>
              <Button variant="outline" onClick={() => setGoogleOpen((v) => !v)}>
                <CalendarDays size={16} /> Google Calendar
              </Button>
              <Button variant="outline" onClick={() => setHistOpen((v) => !v)}>
                <History size={16} /> Histórico
              </Button>
            </>
          ) : (
            <>
              <Button onClick={salvarOficial} disabled={grade.length === 0}>
                <Save size={16} /> Salvar grade oficial
              </Button>
              <Button variant="ghost" onClick={clearGrade} disabled={grade.length === 0}>
                <Trash2 size={16} /> Limpar
              </Button>
            </>
          )}
        </div>
      </header>

      {msg && <p className="text-xs text-slate-500 dark:text-slate-400">{msg}</p>}

      {mode === "grade" && googleOpen && <GoogleCard course={course} calendar={calendar} />}

      {editandoSemestre !== null && (
        <Card className="flex flex-wrap items-center justify-between gap-2 border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30">
          <p className="text-sm text-blue-900 dark:text-blue-200">
            Editando a grade oficial do <strong>{editandoSemestre}º semestre</strong>.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setEditandoSemestre(null);
              clearGrade();
            }}
          >
            Sair da edição
          </Button>
        </Card>
      )}

      {conflitos.length > 0 && (
        <Card className="border-amber-300 bg-amber-50 dark:border-amber-700/50 dark:bg-amber-950/30">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-200">
            <TriangleAlert size={16} /> {bloqueantes} conflito(s) bloqueante(s) ·{" "}
            {conflitos.length} aviso(s)
          </div>
          <ul className="mt-2 space-y-1">
            {conflitos.map((c, i) => (
              <li key={i} className="text-xs text-amber-800 dark:text-amber-200">
                <Badge tone={c.severidade === "BLOQUEANTE" ? "red" : "amber"}>{c.tipo}</Badge>{" "}
                {c.mensagem} {c.b ? `(${c.a} ↔ ${c.b})` : ""}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* O DndContext precisa envolver a lista E a grade: o DroppableGrid vive na coluna direita. */}
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div
          className={cn(
            "grid gap-4",
            mode === "simulador"
              ? "lg:grid-cols-[380px_1fr]"
              : histOpen
                ? "lg:grid-cols-[minmax(0,1fr)_320px]"
                : "grid-cols-1",
          )}
        >
          {mode === "simulador" && (
          <div className="space-y-3">
            <Card>
              <h2 className="mb-2 text-sm font-semibold">Adicionar (arraste a pill)</h2>
              {mode === "simulador" && (
                <div className="mb-2 flex gap-1 rounded-lg bg-slate-100 p-1 text-xs dark:bg-slate-800">
                  <button
                    onClick={() => setAba("meu")}
                    className={cn(
                      "flex-1 rounded-md px-2 py-1 transition",
                      aba === "meu"
                        ? "bg-white font-semibold shadow-sm dark:bg-slate-900"
                        : "text-slate-500",
                    )}
                  >
                    Meu curso
                  </button>
                  <button
                    onClick={() => setAba("outros")}
                    className={cn(
                      "flex-1 rounded-md px-2 py-1 transition",
                      aba === "outros"
                        ? "bg-white font-semibold shadow-sm dark:bg-slate-900"
                        : "text-slate-500",
                    )}
                  >
                    Outros cursos
                  </button>
                </div>
              )}
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Filtrar disciplinas…"
                className="mb-2"
              />
              {mode === "simulador" && aba === "outros" ? (
                <div data-testid="outros-cursos" className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
                  {outrosFiltrados.length === 0 && (
                    <p className="text-xs text-slate-500">Nenhuma disciplina de outros cursos.</p>
                  )}
                  {outrosFiltrados.map((d) => (
                    <div
                      key={d.codigo}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1.5 dark:border-slate-800"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium">{d.nome}</p>
                        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                          {d.codigo} · {d.creditos}cr
                        </p>
                      </div>
                      <button
                        onClick={() => void addOutro(d)}
                        aria-label="Adicionar"
                        className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-blue-600 active:scale-[0.95] dark:hover:bg-slate-800"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                  {grupos.semestres.map((g) => (
                    <Group key={g.titulo} titulo={g.titulo} itens={g.itens} onAdd={add} />
                  ))}
                  <Group titulo="Optativas" itens={grupos.optativas} onAdd={add} />
                  <Group titulo="Complementares" itens={grupos.complementares} onAdd={add} />
                </div>
              )}
            </Card>

          <Card>
            <h2 className="mb-2 text-sm font-semibold">Minha grade</h2>
            {grade.length === 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nenhuma disciplina selecionada.
              </p>
            )}
            <div className="space-y-2">
              {grade.map((s) => (
                <div
                  key={s.disciplina.codigo}
                  className="rounded-lg border border-slate-200 p-2 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-medium">{s.disciplina.nome}</span>
                    <Button
                      variant="ghost"
                      className="px-1.5 py-0.5"
                      onClick={() => removeSelecionada(s.disciplina.codigo)}
                      aria-label="Remover"
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                  {s.disciplina.turmas.length > 1 && (
                    <Select
                      value={s.turma.id}
                      onChange={(e) => setTurma(s.disciplina.codigo, e.target.value)}
                      className="mt-1"
                    >
                      {s.disciplina.turmas.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.identificador} ·{" "}
                          {t.horarios.map((b) => `${DAY_LABEL[b.dia]} ${b.inicio}`).join(" / ")}
                          {t.cursos.includes("3900") ? "" : " (outro curso)"}
                        </option>
                      ))}
                    </Select>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
          )}

        <Card className="overflow-x-auto">
          <div className="min-w-[560px]">
            <div className="flex">
              <div className="w-12 shrink-0" />
              {DAYS.map((day) => (
                <div
                  key={day}
                  className="flex-1 border-l border-slate-200 py-1 text-center text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400"
                >
                  {DAY_LABEL[day]}
                </div>
              ))}
            </div>
            <DroppableGrid>
              <div className="flex">
                <div className="w-12 shrink-0">
                  {Array.from({ length: END_HOUR - START_HOUR }).map((_, i) => (
                    <div key={i} className="relative h-[60px] text-[10px] text-slate-400">
                      <span className="absolute -top-1 right-1">{START_HOUR + i}:00</span>
                    </div>
                  ))}
                </div>
                {DAYS.map((day) => (
                  <div
                    key={day}
                    className="relative flex-1 border-l border-slate-200 dark:border-slate-800"
                    style={{ height: GRID_H }}
                  >
                    {Array.from({ length: END_HOUR - START_HOUR }).map((_, i) => (
                      <div
                        key={i}
                        className="absolute inset-x-0 border-t border-slate-100 dark:border-slate-800/60"
                        style={{ top: i * 60 }}
                      />
                    ))}
                    {grade.flatMap((s) =>
                      s.turma.horarios
                        .filter((b) => b.dia === day)
                        .map((b, idx) => {
                          const color =
                            COLORS[(colorIndex.get(s.disciplina.codigo) ?? 0) % COLORS.length];
                          return (
                            <div
                              key={`${s.disciplina.codigo}-${idx}`}
                              title={s.disciplina.nome}
                              style={{ top: topOf(b.inicio), height: heightOf(b.inicio, b.fim) }}
                              className={cn(
                                "absolute inset-x-1 overflow-hidden rounded-lg px-2 py-1 text-[11px] leading-tight text-white shadow",
                                color,
                                hasConflict(s.disciplina.codigo) && "ring-2 ring-rose-300",
                              )}
                            >
                              <div className="truncate font-semibold">{s.disciplina.nome}</div>
                              <div className="truncate opacity-90">
                                {s.turma.identificador} · {b.inicio}–{b.fim}
                              </div>
                            </div>
                          );
                        }),
                    )}
                  </div>
                ))}
              </div>
            </DroppableGrid>
          </div>
        </Card>

        {mode === "grade" && histOpen && (
          <Card className="space-y-2">
            <Historico onOpenGrade={() => onNavigate?.("matriz")} />
          </Card>
        )}
        </div>
      </DndContext>
    </div>
  );
}
