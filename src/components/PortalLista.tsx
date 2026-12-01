import { useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { Card, Input } from "./ui";

export interface PortalItem {
  id: string;
  titulo: string;
  sub: string;
}

/** Lista genérica do portal: busca + lista + detalhe. */
export function PortalLista({
  titulo,
  descricao,
  placeholder,
  itens,
  renderDetalhe,
}: {
  titulo: string;
  descricao: string;
  placeholder: string;
  itens: PortalItem[];
  renderDetalhe: (item: PortalItem) => ReactNode;
}) {
  const [busca, setBusca] = useState("");
  const [sel, setSel] = useState<PortalItem | null>(null);

  const q = busca.trim().toLowerCase();
  const filtrados = (
    q
      ? itens.filter(
          (i) => i.titulo.toLowerCase().includes(q) || i.sub.toLowerCase().includes(q),
        )
      : itens
  ).slice(0, 100);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{descricao}</p>
      </header>

      <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={placeholder} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card className="max-h-[65vh] space-y-1 overflow-y-auto p-2">
          {filtrados.length === 0 && (
            <p className="p-2 text-sm text-slate-500">Nenhum resultado encontrado.</p>
          )}
          {filtrados.map((i) => (
            <button
              key={i.id}
              onClick={() => setSel(i)}
              className={cn(
                "flex w-full flex-col items-start rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-100 active:scale-[0.995] dark:hover:bg-slate-800",
                sel?.id === i.id && "bg-blue-50 dark:bg-blue-900/30",
              )}
            >
              <span className="truncate text-sm font-medium">{i.titulo}</span>
              <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {i.sub}
              </span>
            </button>
          ))}
        </Card>

        <Card className="min-h-[200px]">
          {sel ? (
            renderDetalhe(sel)
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Selecione um item para ver o detalhe.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
