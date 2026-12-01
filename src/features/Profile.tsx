import { Button, Card, Field, Input } from "../components/ui";
import { useAppStore } from "../store/app-store";

export function Profile() {
  const { semestreAtual, metaFormatura, tetoCreditos, setPerfil, reset } = useAppStore();

  return (
    <div className="max-w-2xl space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Perfil</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Seus dados ficam apenas neste dispositivo.
        </p>
      </header>

      <Card className="space-y-4">
        <Field label="Semestre atual">
          <Input
            type="number"
            min={1}
            max={20}
            value={semestreAtual}
            onChange={(e) => setPerfil({ semestreAtual: Number(e.target.value) || 1 })}
          />
        </Field>
        <Field label="Meta de formatura (semestre)">
          <Input
            type="number"
            min={1}
            max={20}
            value={metaFormatura}
            onChange={(e) => setPerfil({ metaFormatura: Number(e.target.value) || 10 })}
          />
        </Field>
        <Field label="Teto de créditos por semestre">
          <Input
            type="number"
            min={1}
            max={60}
            value={tetoCreditos}
            onChange={(e) => setPerfil({ tetoCreditos: Number(e.target.value) || 28 })}
          />
        </Field>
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
