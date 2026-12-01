import type { ChangeEvent } from "react";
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

function exportBackup() {
  const s = useAppStore.getState();
  const data = {
    theme: s.theme,
    semestreAtual: s.semestreAtual,
    metaFormatura: s.metaFormatura,
    tetoCreditos: s.tetoCreditos,
    selecionadas: s.selecionadas,
    notas: s.notas,
    self: s.self,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "e-ufpel-backup.json";
  a.click();
  URL.revokeObjectURL(url);
}

function importBackup(e: ChangeEvent<HTMLInputElement>) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result));
      useAppStore.setState(data);
    } catch {
      /* ignora arquivo inválido */
    }
  };
  reader.readAsText(file);
  e.target.value = "";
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

      <Card className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Backup</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Exporte/importe seus dados (perfil, notas e grade) em JSON.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportBackup}>
            Exportar backup
          </Button>
          <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 active:scale-[0.97] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
            Importar backup
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={importBackup}
            />
          </label>
        </div>
      </Card>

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
