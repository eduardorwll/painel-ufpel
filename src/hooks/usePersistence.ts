import { useEffect } from "react";
import { inTauri } from "../lib/data";
import { loadUserState, saveUserState } from "../lib/persistence";
import { useAppStore } from "../store/app-store";

const LS_KEY = "painel-ufpel";

/**
 * Espelha o estado do usuário no SQLite (sobrevive à limpeza do cache do webview)
 * e restaura do SQLite quando não há estado local.
 */
export function usePersistence() {
  useEffect(() => {
    if (!inTauri) return;
    let unsub: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    (async () => {
      const hasLocal = !!localStorage.getItem(LS_KEY);
      if (!hasLocal) {
        const remote = await loadUserState();
        if (remote) {
          try {
            useAppStore.setState(JSON.parse(remote));
          } catch {
            /* ignora */
          }
        }
      }
      unsub = useAppStore.subscribe((state) => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          void saveUserState(JSON.stringify(state));
        }, 400);
      });
    })();

    return () => {
      unsub?.();
      if (timer) clearTimeout(timer);
    };
  }, []);
}
