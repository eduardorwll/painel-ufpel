import { AnimatePresence, motion } from "framer-motion";
import { Bot, History, RotateCcw, Send, ShieldCheck, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "../components/ui";
import { chatAsk, chatRefresh, type ChatHit } from "../lib/chat";
import { allDisciplines, findDiscipline } from "../lib/sample-data";
import { useAppStore } from "../store/app-store";
import type { Course } from "../lib/types";

interface Msg {
  role: "user" | "assistant";
  text: string;
  hits?: ChatHit[];
  usedAi?: boolean;
}

const HIST_KEY = "e-ufpel-chat-history";

function carregarHistorico(): Msg[] {
  try {
    const raw = localStorage.getItem(HIST_KEY);
    return raw ? (JSON.parse(raw) as Msg[]) : [];
  } catch {
    return [];
  }
}

export function Chat({ course }: { course: Course }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>(carregarHistorico);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [permitir, setPermitir] = useState(false);
  const [verHistorico, setVerHistorico] = useState(false);
  const [undo, setUndo] = useState<{ disciplinaCodigo: string } | null>(null);

  const addSelecionada = useAppStore((s) => s.addSelecionada);
  const removeSelecionada = useAppStore((s) => s.removeSelecionada);
  const fim = useRef<HTMLDivElement>(null);
  const ultima = [...msgs].reverse().find((m) => m.role === "user")?.text;

  useEffect(() => {
    localStorage.setItem(HIST_KEY, JSON.stringify(msgs.slice(-60)));
    fim.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, open, verHistorico]);

  async function enviar() {
    const q = input.trim();
    if (!q || busy) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text: q }]);
    setBusy(true);
    try {
      const r = await chatAsk(q);
      setMsgs((m) => [...m, { role: "assistant", text: r.answer, hits: r.hits, usedAi: r.usedAi }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "assistant", text: `Erro: ${String(e)}` }]);
    } finally {
      setBusy(false);
    }
  }

  /** Scrape sob demanda: só com permissão; atualiza o portal e reindexa. */
  async function atualizarPortal() {
    if (!permitir || !ultima || busy) return;
    setBusy(true);
    try {
      const n = await chatRefresh();
      setMsgs((m) => [
        ...m,
        { role: "assistant", text: `Dados do portal atualizados (${n} página(s)).` },
      ]);
      const r = await chatAsk(ultima);
      setMsgs((m) => [...m, { role: "assistant", text: r.answer, hits: r.hits, usedAi: r.usedAi }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "assistant", text: `Erro ao atualizar: ${String(e)}` }]);
    } finally {
      setBusy(false);
    }
  }

  /** Ação que altera a base (grade): exige permissão explícita. */
  function adicionar(hit: ChatHit) {
    if (!permitir) return;
    const d =
      findDiscipline(course, hit.id) ??
      allDisciplines(course).find((x) => x.codigo === hit.id || x.codigo === hit.snippet.split(" ")[0]);
    if (!d?.turmas[0]) return;
    addSelecionada({ disciplinaCodigo: d.codigo, turmaId: d.turmas[0].id });
    setUndo({ disciplinaCodigo: d.codigo });
  }

  function desfazer() {
    if (!undo) return;
    removeSelecionada(undo.disciplinaCodigo);
    setUndo(null);
  }

  return (
    <>
      <button
        type="button"
        aria-label="Abrir assistente"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-4 right-4 z-[1001] flex h-12 w-12 items-center justify-center rounded-full bg-[#00408f] text-white shadow-lg transition hover:bg-[#003a7f] active:scale-[0.97]"
      >
        {open ? <X size={20} /> : <Bot size={22} />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.aside
            initial={{ x: 380, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 380, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="fixed bottom-20 right-4 z-[1001] flex h-[520px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            aria-label="Assistente e-UFPEL"
          >
            <header className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 dark:border-slate-800">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold">Assistente e-UFPEL</h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Base local · IA nas Configurações
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Histórico"
                  title="Histórico de mensagens"
                  onClick={() => setVerHistorico((v) => !v)}
                  className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <History size={16} />
                </button>
                <button
                  type="button"
                  aria-label="Fechar assistente"
                  onClick={() => setOpen(false)}
                  className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X size={16} />
                </button>
              </div>
            </header>

            <label className="flex items-center gap-2 border-b border-slate-200 px-3 py-2 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
              <input
                type="checkbox"
                aria-label="Permitir alterações"
                checked={permitir}
                onChange={(e) => setPermitir(e.target.checked)}
                className="accent-[#00408f]"
              />
              <ShieldCheck size={14} /> Permitir que a IA altere dados
            </label>

            <div className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
              {verHistorico ? (
                <div data-testid="chat-history" className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">Histórico ({msgs.length})</p>
                    <button
                      type="button"
                      aria-label="Limpar histórico"
                      onClick={() => {
                        setMsgs([]);
                        localStorage.removeItem(HIST_KEY);
                      }}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600"
                    >
                      <Trash2 size={12} /> Limpar
                    </button>
                  </div>
                  {msgs.length === 0 && <p className="text-xs text-slate-500">Sem mensagens ainda.</p>}
                  {msgs.map((m, i) => (
                    <p key={i} className="rounded-lg bg-slate-50 px-2 py-1 text-xs dark:bg-slate-800/60">
                      <strong>{m.role === "user" ? "Você" : "IA"}:</strong> {m.text}
                    </p>
                  ))}
                </div>
              ) : (
                <>
                  {msgs.length === 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Pergunte sobre disciplinas, cursos, professores, projetos ou unidades.
                    </p>
                  )}
                  {msgs.map((m, i) => (
                    <div key={i} className="space-y-2">
                      <p
                        className={
                          m.role === "user"
                            ? "ml-auto w-fit max-w-[85%] rounded-2xl bg-[#00408f] px-3 py-1.5 text-xs text-white"
                            : "w-fit max-w-[92%] whitespace-pre-wrap rounded-2xl bg-slate-100 px-3 py-1.5 text-xs text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                        }
                      >
                        {m.text}
                      </p>
                      {m.role === "assistant" && m.usedAi === false && m.hits && m.hits.length > 0 && (
                        <p className="text-[10px] uppercase tracking-wide text-slate-400">
                          base local (sem IA)
                        </p>
                      )}
                      {m.role === "assistant" && m.hits && m.hits.length === 0 && (
                        <div className="rounded-xl border border-dashed border-slate-300 p-2 text-[11px] dark:border-slate-700">
                          {permitir ? (
                            <Button
                              variant="outline"
                              className="px-2 py-0.5 text-[11px]"
                              onClick={() => void atualizarPortal()}
                            >
                              Buscar no portal
                            </Button>
                          ) : (
                            <span className="text-slate-500">
                              Ative a permissão para buscar no portal.
                            </span>
                          )}
                        </div>
                      )}
                      {m.hits?.map((h) => (
                        <div
                          key={h.url}
                          className="rounded-xl border border-slate-200 p-2 dark:border-slate-800"
                        >
                          <p className="truncate text-xs font-medium">{h.title}</p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {h.snippet}
                          </p>
                          {h.kind === "disciplinas" && (
                            <Button
                              variant="outline"
                              className="mt-1 px-2 py-0.5 text-[11px]"
                              disabled={!permitir}
                              title={permitir ? "Adicionar à grade" : "Ative a permissão acima"}
                              onClick={() => adicionar(h)}
                            >
                              Adicionar à grade
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                  <div ref={fim} />
                </>
              )}
            </div>

            {undo && (
              <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">Disciplina adicionada.</span>
                <Button variant="outline" className="px-2 py-0.5 text-[11px]" onClick={desfazer}>
                  <RotateCcw size={12} /> Desfazer
                </Button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void enviar();
              }}
              className="flex items-center gap-2 border-t border-slate-200 p-2 dark:border-slate-800"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Perguntar…"
                aria-label="Mensagem"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-blue-500/40 dark:border-slate-700 dark:bg-slate-950"
              />
              <Button type="submit" aria-label="Enviar" disabled={busy || !input.trim()} className="px-2 py-1">
                <Send size={14} />
              </Button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
