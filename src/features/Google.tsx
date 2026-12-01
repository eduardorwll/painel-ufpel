import { invoke } from "@tauri-apps/api/core";
import { Link2, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge, Button, Card, Input } from "../components/ui";
import { inTauri } from "../lib/data";
import { buildGoogleEvents } from "../lib/google";
import type { AcademicCalendar, Course } from "../lib/types";
import { useAppStore } from "../store/app-store";

interface Status {
  hasCredentials: boolean;
  connected: boolean;
}

export function GoogleCard({ course, calendar }: { course: Course; calendar: AcademicCalendar }) {
  const { selecionadas } = useAppStore();
  const [status, setStatus] = useState<Status>({ hasCredentials: false, connected: false });
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function refresh() {
    if (!inTauri) return;
    try {
      setStatus(await invoke<Status>("google_status"));
    } catch {
      /* ignora */
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!inTauri) return;
    let unlisten: (() => void) | undefined;
    (async () => {
      const { listen } = await import("@tauri-apps/api/event");
      unlisten = await listen("google-connected", () => {
        setMsg("Conectado ao Google!");
        refresh();
      });
    })();
    return () => unlisten?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveCreds() {
    if (!clientId || !clientSecret) return;
    try {
      await invoke("google_set_credentials", { clientId, clientSecret });
      setClientId("");
      setClientSecret("");
      setMsg("Credenciais salvas no keyring.");
      refresh();
    } catch (e) {
      setMsg(String(e));
    }
  }

  async function connect() {
    setBusy(true);
    setMsg(null);
    try {
      const url = await invoke<string>("google_connect");
      const { openUrl } = await import("@tauri-apps/plugin-opener");
      await openUrl(url);
      setMsg("Autorize no navegador e volte ao app…");
    } catch (e) {
      setMsg(String(e));
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    setBusy(true);
    setMsg(null);
    try {
      const events = buildGoogleEvents(course, selecionadas, calendar);
      const n = await invoke<number>("google_add_events", { events });
      setMsg(`${n} evento(s) enviados ao Google Calendar.`);
    } catch (e) {
      setMsg(String(e));
    } finally {
      setBusy(false);
    }
  }

  if (!inTauri) {
    return (
      <Card>
        <h2 className="text-sm font-semibold">Google Calendar</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Disponível no app desktop (Tauri).
        </p>
      </Card>
    );
  }

  return (
    <Card className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Google Calendar</h2>
        <Badge tone={status.connected ? "green" : "slate"}>
          {status.connected ? "conectado" : "off"}
        </Badge>
      </div>

      {msg && <p className="text-xs text-slate-500 dark:text-slate-400">{msg}</p>}

      {!status.hasCredentials && (
        <div className="space-y-2">
          <Input
            placeholder="Client ID"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
          />
          <Input
            placeholder="Client Secret"
            type="password"
            value={clientSecret}
            onChange={(e) => setClientSecret(e.target.value)}
          />
          <Button className="w-full" onClick={saveCreds} disabled={!clientId || !clientSecret}>
            Salvar credenciais
          </Button>
        </div>
      )}

      {status.hasCredentials && !status.connected && (
        <Button className="w-full" onClick={connect} disabled={busy}>
          <Link2 size={16} /> {busy ? "Abrindo…" : "Conectar Google"}
        </Button>
      )}

      {status.connected && (
        <Button className="w-full" onClick={send} disabled={busy || selecionadas.length === 0}>
          <Send size={16} /> {busy ? "Enviando…" : "Enviar grade para o Google"}
        </Button>
      )}
    </Card>
  );
}
