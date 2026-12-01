import { useState } from "react";
import { Button, Card, Input, Slider } from "../components/ui";
import { CURSO_SEMESTRES, useAppStore } from "../store/app-store";

export function Onboarding() {
  const setOnboarding = useAppStore((s) => s.setOnboarding);
  const [nome, setNome] = useState("");
  const [curso, setCurso] = useState("Ciência da Computação");
  const [semestre, setSemestre] = useState(1);

  return (
    <div className="flex min-h-full items-center justify-center bg-[#f2f3f5] p-6 dark:bg-slate-950">
      <Card className="w-full max-w-lg">
        {/* Enter no campo Nome conclui o onboarding (autofocus + submit). */}
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!nome.trim()) return;
            setOnboarding(nome.trim(), curso.trim() || "Ciência da Computação", semestre);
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

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Curso
            </span>
            <Input value={curso} onChange={(e) => setCurso(e.target.value)} />
          </label>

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
