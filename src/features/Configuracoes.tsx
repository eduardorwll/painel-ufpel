import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { Button, Card, Field, Input, Select, Slider } from "../components/ui";
import { chatGraphStatus, chatReindex, chatStatus, type GraphStatus } from "../lib/chat";
import { getGcDays, inTauri, limparCache, setGcDays } from "../lib/data";
import type { Course } from "../lib/types";
import { CURSO_SEMESTRES, useAppStore } from "../store/app-store";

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

const DEFAULT_BASE = {
  "opencode-go": "https://opencode.ai/zen/go/v1",
  gemini: "https://generativelanguage.googleapis.com",
} as const;

type Provider = "opencode-go" | "gemini";

function BigStat({
  title,
  value,
  suffix,
  sub,
  min,
  max,
  onChange,
}: {
  title: string;
  value: number;
  suffix?: string;
  sub: string;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <Card>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {title}
      </p>
      <div className="mt-1 flex items-end gap-1">
        <span className="tnum font-display text-5xl font-bold leading-none">{value}</span>
        {suffix && <span className="mb-1 text-lg text-slate-400">{suffix}</span>}
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>
      <div className="mt-4">
        <Slider value={value} min={min} max={max} onChange={onChange} />
      </div>
    </Card>
  );
}

export function Configuracoes({ course }: { course: Course }) {
  const {
    theme,
    toggleTheme,
    semestreAtual,
    metaFormatura,
    setPerfil,
    aiProvider,
    aiBaseUrl,
    aiModel,
    setAi,
    reset,
    cursoCodigo,
  } = useAppStore();

  const totalSemestres = Math.max(1, course.semestres.length || CURSO_SEMESTRES);
  const semAtual = Math.max(1, Math.min(semestreAtual, totalSemestres));
  const meta = Math.max(semAtual, Math.min(metaFormatura, totalSemestres));
  const models = aiProvider === "opencode-go" ? OPENCODE_MODELS : GEMINI_MODELS;

  const [hasKey, setHasKey] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [editingKey, setEditingKey] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [gcDays, setGcDaysState] = useState(60);

  useEffect(() => {
    void getGcDays()
      .then(setGcDaysState)
      .catch(() => setGcDaysState(60));
  }, []);

  async function salvarGc(days: number) {
    setGcDaysState(days);
    await setGcDays(days);
    setMsg(`Retenção do cache: ${days} dias.`);
  }

  async function limpar() {
    const n = await limparCache(cursoCodigo || "3900");
    setMsg(`Cache limpo: ${n} item(ns) removido(s).`);
  }

  const [base, setBase] = useState<{ paginas: number | null; grafo: GraphStatus | null }>({
    paginas: null,
    grafo: null,
  });

  useEffect(() => {
    let alive = true;
    void chatStatus().then((n) => {
      if (alive) setBase((b) => ({ ...b, paginas: n }));
    });
    void chatGraphStatus().then((g) => {
      if (alive) setBase((b) => ({ ...b, grafo: g }));
    });
    return () => {
      alive = false;
    };
  }, []);

  async function reindexarBase() {
    const n = await chatReindex();
    setBase((b) => ({ ...b, paginas: n }));
    setMsg(`Base reindexada: ${n} página(s).`);
  }

  async function refreshStatus() {
    if (!inTauri) return;
    try {
      const s = await invoke<{ hasKey: boolean }>("ai_status", { provider: aiProvider });
      setHasKey(s.hasKey);
    } catch {
      /* ignora */
    }
  }

  useEffect(() => {
    refreshStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiProvider]);

  async function saveConfig() {
    if (!inTauri) {
      setMsg("As integrações rodam no app desktop.");
      return;
    }
    try {
      await invoke("ai_set_config", {
        provider: aiProvider,
        baseUrl: aiBaseUrl,
        model: aiModel,
      });
      setMsg("Configuração salva.");
    } catch (e) {
      setMsg(String(e));
    }
  }

  async function saveKey() {
    if (!inTauri || !keyInput) return;
    try {
      await invoke("ai_set_key", { provider: aiProvider, key: keyInput });
      setKeyInput("");
      setEditingKey(false);
      setMsg("Chave salva no keyring.");
      refreshStatus();
    } catch (e) {
      setMsg(String(e));
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Perfil, inteligência artificial e aparência — tudo local.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Perfil
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <BigStat
            title="Semestre atual"
            value={semAtual}
            suffix="º"
            sub={`de ${totalSemestres} semestres`}
            min={1}
            max={totalSemestres}
            onChange={(v) => setPerfil({ semestreAtual: v })}
          />
          <BigStat
            title="Meta de formatura"
            value={meta}
            suffix="º"
            sub="semestre alvo de conclusão"
            min={semAtual}
            max={totalSemestres}
            onChange={(v) => setPerfil({ metaFormatura: v })}
          />
        </div>
      </section>

      <Card className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Inteligência Artificial</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Usada nos insights do Cockpit e no fallback de scraping. Chave no keyring.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Provider">
            <Select
              value={aiProvider}
              onChange={(e) => {
                const p = e.target.value as Provider;
                setAi({
                  aiProvider: p,
                  aiModel: (p === "opencode-go" ? OPENCODE_MODELS : GEMINI_MODELS)[0],
                  aiBaseUrl: DEFAULT_BASE[p],
                });
                setEditingKey(false);
              }}
            >
              <option value="opencode-go">opencode go</option>
              <option value="gemini">Gemini API</option>
            </Select>
          </Field>
          <Field label="Modelo">
            <Select value={aiModel} onChange={(e) => setAi({ aiModel: e.target.value })}>
              {models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Base URL">
            <Input value={aiBaseUrl} onChange={(e) => setAi({ aiBaseUrl: e.target.value })} />
          </Field>
          <Field label="API key">
            {hasKey && !editingKey ? (
              <div className="flex gap-2">
                <Input value="••••••••••" disabled readOnly />
                <Button variant="outline" onClick={() => setEditingKey(true)}>
                  Trocar
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  type="password"
                  placeholder="sk-..."
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                />
                <Button onClick={saveKey} disabled={!keyInput}>
                  Salvar
                </Button>
              </div>
            )}
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={saveConfig}>
            Salvar configuração
          </Button>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {hasKey ? "chave configurada" : "sem chave"}
          </span>
        </div>
        {msg && <p className="text-xs text-slate-500 dark:text-slate-400">{msg}</p>}
      </Card>

      <Card className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">Aparência</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Tema atual: {theme}</p>
        </div>
        <Button variant="outline" onClick={toggleTheme}>
          Alternar tema
        </Button>
      </Card>

      <Card className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Base local (chat)</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Índice de busca da IA e grafo empacotado (gerado em dev/CI).
          </p>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Índice: {base.paginas ?? "—"} página(s) · Grafo:{" "}
          {base.grafo?.available
            ? `${base.grafo.nodes} nós / ${base.grafo.edges} arestas / ${base.grafo.communities} comunidades`
            : "não empacotado"}
        </p>
        <Button variant="outline" onClick={() => void reindexarBase()}>
          Reindexar base
        </Button>
      </Card>

      <Card className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Cache e armazenamento</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Limpa os scrapes de todos os módulos, exceto o curso configurado. O garbage collector
            roda ao iniciar o app.
          </p>
        </div>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Reter dados por
          </span>
          <Select value={gcDays} onChange={(e) => void salvarGc(Number(e.target.value))} className="w-56">
            <option value={30}>30 dias</option>
            <option value={60}>2 meses</option>
            <option value={90}>3 meses</option>
            <option value={180}>6 meses</option>
            <option value={365}>1 ano</option>
          </Select>
        </label>
        <Button variant="outline" onClick={() => void limpar()}>
          Limpar cache
        </Button>
      </Card>

      <Card className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">Redefinir dados</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Limpa perfil, notas e grade deste dispositivo.
          </p>
        </div>
        <Button variant="danger" onClick={reset}>
          Redefinir
        </Button>
      </Card>
    </div>
  );
}
