import { useEffect, useState } from "react";
import { Badge, Card } from "../components/ui";
import { loadProfessor } from "../lib/data";
import { cn } from "../lib/cn";
import { sampleOtherCourses, sampleProfessores, sampleProjetos } from "../lib/sample-data";
import type { ProfessorPerfil, ProjetoResumo } from "../lib/types";

type Sub = "professores" | "projetos" | "cursos";

const TIPO_LABEL: Record<ProjetoResumo["tipo"], string> = {
  ENSINO: "Ensino",
  EXTENSAO: "Extensão",
  PESQUISA: "Pesquisa",
};
const TIPO_TONE: Record<ProjetoResumo["tipo"], "blue" | "green" | "violet"> = {
  ENSINO: "blue",
  EXTENSAO: "green",
  PESQUISA: "violet",
};

function ProjetoRow({ projeto }: { projeto: ProjetoResumo }) {
  return (
    <div className="rounded-lg border border-slate-200 p-2 text-sm dark:border-slate-800">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={TIPO_TONE[projeto.tipo]}>{TIPO_LABEL[projeto.tipo]}</Badge>
        <span className="font-medium">{projeto.titulo}</span>
      </div>
      <div className="text-xs text-slate-500 dark:text-slate-400">
        {projeto.inicio} → {projeto.fim}
        {projeto.ch ? ` · ${projeto.ch}h` : ""}
        {projeto.coordenador ? ` · ${projeto.coordenador}` : ""}
      </div>
    </div>
  );
}

function ProfessorDetail({ id }: { id: string }) {
  const [p, setP] = useState<ProfessorPerfil | undefined>(() =>
    sampleProfessores.find((x) => x.id === id),
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadProfessor(id)
      .then((data) => {
        if (alive && data) setP(data);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id]);

  if (!p) {
    return <Card>{loading ? "Carregando professor…" : "Professor não encontrado."}</Card>;
  }

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="text-lg font-semibold">{p.nome}</h2>
        {loading && <p className="text-xs text-slate-400">atualizando do portal…</p>}
        {p.formacao && (
          <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">
            {p.formacao}
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-1">
          {p.areas?.map((a) => (
            <Badge key={a} tone="slate">
              {a}
            </Badge>
          ))}
        </div>
        {p.lattesUrl && (
          <a
            className="mt-2 inline-block text-sm text-blue-600 hover:underline dark:text-blue-300"
            href={p.lattesUrl}
            target="_blank"
            rel="noreferrer"
          >
            Currículo Lattes →
          </a>
        )}
        <a
          className="mt-2 ml-3 inline-block text-sm text-blue-600 hover:underline dark:text-blue-300"
          href={`https://institucional.ufpel.edu.br/servidores/id/${p.id}`}
          target="_blank"
          rel="noreferrer"
        >
          ver no portal ↗
        </a>
      </Card>

      <Card>
        <h3 className="text-sm font-semibold">Projetos</h3>
        <div className="mt-2 space-y-2">
          {p.projetos.length === 0 && (
            <p className="text-xs text-slate-400">Sem projetos no período.</p>
          )}
          {p.projetos.map((pr) => (
            <ProjetoRow key={pr.id} projeto={pr} />
          ))}
        </div>
      </Card>

      <Card>
        <h3 className="text-sm font-semibold">Disciplinas ministradas</h3>
        <ul className="mt-2 space-y-1 text-sm">
          {p.disciplinas.map((di) => (
            <li key={`${di.codigo}-${di.periodo}`} className="flex justify-between gap-2">
              <span>
                <span className="tnum text-slate-400">{di.codigo}</span> · {di.nome}
              </span>
              <span className="shrink-0 text-slate-400">{di.periodo}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Professores() {
  const [sel, setSel] = useState<string | null>(sampleProfessores[0]?.id ?? null);
  return (
    <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <div className="space-y-2">
        {sampleProfessores.map((prof) => (
          <button
            key={prof.id}
            onClick={() => setSel(prof.id)}
            className={cn(
              "w-full rounded-xl border p-2 text-left text-sm transition active:scale-[0.99]",
              sel === prof.id
                ? "border-blue-400 bg-blue-50 dark:border-blue-700 dark:bg-blue-900/20"
                : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50",
            )}
          >
            <div className="truncate font-medium">{prof.nome}</div>
            <div className="truncate text-xs text-slate-500 dark:text-slate-400">
              {prof.areas?.join(" · ") ?? ""}
            </div>
          </button>
        ))}
      </div>
      {sel ? <ProfessorDetail id={sel} /> : <Card>Selecione um professor.</Card>}
    </div>
  );
}

function Projetos() {
  const tipos: ProjetoResumo["tipo"][] = ["PESQUISA", "EXTENSAO", "ENSINO"];
  return (
    <div className="space-y-4">
      {tipos.map((tipo) => {
        const itens = sampleProjetos.filter((p) => p.tipo === tipo);
        if (itens.length === 0) return null;
        return (
          <Card key={tipo}>
            <h3 className="mb-2 text-sm font-semibold">{TIPO_LABEL[tipo]}</h3>
            <div className="space-y-2">
              {itens.map((p) => (
                <ProjetoRow key={p.id} projeto={p} />
              ))}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function OutrosCursos() {
  const [sel, setSel] = useState(sampleOtherCourses[0]?.codigo ?? "");
  const c = sampleOtherCourses.find((x) => x.codigo === sel);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {sampleOtherCourses.map((co) => (
          <button
            key={co.codigo}
            onClick={() => setSel(co.codigo)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition active:scale-[0.97]",
              sel === co.codigo
                ? "bg-blue-600 text-white"
                : "border border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800",
            )}
          >
            {co.nome}
          </button>
        ))}
      </div>

      {c?.semestres.map((s) => (
        <Card key={s.numero}>
          <h3 className="mb-2 text-sm font-semibold">{s.numero}º semestre</h3>
          <ul className="space-y-1 text-sm">
            {s.disciplinas.map((d) => (
              <li key={d.codigo} className="flex flex-wrap items-center gap-2">
                <span className="tnum text-slate-400">{d.codigo}</span>
                <span>{d.nome}</span>
                <span className="text-xs text-slate-400">
                  {d.creditos}cr · {d.horas}h
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ))}

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Visualização das matrizes de outros cursos. No desktop, os dados vêm do portal.
      </p>
    </div>
  );
}

export function Ecosystem() {
  const [sub, setSub] = useState<Sub>("professores");
  const tabs: { id: Sub; label: string }[] = [
    { id: "professores", label: "Professores" },
    { id: "projetos", label: "Projetos" },
    { id: "cursos", label: "Outros cursos" },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Ecossistema</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Professores, projetos e outros cursos do portal.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setSub(t.id)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition active:scale-[0.97]",
              sub === t.id
                ? "bg-blue-600 text-white"
                : "border border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sub === "professores" && <Professores />}
      {sub === "projetos" && <Projetos />}
      {sub === "cursos" && <OutrosCursos />}
    </div>
  );
}
