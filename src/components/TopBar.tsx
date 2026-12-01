import { Maximize2, Minimize2, X } from "lucide-react";
import { useState } from "react";
import { inTauri } from "../lib/data";
import { Logo } from "./Logo";

export function TopBar() {
  const [full, setFull] = useState(false);

  async function toggleFull() {
    if (!inTauri) return;
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    const next = !full;
    await getCurrentWindow().setFullscreen(next);
    setFull(next);
  }

  async function close() {
    if (!inTauri) return;
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    await getCurrentWindow().close();
  }

  return (
    <div className="flex items-center justify-between border-b border-slate-200 bg-white/70 px-4 py-2 backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex items-center gap-2">
        <Logo size={26} />
        <span className="font-display text-lg font-bold tracking-tight">e-UFPEL</span>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={toggleFull}
          disabled={!inTauri}
          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 active:scale-[0.97] disabled:opacity-40 dark:hover:bg-slate-800"
          aria-label="Tela cheia"
          title="Tela cheia"
        >
          {full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
        <button
          onClick={close}
          disabled={!inTauri}
          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-100 hover:text-rose-600 active:scale-[0.97] disabled:opacity-40 dark:hover:bg-rose-950"
          aria-label="Fechar"
          title="Fechar"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
