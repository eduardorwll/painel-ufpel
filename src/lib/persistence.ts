import { invoke } from "@tauri-apps/api/core";
import { inTauri } from "./data";

export async function loadUserState(): Promise<string | null> {
  if (!inTauri) return null;
  try {
    return await invoke<string | null>("load_user_state");
  } catch {
    return null;
  }
}

export async function saveUserState(state: string): Promise<void> {
  if (!inTauri) return;
  try {
    await invoke("save_user_state", { state });
  } catch {
    /* ignora */
  }
}
