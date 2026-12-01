import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { PortalLista, type PortalItem } from "../components/PortalLista";
import { getServidor, listServidores, type ServidorDetalhe as Detalhe } from "../lib/portal";

export function Professores() {
  const [itens, setItens] = useState<PortalItem[]>([]);

  useEffect(() => {
    let alive = true;
    void listServidores()
      .then((ss) => {
        if (!alive) return;
        setItens(ss.map((s) => ({ id: s.id, titulo: s.nome, sub: `${s.cargo} · ${s.unidade}` })));
      })
      .catch(() => alive && setItens([]));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <PortalLista
      titulo="Professores"
      descricao={`${itens.length} servidor(es) · ficha, Lattes, projetos e disciplinas ministradas.`}
      placeholder="Buscar professor por nome, cargo ou unidade…"
      itens={itens}
      renderDetalhe={(i) => <ServidorDetalhe id={i.id} />}
    />
  );
}

function ServidorDetalhe({ id }: { id: string }) {
  const [d, setD] = useState<Detalhe | null>(null);

  useEffect(() => {
    let alive = true;
    setD(null);
    void getServidor(id).then((x) => alive && setD(x));
    return () => {
      alive = false;
    };
  }, [id]);

  if (!d) return <p className="text-sm text-slate-500">Carregando servidor…</p>;

  return (
    <div className="space-y-3 text-sm">
      <h2 className="text-lg font-semibold">{d.nome}</h2>

      <div className="flex flex-wrap gap-3 text-xs">
        <a
          href={`https://institucional.ufpel.edu.br/servidores/id/${d.id}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[#00408f] hover:underline dark:text-blue-300"
        >
          <ExternalLink size={12} /> Ver no portal
        </a>
        {d.lattesUrl && (
          <a
            href={d.lattesUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#00408f] hover:underline dark:text-blue-300"
          >
            <ExternalLink size={12} /> Currículo Lattes
          </a>
        )}
      </div>

      <dl className="grid gap-1 text-xs sm:grid-cols-2">
        <Campo rotulo="SIAPE" valor={d.siape} />
        <Campo rotulo="Categoria" valor={d.categoria} />
        <Campo rotulo="Cargo" valor={d.cargo} />
        <Campo rotulo="Lotação" valor={d.lotacao} />
        <Campo rotulo="Titulação" valor={d.titulacao} />
        <Campo rotulo="Regime" valor={d.regime} />
      </dl>

      {d.formacao && (
        <section>
          <h3 className="text-xs font-semibold uppercase text-slate-500">Formação</h3>
          <p className="text-slate-700 dark:text-slate-300">{d.formacao}</p>
        </section>
      )}
      {d.areas.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold uppercase text-slate-500">Áreas</h3>
          <p className="text-slate-700 dark:text-slate-300">{d.areas.join(" · ")}</p>
        </section>
      )}
      {d.projetos.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold uppercase text-slate-500">
            Projetos ({d.projetos.length})
          </h3>
          <ul className="list-disc pl-4 text-slate-700 dark:text-slate-300">
            {d.projetos.slice(0, 8).map((p) => (
              <li key={p.id}>{p.titulo}</li>
            ))}
          </ul>
        </section>
      )}
      {d.disciplinas.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold uppercase text-slate-500">
            Disciplinas ({d.disciplinas.length})
          </h3>
          <ul className="list-disc pl-4 text-slate-700 dark:text-slate-300">
            {d.disciplinas.slice(0, 8).map((x) => (
              <li key={x.codigo}>
                {x.codigo} · {x.nome}
              </li>
            ))}
          </ul>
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
