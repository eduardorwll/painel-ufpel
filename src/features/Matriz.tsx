import { useMemo, useState } from "react";
import { Badge, Button, Card, Input, Select } from "../components/ui";
import type { Course, Discipline } from "../lib/types";
import { useAppStore } from "../store/app-store";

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

function DisciplineRow({
  disciplina,
  onOpen,
}: {
  disciplina: Discipline;
  onOpen: (codigo: string) => void;
}) {
  const { selecionadas, addSelecionada, removeSelecionada } = useAppStore();
  const selected = selecionadas.find((s) => s.disciplinaCodigo === disciplina.codigo);
  const [turmaId, setTurmaId] = useState(disciplina.turmas[0]?.id ?? "");

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <button
          onClick={() => onOpen(disciplina.codigo)}
          className="truncate text-left text-sm font-medium hover:text-blue-600 dark:hover:text-blue-300"
        >
          {disciplina.nome}
        </button>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Badge tone={caraterTone(disciplina.carater)}>{caraterLabel(disciplina.carater)}</Badge>
          <span className="tnum">{disciplina.codigo}</span>
          <span className="tnum">{disciplina.creditos} cr</span>
          <span className="tnum">{disciplina.horas}h</span>
          {disciplina.prerequisitos.length > 0 && (
            <span>· pré-req: {disciplina.prerequisitos.join(", ")}</span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {disciplina.turmas.length > 0 ? (
          <>
            <Select
              value={turmaId}
              onChange={(e) => setTurmaId(e.target.value)}
              className="w-28"
              aria-label="Turma"
            >
              {disciplina.turmas.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.identificador} · {t.horarios[0]?.dia ?? ""}
                </option>
              ))}
            </Select>
            {selected ? (
              <Button variant="danger" onClick={() => removeSelecionada(disciplina.codigo)}>
                Remover
              </Button>
            ) : (
              <Button
                onClick={() =>
                  addSelecionada({
                    disciplinaCodigo: disciplina.codigo,
                    turmaId: turmaId || disciplina.turmas[0].id,
                  })
                }
              >
                Adicionar
              </Button>
            )}
          </>
        ) : (
          <span className="text-xs text-slate-400">sem turma ofertada</span>
        )}
      </div>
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
          <h1 className="text-2xl font-semibold tracking-tight">Matriz curricular</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {course.nome} · disciplina, caráter, créditos e pré-requisitos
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
                <DisciplineRow key={d.codigo} disciplina={d} onOpen={onOpen} />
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
              <DisciplineRow key={d.codigo} disciplina={d} onOpen={onOpen} />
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
              <DisciplineRow key={d.codigo} disciplina={d} onOpen={onOpen} />
            ))}
          </div>
        </section>
      )}

      <Card>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Dica: adicione disciplinas e abra a aba <strong>Grade</strong> para ver conflitos. Ao abrir
          o nome, você vê a página da disciplina.
        </p>
      </Card>
    </div>
  );
}
