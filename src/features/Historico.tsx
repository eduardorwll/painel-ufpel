import { useEffect, useState } from "react";
import { Badge, Button, Card } from "../components/ui";
import { listHistorico, type GradeOficial } from "../lib/data";
import { situacao } from "../lib/grade-rules";
import { useAppStore } from "../store/app-store";

const TONE = {
  APROVADO: "green",
  REPROVADO: "red",
  EXAME: "amber",
  CURSANDO: "slate",
} as const;

export function Historico({ onOpenGrade }: { onOpenGrade: () => void }) {
  const semestreAtual = useAppStore((s) => s.semestreAtual);
  const [hist, setHist] = useState<GradeOficial[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    listHistorico()
      .then((h) => {
        if (alive) setHist(h);
      })
      .catch(() => setHist([]))
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  function abrir(g: GradeOficial) {
    const passado = g.semestre < semestreAtual;
    if (passado && !window.confirm(`O ${g.semestre}º semestre já passou. Abrir a grade para edição?`)) {
      return;
    }
    useAppStore.setState({
      selecionadas: g.itens.map((i) => ({
        disciplinaCodigo: i.disciplinaCodigo,
        turmaId: i.turmaId,
      })),
      editandoSemestre: g.semestre,
    });
    onOpenGrade();
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Histórico</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Grades oficiais salvas por semestre.
        </p>
      </header>

      {loading && <p className="text-sm text-slate-500 dark:text-slate-400">Carregando…</p>}

      {!loading && hist.length === 0 && (
        <Card>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Nenhuma grade oficial salva ainda. Monte a grade no Simulador e clique em
            "Salvar grade oficial".
          </p>
        </Card>
      )}

      {hist.map((g) => {
        const aprovadas = g.notas.filter((n) => situacao(n.nota, n.exame) === "APROVADO").length;
        const data = Number(g.salvaEm) > 0 ? new Date(Number(g.salvaEm) * 1000).toLocaleDateString() : "—";
        return (
          <Card key={g.semestre} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">{g.semestre}º semestre</h2>
              <div className="flex items-center gap-2">
                {g.semestre === semestreAtual ? (
                  <Badge tone="blue">atual</Badge>
                ) : (
                  <Badge tone="slate">passado</Badge>
                )}
                <Button variant="outline" onClick={() => abrir(g)}>
                  Abrir no simulador
                </Button>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {g.itens.length} disciplinas · {aprovadas} aprovadas · salvo em {data}
            </p>
            <ul className="space-y-1 text-sm">
              {g.itens.map((i) => {
                const n = g.notas.find((x) => x.disciplinaCodigo === i.disciplinaCodigo);
                const st = situacao(n?.nota ?? null, n?.exame ?? null);
                return (
                  <li key={i.disciplinaCodigo} className="flex items-center justify-between gap-2">
                    <span className="tnum text-slate-500 dark:text-slate-400">{i.disciplinaCodigo}</span>
                    <Badge tone={TONE[st]}>{st}</Badge>
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
