import { Sparkles, ToggleLeft, ToggleRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge, Button, Card, Field, Select } from "../components/ui";
import { cargaHorariaSemanal, computeConflitos, resolveGrade, totalCreditos } from "../lib/grade";
import { situacao } from "../lib/grade-rules";
import type { Course } from "../lib/types";
import { useAppStore } from "../store/app-store";

const OPENCODE_MODELS = [
  "opencode-go/deepseek-v4-pro",
  "opencode-go/deepseek-v4.1-flash",
  "opencode-go/qwen4-max",
  "opencode-go/kimi-k3.1-pro",
  "opencode-go/gpt-6-luna",
  "opencode-go/gemini-4-argon",
  "opencode-go/claude-haiku-5-5",
  "opencode-go/grok-4.7",
  "opencode-go/glm-5.3",
  "opencode-go/minimax-m3.1-flash",
];

const GEMINI_MODELS = ["gemini-4-argon", "gemini-2.5-pro", "gemini-2.5-flash"];

export function Cockpit({ course }: { course: Course }) {
  const { selecionadas, notas, self, tetoCreditos } = useAppStore();
  const [aiEnabled, setAiEnabled] = useState(false);
  const [provider, setProvider] = useState<"opencode-go" | "gemini">("opencode-go");
  const [model, setModel] = useState(OPENCODE_MODELS[0]);

  const grade = resolveGrade(course, selecionadas);
  const conflitos = computeConflitos(course, selecionadas, { tetoCreditos });
  const creditos = totalCreditos(grade);
  const carga = cargaHorariaSemanal(grade);

  const models = provider === "opencode-go" ? OPENCODE_MODELS : GEMINI_MODELS;

  const insights = useMemo(() => {
    const out: string[] = [];
    const bloqueantes = conflitos.filter((c) => c.severidade === "BLOQUEANTE");
    if (bloqueantes.length > 0) out.push(`${bloqueantes.length} conflito(s) de horário bloqueante(s) na grade.`);
    const pend = conflitos.filter((c) => c.tipo === "PRE_REQ");
    if (pend.length > 0) out.push(`${pend.length} disciplina(s) com pré-requisito pendente.`);
    if (creditos > tetoCreditos) out.push(`Carga de ${creditos} créditos acima do teto (${tetoCreditos}).`);
    if (carga > 24) out.push(`Carga semanal alta: ${carga}h de aula.`);
    const aprovadas = notas.filter((n) => situacao(n.nota, n.exame) === "APROVADO").length;
    if (notas.length > 0) out.push(`${aprovadas}/${notas.length} disciplina(s) com nota lançada já aprovada(s).`);
    const baixaConfianca = Object.entries(self).filter(([, v]) => v.confianca <= 2);
    if (baixaConfianca.length > 0) out.push(`${baixaConfianca.length} disciplina(s) com baixa autoconfiança.`);
    if (out.length === 0) out.push("Nada crítico no momento. Continue planejando o semestre.");
    return out;
  }, [conflitos, creditos, tetoCreditos, carga, notas, self]);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Cockpit</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            O que precisa de atenção, com métricas de dados e autopercepção.
          </p>
        </div>
        <Button variant="outline" onClick={() => setAiEnabled((v) => !v)}>
          {aiEnabled ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
          IA {aiEnabled ? "ligada" : "desligada"}
        </Button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <p className="text-sm text-slate-500 dark:text-slate-400">Conflitos</p>
          <p className="tnum mt-1 text-2xl font-semibold">{conflitos.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500 dark:text-slate-400">Créditos</p>
          <p className="tnum mt-1 text-2xl font-semibold">{creditos}</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500 dark:text-slate-400">Carga semanal</p>
          <p className="tnum mt-1 text-2xl font-semibold">{carga}h</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500 dark:text-slate-400">Autopercepção</p>
          <p className="tnum mt-1 text-2xl font-semibold">
            {Object.keys(self).length} <span className="text-sm font-normal text-slate-400">registros</span>
          </p>
        </Card>
      </div>

      <Card>
        <div className="mb-2 flex items-center gap-2">
          <Sparkles size={16} className="text-blue-600" />
          <h2 className="text-sm font-semibold">Insights</h2>
          <Badge tone={aiEnabled ? "violet" : "slate"}>{aiEnabled ? "IA" : "determinístico"}</Badge>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
          {insights.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
        {aiEnabled && (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            No desktop, os insights usam {provider} / {model} com a chave no keyring do SO.
            Nesta demo (navegador), o fallback determinístico é exibido.
          </p>
        )}
      </Card>

      {aiEnabled && (
        <Card className="grid gap-3 sm:grid-cols-2">
          <Field label="Provider">
            <Select
              value={provider}
              onChange={(e) => {
                const p = e.target.value as "opencode-go" | "gemini";
                setProvider(p);
                setModel((p === "opencode-go" ? OPENCODE_MODELS : GEMINI_MODELS)[0]);
              }}
            >
              <option value="opencode-go">opencode go</option>
              <option value="gemini">Gemini API</option>
            </Select>
          </Field>
          <Field label="Modelo">
            <Select value={model} onChange={(e) => setModel(e.target.value)}>
              {models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>
        </Card>
      )}
    </div>
  );
}
