import { Button, Card, Slider } from "../components/ui";
import { useAppStore } from "../store/app-store";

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

export function Profile() {
  const { semestreAtual, metaFormatura, tetoCreditos, setPerfil, reset } = useAppStore();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Seu perfil</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Ajuste com os sliders. Tudo fica apenas neste dispositivo.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <BigStat
          title="Semestre atual"
          value={semestreAtual}
          suffix="º"
          sub={`de ${metaFormatura} semestres`}
          min={1}
          max={20}
          onChange={(v) => setPerfil({ semestreAtual: v })}
        />
        <BigStat
          title="Meta de formatura"
          value={metaFormatura}
          suffix="º"
          sub="semestre alvo"
          min={1}
          max={20}
          onChange={(v) => setPerfil({ metaFormatura: v })}
        />
        <BigStat
          title="Carga máxima"
          value={tetoCreditos}
          sub="créditos por semestre"
          min={1}
          max={60}
          onChange={(v) => setPerfil({ tetoCreditos: v })}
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
