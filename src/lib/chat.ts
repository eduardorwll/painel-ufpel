import { invoke } from "@tauri-apps/api/core";
import { inTauri } from "./data";
import { allDisciplines, sampleCourse } from "./sample-data";

export interface ChatHit {
  url: string;
  kind: string;
  id: string;
  title: string;
  snippet: string;
}

export interface ChatAnswer {
  answer: string;
  hits: ChatHit[];
  usedAi: boolean;
}

/** Busca na base local. No desktop usa o índice SQLite; no web usa a amostra. */
export async function chatSearch(query: string): Promise<ChatHit[]> {
  if (inTauri) return invoke<ChatHit[]>("chat_search", { query });
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return allDisciplines(sampleCourse)
    .filter((d) => d.nome.toLowerCase().includes(q) || d.codigo.includes(q))
    .slice(0, 5)
    .map((d) => ({
      url: `/disciplinas/cod/${d.codigo}`,
      kind: "disciplinas",
      id: d.codigo,
      title: d.nome,
      snippet: `${d.codigo} · ${d.creditos}cr`,
    }));
}

/** Pergunta à IA (com contexto local). Sem chave configurada, devolve o fallback local. */
export async function chatAsk(message: string): Promise<ChatAnswer> {
  if (inTauri) return invoke<ChatAnswer>("chat_ask", { message });
  const hits = await chatSearch(message);
  return {
    answer: hits.length
      ? `Encontrei ${hits.length} resultado(s) na base local.`
      : "Nada encontrado na base local.",
    hits,
    usedAi: false,
  };
}

export async function chatReindex(): Promise<number> {
  if (!inTauri) return 0;
  return invoke<number>("chat_reindex");
}

export async function chatStatus(): Promise<number> {
  if (!inTauri) return 0;
  return invoke<number>("chat_index_status");
}

export interface GraphStatus {
  available: boolean;
  nodes: number;
  edges: number;
  communities: number;
  builtAtCommit?: string;
}

export async function chatGraphStatus(): Promise<GraphStatus> {
  if (!inTauri) return { available: false, nodes: 0, edges: 0, communities: 0 };
  return invoke<GraphStatus>("chat_graph_status");
}

export async function chatGraphQuery(term: string, limit = 10) {
  if (!inTauri) return { nodes: [], edges: [] };
  return invoke<{ nodes: unknown[]; edges: unknown[] }>("chat_graph_query", { term, limit });
}

export async function chatRefresh(): Promise<number> {
  if (!inTauri) return 0;
  return invoke<number>("chat_refresh");
}
