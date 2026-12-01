import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { PortalLista, type PortalItem } from "../components/PortalLista";
import { Badge } from "../components/ui";
import { getProjeto, listProjetos, type ProjetoDetalhe as Detalhe } from "../lib/portal";

export function Projetos() {
  const [itens, setItens] = useState<PortalItem[]>([]);

  useEffect(() => {
    let alive = true;
    void listProjetos()
      .then((ps) => {
        if (!alive) return;
        setItens(
          ps.map((p) => ({
            id: p.id,
            titulo: p.titulo,
            sub: `${p.categoria} · ${p.unidade} · ${p.inicio}–${p.fim}`,
          })),
        );
      })
      .catch(() => alive && setItens([]));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <PortalLista
      titulo="Projetos"
      descricao={`${itens.length} projeto(s) · Pesquisa, unidade, área CNPq, equipe e financeiro.`}
      placeholder="Buscar projeto por título, unidade ou categoria…"
      itens={itens}
      renderDetalhe={(i) => <ProjetoDetalhe id={i.id} />}
    />
  );
}

function ProjetoDetalhe({ id }: { id: string }) {
  const [d, setD] = useState<Detalhe | null>(null);

  useEffect(() => {
    let alive = true;
    setD(null);
    void getProjeto(id).then((x) => alive && setD(x));
    return () => {
      alive = false;
    };
  }, [id]);

  if (!d) return <p className="text-sm text-slate-500">Carregando projeto…</p>;

  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-lg font-semibold">{d.titulo}</h2>
        {d.enfase && <Badge tone="violet">{d.enfase}</Badge>}
      </div>

      <a
        href={`https://institucional.ufpel.edu.br/projetos/id/${d.id}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 text-xs text-[#00408f] hover:underline dark:text-blue-300"
      >
        <ExternalLink size={12} /> Ver no portal
      </a>

      <dl className="grid gap-1 text-xs sm:grid-cols-2">
        <Campo rotulo="Unidade" valor={d.unidade} />
        <Campo rotulo="Coordenador" valor={d.coordenador} />
        <Campo rotulo="Área CNPq" valor={d.areaCnpq} />
        <Campo rotulo="Período" valor={d.inicio && d.fim ? `${d.inicio} – ${d.fim}` : undefined} />
      </dl>

      {d.resumo && (
        <section>
          <h3 className="text-xs font-semibold uppercase text-slate-500">Resumo</h3>
          <p className="text-slate-700 dark:text-slate-300">{d.resumo}</p>
        </section>
      )}
      {d.objetivoGeral && (
        <section>
          <h3 className="text-xs font-semibold uppercase text-slate-500">Objetivo geral</h3>
          <p className="text-slate-700 dark:text-slate-300">{d.objetivoGeral}</p>
        </section>
      )}

      {d.equipe.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold uppercase text-slate-500">
            Equipe ({d.equipe.length})
          </h3>
          <ul className="list-disc pl-4 text-slate-700 dark:text-slate-300">
            {d.equipe.slice(0, 12).map((m, i) => (
              <li key={i}>
                {m.nome}
                {m.chSemanal ? ` · ${m.chSemanal}h` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}

      {d.financeiro && (
        <section>
          <h3 className="text-xs font-semibold uppercase text-slate-500">Financeiro</h3>
          <ul className="list-disc pl-4 text-slate-700 dark:text-slate-300">
            {d.financeiro.fontes.map((f, i) => (
              <li key={i}>
                {f.sigla} — {f.valor} ({f.administrador})
              </li>
            ))}
          </ul>
          {d.financeiro.plano.length > 0 && (
            <ul className="mt-1 list-disc pl-4 text-xs text-slate-600 dark:text-slate-400">
              {d.financeiro.plano.map((p, i) => (
                <li key={i}>
                  {p.descricao} — {p.valor}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function Campo({ rotulo, valor }: { rotulo: string; valor?: string }) {
  if (!valor) return null;
  return (
    <div>
      <dt className="text-slate-500 dark:text-slate-400">{rotulo}</dt>
      <dd className="font-medium">{valor}</dd>
    </div>
  );
}
