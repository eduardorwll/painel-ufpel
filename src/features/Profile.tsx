import { Button, Card, Slider } from "../components/ui";
import type { Course } from "../lib/types";
import { CURSO_SEMESTRES, useAppStore } from "../store/app-store";

function BigStat({
  title,
  value,
  suffix,
  sub,
  min,
  max,
  onChange,
}: {
  title: string;
  value: number;
  suffix?: string;
  sub: string;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <Card>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {title}
      </p>
      <div className="mt-1 flex items-end gap-1">
        <span className="tnum font-display text-5xl font-bold leading-none">{value}</span>
        {suffix && <span className="mb-1 text-lg text-slate-400">{suffix}</span>}
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>
      <div className="mt-4">
        <Slider value={value} min={min} max={max} onChange={onChange} />
      </div>
    </Card>
  );
}

export function Profile({ course }: { course: Course }) {
  const totalSemestres = Math.max(1, course.semestres.length || CURSO_SEMESTRES);
  const { semestreAtual, metaFormatura, setPerfil, reset } = useAppStore();

  const semAtual = Math.max(1, Math.min(semestreAtual, totalSemestres));
  const meta = Math.max(semAtual, Math.min(metaFormatura, totalSemestres));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Seu perfil</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Ajuste com os sliders. Tudo fica apenas neste dispositivo.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <BigStat
          title="Semestre atual"
          value={semAtual}
          suffix="º"
          sub={`de ${totalSemestres} semestres`}
          min={1}
          max={totalSemestres}
          onChange={(v) => setPerfil({ semestreAtual: v })}
        />
        <BigStat
          title="Meta de formatura"
          value={meta}
          suffix="º"
          sub="semestre alvo de conclusão"
          min={semAtual}
          max={totalSemestres}
          onChange={(v) => setPerfil({ metaFormatura: v })}
        />
      </div>

      <Card className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">Redefinir dados</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Limpa perfil, notas e grade deste dispositivo.
          </p>
        </div>
        <Button variant="danger" onClick={reset}>
          Redefinir
        </Button>
      </Card>
    </div>
  );
}
