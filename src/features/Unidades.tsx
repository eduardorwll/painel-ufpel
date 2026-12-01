import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { PortalLista, type PortalItem } from "../components/PortalLista";
import { getUnidade, listUnidades, type UnidadeDetalhe as Detalhe } from "../lib/portal";

export function Unidades() {
  const [itens, setItens] = useState<PortalItem[]>([]);

  useEffect(() => {
    let alive = true;
    void listUnidades()
      .then((us) => {
        if (!alive) return;
        setItens(us.map((u) => ({ id: u.id, titulo: u.nome, sub: `${u.tipo} · ${u.sigla}` })));
      })
      .catch(() => alive && setItens([]));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <PortalLista
      titulo="Unidades"
      descricao={`${itens.length} unidade(s) · hierarquia (unidade superior), sigla e ficha.`}
      placeholder="Buscar unidade por nome, sigla ou tipo…"
      itens={itens}
      renderDetalhe={(i) => <UnidadeDetalhe id={i.id} />}
    />
  );
}

function UnidadeDetalhe({ id }: { id: string }) {
  const [d, setD] = useState<Detalhe | null>(null);

  useEffect(() => {
    let alive = true;
    setD(null);
    void getUnidade(id).then((x) => alive && setD(x));
    return () => {
      alive = false;
    };
  }, [id]);

  if (!d) return <p className="text-sm text-slate-500">Carregando unidade…</p>;

  return (
    <div className="space-y-3 text-sm">
      <h2 className="text-lg font-semibold">{d.nome}</h2>

      <a
        href={`https://institucional.ufpel.edu.br/unidades/id/${d.id}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 text-xs text-[#00408f] hover:underline dark:text-blue-300"
      >
        <ExternalLink size={12} /> Ver no portal
      </a>

      <dl className="grid gap-1 text-xs sm:grid-cols-2">
        {d.sigla && <Campo rotulo="Sigla" valor={d.sigla} />}
        {d.siorg && <Campo rotulo="Código SIORG" valor={d.siorg} />}
        {d.unidadeSuperior && <Campo rotulo="Unidade superior" valor={d.unidadeSuperior} />}
      </dl>

      {d.descricao && (
        <section>
          <h3 className="text-xs font-semibold uppercase text-slate-500">Descrição</h3>
          <p className="text-slate-700 dark:text-slate-300">{d.descricao}</p>
        </section>
      )}

      {Object.keys(d.ficha).length > 0 && (
        <section>
          <h3 className="text-xs font-semibold uppercase text-slate-500">Ficha</h3>
          <dl className="grid gap-1 text-xs sm:grid-cols-2">
            {Object.entries(d.ficha)
              .filter(([k]) => !["Nome da Unidade", "SIGLA", "Código SIORG", "Descrição", "Unidade Superior"].includes(k))
              .slice(0, 10)
              .map(([k, v]) => (
                <Campo key={k} rotulo={k} valor={v} />
              ))}
          </dl>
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
