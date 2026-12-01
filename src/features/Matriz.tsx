import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge, Button, Card, Input } from "../components/ui";
import { cn } from "../lib/cn";
import type { Course, Discipline, Turma } from "../lib/types";
import { useAppStore } from "../store/app-store";

const DAY_LABEL: Record<Turma["horarios"][number]["dia"], string> = {
  SEG: "Seg",
  TER: "Ter",
  QUA: "Qua",
  QUI: "Qui",
  SEX: "Sex",
  SAB: "Sáb",
};

function caraterTone(carater: Discipline["carater"]) {
  if (carater === "OBRIGATORIA") return "blue" as const;
  if (carater === "OPTATIVA") return "violet" as const;
  return "amber" as const;
}

function caraterLabel(carater: Discipline["carater"]) {
  if (carater === "OBRIGATORIA") return "Obrigatória";
  if (carater === "OPTATIVA") return "Optativa";
  return "Complementar";
}

/** Item da matriz com painel "engavetado" de turmas (slide para baixo). */
function DisciplineItem({
  disciplina,
  onOpen,
}: {
  disciplina: Discipline;
  onOpen: (codigo: string) => void;
}) {
  const { selecionadas, addSelecionada, removeSelecionada } = useAppStore();
  const [open, setOpen] = useState(false);
  const selecionada = selecionadas.find((s) => s.disciplinaCodigo === disciplina.codigo);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
      <button
        onClick={() => setOpen((o) => !o)}
        title={disciplina.nome}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition hover:bg-slate-50 active:scale-[0.995] dark:hover:bg-slate-800/50"
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{disciplina.nome}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Badge tone={caraterTone(disciplina.carater)}>{caraterLabel(disciplina.carater)}</Badge>
            <span className="tnum">{disciplina.codigo}</span>
            <span className="tnum">{disciplina.creditos} cr</span>
            <span className="tnum">{disciplina.horas}h</span>
            {disciplina.prerequisitos.length > 0 && (
              <Badge tone="amber">
                pré-req:{" "}
                {disciplina.prerequisitos.length > 3
                  ? `${disciplina.prerequisitos.length} disciplinas`
                  : disciplina.prerequisitos.join(", ")}
              </Badge>
            )}
            {selecionada && <Badge tone="green">na grade</Badge>}
          </div>
        </div>
        <ChevronDown
          size={16}
          className={cn("shrink-0 text-slate-400 transition-transform", open && "rotate-180")}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden"
          >
            <div className="space-y-2 border-t border-slate-100 px-3 py-2 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Turmas disponíveis
                </span>
                <button
                  onClick={() => onOpen(disciplina.codigo)}
                  className="text-xs text-blue-600 hover:underline dark:text-blue-300"
                >
                  página da disciplina →
                </button>
              </div>

              {disciplina.turmas.length === 0 && (
                <p className="text-xs text-slate-400">Sem turma ofertada.</p>
              )}

              {disciplina.turmas.map((t) => {
                const selected = selecionada?.turmaId === t.id;
                return (
                  <div
                    key={t.id}
                    className="flex flex-col gap-2 rounded-lg border border-slate-200 p-2 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{t.identificador}</span>
                        {!t.cursos.includes("3900") && <Badge tone="amber">outro curso</Badge>}
                        <span className="text-slate-500 dark:text-slate-400">
                          {t.horarios
                            .map((b) => `${DAY_LABEL[b.dia]} ${b.inicio}–${b.fim}`)
                            .join(" · ")}
                        </span>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {t.professores.map((p) => p.nome).join(", ") || "—"} ·{" "}
                        <span className="tnum">
                          {t.matriculados}/{t.vagas}
                        </span>
                      </div>
                    </div>
                    {selected ? (
                      <Button
                        variant="danger"
                        className="shrink-0"
                        onClick={() => removeSelecionada(disciplina.codigo)}
                      >
                        Remover
                      </Button>
                    ) : (
                      <Button
                        className="shrink-0"
                        onClick={() =>
                          addSelecionada({ disciplinaCodigo: disciplina.codigo, turmaId: t.id })
                        }
                      >
                        <Plus size={14} /> Adicionar turma
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Matriz({
  course,
  onOpen,
}: {
  course: Course;
  onOpen: (codigo: string) => void;
}) {
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const match = (d: Discipline) =>
      !query || d.nome.toLowerCase().includes(query) || d.codigo.includes(query);
    return {
      semestres: course.semestres.map((s) => ({
        numero: s.numero,
        disciplinas: s.disciplinas.filter(match),
      })),
      optativas: course.optativas.filter(match),
      complementares: course.complementares.filter(match),
    };
  }, [course, q]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Simulador de rematrícula</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Abra a disciplina para ver as turmas e adicionar por turma.
          </p>
        </div>
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nome ou código…"
          className="max-w-xs"
        />
      </header>

      {filtered.semestres.map((s) =>
        s.disciplinas.length === 0 ? null : (
          <section key={s.numero}>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {s.numero}º semestre
            </h2>
            <div className="space-y-2">
              {s.disciplinas.map((d) => (
                <DisciplineItem key={d.codigo} disciplina={d} onOpen={onOpen} />
              ))}
            </div>
          </section>
        ),
      )}

      {filtered.optativas.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Optativas
          </h2>
          <div className="space-y-2">
            {filtered.optativas.map((d) => (
              <DisciplineItem key={d.codigo} disciplina={d} onOpen={onOpen} />
            ))}
          </div>
        </section>
      )}

      {filtered.complementares.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Complementares
          </h2>
          <div className="space-y-2">
            {filtered.complementares.map((d) => (
              <DisciplineItem key={d.codigo} disciplina={d} onOpen={onOpen} />
            ))}
          </div>
        </section>
      )}

      <Card>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Dica: abra uma disciplina e use "Adicionar turma". Depois vá em <strong>Grade</strong> para
          ver os conflitos em tempo real.
        </p>
      </Card>
    </div>
  );
}
