import { invoke } from "@tauri-apps/api/core";
import { Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, Card } from "../components/ui";
import { inTauri } from "../lib/data";
import { cargaHorariaSemanal, computeConflitos, resolveGrade, totalCreditos } from "../lib/grade";
import { situacao } from "../lib/grade-rules";
import type { Course } from "../lib/types";
import { useAppStore } from "../store/app-store";

export function Cockpit({ course }: { course: Course }) {
  const { selecionadas, notas, self, tetoCreditos, aiProvider, aiBaseUrl, aiModel } = useAppStore();
  const [busy, setBusy] = useState(false);
  const [aiText, setAiText] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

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
    ].join("\n");
  }

  async function gerarIA() {
    if (!inTauri) {
      setMsg("A IA roda no app desktop.");
      return;
    }
    setBusy(true);
    setMsg(null);
    setAiText(null);
    try {
      const text = await invoke<string>("ai_insights", {
        provider: aiProvider,
        baseUrl: aiBaseUrl,
        model: aiModel,
        prompt: buildPrompt(),
      });
      setAiText(text);
    } catch (e) {
      setMsg(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Cockpit</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          O que precisa de atenção, com métricas de dados e autopercepção.
        </p>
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
          <h2 className="text-sm font-semibold">Insights</h2>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
          {insights.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button onClick={gerarIA} disabled={busy || grade.length === 0}>
            <Sparkles size={16} /> {busy ? "Gerando…" : "Gerar insights com IA"}
          </Button>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Configure provider/modelo/chave em <strong>Configurações</strong>.
          </span>
        </div>

        {msg && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{msg}</p>}
        {aiText && (
          <div className="mt-2 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-950 dark:text-slate-200">
            {aiText}
          </div>
        )}
      </Card>
    </div>
  );
}
