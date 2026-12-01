import { invoke } from "@tauri-apps/api/core";
import { Sparkles, ToggleLeft, ToggleRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge, Button, Card, Field, Input, Select } from "../components/ui";
import { inTauri } from "../lib/data";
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

type Provider = "opencode-go" | "gemini";

const DEFAULT_BASE_URL: Record<Provider, string> = {
  "opencode-go": "https://api.opencode.ai/v1",
  gemini: "https://generativelanguage.googleapis.com",
};

export function Cockpit({ course }: { course: Course }) {
  const { selecionadas, notas, self, tetoCreditos } = useAppStore();
  const [aiEnabled, setAiEnabled] = useState(false);
  const [provider, setProvider] = useState<Provider>("opencode-go");
  const [model, setModel] = useState(OPENCODE_MODELS[0]);
  const [baseUrl, setBaseUrl] = useState(DEFAULT_BASE_URL["opencode-go"]);
  const [aiKey, setAiKey] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiMsg, setAiMsg] = useState<string | null>(null);

  const models = provider === "opencode-go" ? OPENCODE_MODELS : GEMINI_MODELS;

  const grade = resolveGrade(course, selecionadas);
  const conflitos = computeConflitos(course, selecionadas, { tetoCreditos });
  const creditos = totalCreditos(grade);
  const carga = cargaHorariaSemanal(grade);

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

  function buildPrompt(): string {
    return [
      "Você é um assistente acadêmico de um estudante de Ciência da Computação da UFPel.",
      "Dê de 3 a 5 recomendações curtas, práticas e priorizadas, em português.",
      "",
      `Disciplinas na grade: ${grade.map((s) => `${s.disciplina.nome} (${s.turma.identificador})`).join(", ") || "nenhuma"}.`,
      `Créditos: ${creditos}. Carga semanal: ${carga}h.`,
      `Conflitos: ${conflitos.length}.`,
      `Insights automáticos: ${insights.join("; ")}.`,
      `Autopercepção: ${
        Object.entries(self)
          .map(
            ([k, v]) =>
              `${k}: confiança ${v.confianca}/5, dificuldade ${v.dificuldade}/5, ${v.horas}h/sem, estresse ${v.estresse}/5`,
          )
          .join("; ") || "sem registros"
      }.`,
    ].join("\n");
  }

  async function saveKey() {
    if (!inTauri || !aiKey) return;
    try {
      await invoke("ai_set_key", { provider, key: aiKey });
      setAiKey("");
      setAiMsg("Chave salva no keyring.");
    } catch (e) {
      setAiMsg(String(e));
    }
  }

  async function gerarIA() {
    if (!inTauri) {
      setAiMsg("A IA roda no app desktop.");
      return;
    }
    setAiBusy(true);
    setAiMsg(null);
    setAiText(null);
    try {
      const text = await invoke<string>("ai_insights", {
        provider,
        baseUrl,
        model,
        prompt: buildPrompt(),
      });
      setAiText(text);
    } catch (e) {
      setAiMsg(String(e));
    } finally {
      setAiBusy(false);
    }
  }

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
            {Object.keys(self).length}{" "}
            <span className="text-sm font-normal text-slate-400">registros</span>
          </p>
        </Card>
      </div>

      <Card>
        <div className="mb-2 flex items-center gap-2">
          <Sparkles size={16} className="text-blue-600" />
          <h2 className="text-sm font-semibold">Insights (automático)</h2>
          <Badge tone={aiEnabled ? "violet" : "slate"}>{aiEnabled ? "IA" : "determinístico"}</Badge>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
          {insights.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </Card>

      {aiEnabled && (
        <Card className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Provider">
              <Select
                value={provider}
                onChange={(e) => {
                  const p = e.target.value as Provider;
                  setProvider(p);
                  setModel((p === "opencode-go" ? OPENCODE_MODELS : GEMINI_MODELS)[0]);
                  setBaseUrl(DEFAULT_BASE_URL[p]);
                  setAiText(null);
                  setAiMsg(null);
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
            <Field label="Base URL">
              <Input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
            </Field>
            <Field label="API key (vai para o keyring)">
              <Input
                type="password"
                placeholder="sk-..."
                value={aiKey}
                onChange={(e) => setAiKey(e.target.value)}
              />
            </Field>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={saveKey} disabled={!aiKey}>
              Salvar chave
            </Button>
            <Button onClick={gerarIA} disabled={aiBusy || grade.length === 0}>
              <Sparkles size={16} /> {aiBusy ? "Gerando…" : "Gerar insights com IA"}
            </Button>
          </div>

          {aiMsg && <p className="text-xs text-slate-500 dark:text-slate-400">{aiMsg}</p>}
          {aiText && (
            <div className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-950 dark:text-slate-200">
              {aiText}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
