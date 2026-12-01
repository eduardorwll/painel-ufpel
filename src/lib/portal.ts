import { invoke } from "@tauri-apps/api/core";
import { inTauri } from "./data";
import { allDisciplines, sampleCourse } from "./sample-data";
import type { Discipline } from "./types";

export interface DisciplinaResumo {
  codigo: string;
  id: string;
  nome: string;
  creditos: number;
  modalidade: string;
}

/** Índice global de disciplinas (desktop) ou amostra (web). */
export async function listDisciplinas(): Promise<DisciplinaResumo[]> {
  if (inTauri) return invoke<DisciplinaResumo[]>("list_disciplinas");
  return allDisciplines(sampleCourse).map((d) => ({
    codigo: d.codigo,
    id: d.codigo,
    nome: d.nome,
    creditos: d.creditos,
    modalidade: d.carater === "OBRIGATORIA" ? "semestral" : "optativa",
  }));
}

/** Detalhe sob demanda (por id ou código). */
export async function getDisciplinaPorId(id: string): Promise<Discipline | null> {
  if (inTauri) return invoke<Discipline>("get_disciplina_por_id", { id });
  return allDisciplines(sampleCourse).find((d) => d.codigo === id) ?? null;
}
