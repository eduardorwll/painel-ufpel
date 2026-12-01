import { Badge, Card } from "../components/ui";
import { findDiscipline } from "../lib/sample-data";
import type { Course, Discipline } from "../lib/types";

function caraterTone(carater: Discipline["carater"]) {
  if (carater === "OBRIGATORIA") return "blue" as const;
  if (carater === "OPTATIVA") return "violet" as const;
  return "amber" as const;
}

export function Disciplina({
  course,
  codigo,
  onBack,
}: {
  course: Course;
  codigo: string | null;
  onBack: () => void;
}) {
  const disciplina = codigo ? findDiscipline(course, codigo) : undefined;

  if (!disciplina) {
    return (
      <div className="flex h-full items-center justify-center">
        <Card className="text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Selecione uma disciplina na aba <strong>Matriz</strong> para ver os detalhes.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button
            onClick={onBack}
            className="mb-1 text-xs text-blue-600 hover:underline dark:text-blue-300"
          >
            ← voltar
          </button>
          <h1 className="text-2xl font-semibold tracking-tight">{disciplina.nome}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Badge tone={caraterTone(disciplina.carater)}>
              {disciplina.carater === "OBRIGATORIA"
                ? "Obrigatória"
                : disciplina.carater === "OPTATIVA"
                  ? "Optativa"
                  : "Complementar"}
            </Badge>
            <span className="tnum">{disciplina.codigo}</span>
            <span className="tnum">{disciplina.creditos} créditos</span>
            <span className="tnum">{disciplina.horas}h</span>
            {disciplina.semestre && <span>{disciplina.semestre}º semestre sugerido</span>}
            <a
              href={`https://institucional.ufpel.edu.br/disciplinas/cod/${disciplina.codigo}`}
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 hover:underline dark:text-blue-300"
            >
              ver no portal ↗
            </a>
          </div>
        </div>
      </header>

      {disciplina.prerequisitos.length > 0 && (
        <Card>
          <h2 className="text-sm font-semibold">Pré-requisitos</h2>
          <div className="mt-1 flex flex-wrap gap-1">
            {disciplina.prerequisitos.map((p) => (
              <Badge key={p} tone="amber">
                {p}
              </Badge>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-sm font-semibold">Ementa</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {disciplina.ementa ?? "Ementa não disponível nos dados de exemplo."}
          </p>
        </Card>
        <Card>
          <h2 className="text-sm font-semibold">Objetivos</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {disciplina.objetivos ?? "Objetivos não disponíveis nos dados de exemplo."}
          </p>
        </Card>
      </div>

      {disciplina.conteudo && (
        <Card>
          <h2 className="text-sm font-semibold">Conteúdo programático</h2>
          <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">
            {disciplina.conteudo}
          </p>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-sm font-semibold">Bibliografia básica</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
            {(disciplina.bibliografiaBasica ?? []).map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="text-sm font-semibold">Bibliografia complementar</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
            {(disciplina.bibliografiaComplementar ?? []).map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <h2 className="mb-2 text-sm font-semibold">Turmas ofertadas</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-1 pr-3">Turma</th>
                <th className="py-1 pr-3">Horário</th>
                <th className="py-1 pr-3">Professor</th>
                <th className="py-1 pr-3">Lotação</th>
                <th className="py-1">Curso</th>
              </tr>
            </thead>
            <tbody>
              {disciplina.turmas.map((t) => {
                const pct = t.vagas > 0 ? Math.round((t.matriculados / t.vagas) * 100) : 0;
                return (
                  <tr key={t.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-1.5 pr-3 font-medium">{t.identificador}</td>
                    <td className="py-1.5 pr-3 text-slate-600 dark:text-slate-300">
                      {t.horarios.map((b) => `${b.dia} ${b.inicio}–${b.fim}`).join(" · ")}
                    </td>
                    <td className="py-1.5 pr-3 text-slate-600 dark:text-slate-300">
                      {t.professores.map((p) => p.nome).join(", ")}
                    </td>
                    <td className="py-1.5 pr-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div className="h-full bg-blue-600" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="tnum text-xs text-slate-500">
                          {t.matriculados}/{t.vagas}
                        </span>
                      </div>
                    </td>
                    <td className="py-1.5 text-xs text-slate-500">
                      {t.cursos.includes("3900") ? "Ciência da Computação" : t.cursos.join(", ")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
