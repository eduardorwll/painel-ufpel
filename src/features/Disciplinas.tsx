import { ExternalLink } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Badge, Card, Input } from "../components/ui";
import { getDisciplinaPorId, listDisciplinas, type DisciplinaResumo } from "../lib/portal";
import type { Discipline } from "../lib/types";

export function Disciplinas() {
  const [lista, setLista] = useState<DisciplinaResumo[]>([]);
  const [busca, setBusca] = useState("");
  const [selecionada, setSelecionada] = useState<DisciplinaResumo | null>(null);
  const [detalhe, setDetalhe] = useState<Discipline | null>(null);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    let alive = true;
    void listDisciplinas()
      .then((l) => alive && setLista(l))
      .catch(() => alive && setLista([]));
    return () => {
      alive = false;
    };
  }, []);

  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const base = q
      ? lista.filter(
          (d) => d.nome.toLowerCase().includes(q) || d.codigo.toLowerCase().includes(q),
        )
      : lista;
    return base.slice(0, 100);
  }, [lista, busca]);

  async function abrir(d: DisciplinaResumo) {
    setSelecionada(d);
    setDetalhe(null);
    setCarregando(true);
    try {
      setDetalhe(await getDisciplinaPorId(d.id));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Disciplinas</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {lista.length} disciplina(s) ofertadas na UFPel · índice de consulta (sem adicionar à grade).
        </p>
      </header>

      <Input
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar disciplina por nome ou código…"
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card className="max-h-[65vh] space-y-1 overflow-y-auto p-2">
          {filtradas.length === 0 && (
            <p className="p-2 text-sm text-slate-500">Nenhuma disciplina encontrada.</p>
          )}
          {filtradas.map((d) => (
            <button
              key={d.codigo}
              onClick={() => void abrir(d)}
              className={
                "flex w-full flex-col items-start rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-100 active:scale-[0.995] dark:hover:bg-slate-800 " +
                (selecionada?.codigo === d.codigo ? "bg-blue-50 dark:bg-blue-900/30" : "")
              }
            >
              <span className="truncate text-sm font-medium">{d.nome}</span>
              <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {d.codigo} · {d.creditos}cr · {d.modalidade}
              </span>
            </button>
          ))}
        </Card>

        <Card className="min-h-[200px] space-y-3">
          {!selecionada && (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Selecione uma disciplina para ver o detalhe.
            </p>
          )}
          {selecionada && (
            <>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold">{selecionada.nome}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selecionada.codigo} · {selecionada.creditos} créditos
                  </p>
                </div>
                <Badge tone="blue">{selecionada.modalidade}</Badge>
              </div>

              <a
                href={`https://institucional.ufpel.edu.br/disciplinas/cod/${selecionada.codigo}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-[#00408f] hover:underline dark:text-blue-300"
              >
                <ExternalLink size={12} /> Ver no portal
              </a>

              {carregando && <p className="text-sm text-slate-500">Carregando detalhe…</p>}

              {detalhe && (
                <div className="space-y-2 text-sm">
                  {detalhe.ementa && (
                    <section>
                      <h3 className="text-xs font-semibold uppercase text-slate-500">Ementa</h3>
                      <p className="text-slate-700 dark:text-slate-300">{detalhe.ementa}</p>
                    </section>
                  )}
                  {detalhe.objetivos && (
                    <section>
                      <h3 className="text-xs font-semibold uppercase text-slate-500">Objetivos</h3>
                      <p className="text-slate-700 dark:text-slate-300">{detalhe.objetivos}</p>
                    </section>
                  )}
                  {detalhe.conteudo && (
                    <section>
                      <h3 className="text-xs font-semibold uppercase text-slate-500">Conteúdo</h3>
                      <p className="text-slate-700 dark:text-slate-300">{detalhe.conteudo}</p>
                    </section>
                  )}
                  {detalhe.bibliografiaBasica && detalhe.bibliografiaBasica.length > 0 && (
                    <section>
                      <h3 className="text-xs font-semibold uppercase text-slate-500">
                        Bibliografia
                      </h3>
                      <ul className="list-disc pl-4 text-slate-700 dark:text-slate-300">
                        {detalhe.bibliografiaBasica.slice(0, 6).map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </section>
                  )}
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
