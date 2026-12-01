import { useEffect, useMemo, useState } from "react";
import { Button, Card, Input, Slider } from "../components/ui";
import { listCursos, type CursoResumo } from "../lib/data";
import { CURSO_SEMESTRES, useAppStore } from "../store/app-store";

const PADRAO: CursoResumo = {
  codigo: "3900",
  nome: "Ciência da Computação",
  nivel: "Graduação",
  grau: "Bacharelado",
  turno: "Integral",
};

export function Onboarding() {
  const setOnboarding = useAppStore((s) => s.setOnboarding);
  const [nome, setNome] = useState("");
  const [semestre, setSemestre] = useState(1);
  const [cursos, setCursos] = useState<CursoResumo[]>([PADRAO]);
  const [selecionado, setSelecionado] = useState<CursoResumo>(PADRAO);
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");

  useEffect(() => {
    let alive = true;
    void listCursos()
      .then((lista) => {
        if (alive && lista.length > 0) setCursos(lista);
      })
      .catch(() => {
        /* mantém o padrão */
      });
    return () => {
      alive = false;
    };
  }, []);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return cursos;
    return cursos.filter(
      (c) => c.nome.toLowerCase().includes(q) || c.codigo.includes(q),
    );
  }, [cursos, busca]);

  return (
    <div className="flex min-h-full items-center justify-center bg-[#f2f3f5] p-6 dark:bg-slate-950">
      <Card className="w-full max-w-lg">
        {/* Enter no campo Nome conclui o onboarding (autofocus + submit). */}
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!nome.trim()) return;
            setOnboarding(nome.trim(), selecionado.nome, semestre, selecionado.codigo);
          }}
        >
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Bem-vindo ao e-UFPEL</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Conte um pouco sobre você para começar.
            </p>
          </div>

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Nome
            </span>
            <Input
              autoFocus
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Seu nome"
            />
          </label>

          <div className="relative flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Curso
            </span>
            <button
              type="button"
              aria-label="Escolher curso"
              aria-expanded={aberto}
              onClick={() => setAberto((a) => !a)}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-left text-sm transition hover:border-[#00408f] active:scale-[0.995] dark:border-slate-700 dark:bg-slate-950"
            >
              <span className="truncate">
                {selecionado.nome}{" "}
                <span className="text-slate-400">({selecionado.codigo})</span>
              </span>
              <span className="text-slate-400">▾</span>
            </button>

            {aberto && (
              <div
                data-testid="curso-drawer"
                className="absolute left-0 right-0 top-full z-20 mt-1 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900"
              >
                <Input
                  autoFocus
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar curso…"
                  className="mb-2"
                />
                <div className="max-h-56 space-y-1 overflow-y-auto">
                  {filtrados.length === 0 && (
                    <p className="px-2 py-1 text-xs text-slate-500">Nenhum curso encontrado.</p>
                  )}
                  {filtrados.slice(0, 80).map((c) => (
                    <button
                      key={c.codigo}
                      type="button"
                      onClick={() => {
                        setSelecionado(c);
                        setAberto(false);
                        setBusca("");
                      }}
                      className="flex w-full flex-col items-start rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <span className="truncate font-medium">{c.nome}</span>
                      <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {c.codigo} · {c.nivel} · {c.grau} · {c.turno}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Semestre atual
              </span>
              <span className="tnum font-display text-3xl font-bold">{semestre}</span>
              <span className="text-sm text-slate-400">/ {CURSO_SEMESTRES}</span>
            </div>
            <Slider value={semestre} min={1} max={CURSO_SEMESTRES} onChange={setSemestre} />
          </div>

          <Button type="submit" className="w-full" disabled={!nome.trim()}>
            Começar
          </Button>
        </form>
      </Card>
    </div>
  );
}
