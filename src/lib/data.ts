import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../store/app-store";
import type { AcademicCalendar, Course, Discipline, ProfessorPerfil } from "./types";
import {
  allDisciplines,
  findDiscipline,
  sampleCalendar,
  sampleCourse,
  sampleProfessores,
  worstCourse,
} from "./sample-data";

export const inTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/**
 * Camada de dados: usa o backend Tauri quando disponível; caso contrário
 * (ex.: `bun run dev` no navegador) cai nos dados de exemplo.
 */
export interface CursoResumo {
  codigo: string;
  nome: string;
  nivel: string;
  grau: string;
  turno: string;
}

/** Lista todos os cursos (desktop) ou uma amostra (web). */
export async function listCursos(): Promise<CursoResumo[]> {
  if (inTauri) return invoke<CursoResumo[]>("list_cursos");
  return [
    { codigo: "3900", nome: "Ciência da Computação", nivel: "Graduação", grau: "Bacharelado", turno: "Integral" },
    { codigo: "3910", nome: "Engenharia de Computação", nivel: "Graduação", grau: "Bacharelado", turno: "Integral" },
    { codigo: "4510", nome: "Administração", nivel: "Graduação", grau: "Bacharelado", turno: "Vespertino" },
  ];
}

export async function loadCourse(): Promise<Course> {
  // break-ui (dev-only): ?data=worst troca a fonte de dados no boundary.
  if (
    import.meta.env.DEV &&
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("data") === "worst"
  ) {
    return worstCourse;
  }
  const codigo = useAppStore.getState().cursoCodigo || "3900";
  if (inTauri) {
    // Usa o cache se já for o curso escolhido; senão raspa o curso escolhido.
    try {
      const cached = await invoke<Course>("get_course");
      if (cached.codigo === codigo) return cached;
    } catch {
      /* sem cache */
    }
    try {
      await invoke<Course>("scrape_course", { codigo });
      return await invoke<Course>("get_course");
    } catch {
      /* cai no fallback */
    }
  }
  if (inTauri) {
    try {
      const c = await invoke<Course>("get_course");
      if (c && c.semestres?.length) return c;
    } catch {
      /* fallback para sample */
    }
  }
  return sampleCourse;
}

export async function loadDiscipline(codigo: string): Promise<Discipline | undefined> {
  if (inTauri) {
    try {
      const d = await invoke<Discipline>("get_disciplina", { codigo });
      if (d) return d;
    } catch {
      /* fallback */
    }
  }
  return findDiscipline(sampleCourse, codigo);
}

/** Professor real do portal (cache no SQLite); fallback para a amostra. */
export async function loadProfessor(id: string): Promise<ProfessorPerfil | undefined> {
  if (inTauri) {
    try {
      const p = await invoke<ProfessorPerfil>("get_professor", { id });
      if (p && p.nome) return p;
    } catch {
      /* fallback */
    }
  }
  return sampleProfessores.find((x) => x.id === id);
}

/** Calendário acadêmico (CRA). No desktop busca de verdade; no navegador usa a amostra. */
export async function loadCalendar(ano = 2026): Promise<AcademicCalendar> {
  if (inTauri) {
    try {
      const cal = await invoke<AcademicCalendar>("get_calendario", { ano });
      if (cal && cal.inicio) return cal;
    } catch {
      /* fallback */
    }
  }
  return sampleCalendar;
}

export interface DataStatus {
  hasCourse: boolean;
  lastScrape: string | null;
  disciplinas: number;
}

/** Dispara a varredura do portal (somente no desktop/Tauri). */
export async function scrapeCourse(codigo?: string): Promise<{ semestres: number; disciplinas: number } | null> {
  if (!inTauri) return null;
  const alvo = codigo ?? useAppStore.getState().cursoCodigo ?? "3900";
  const c = await invoke<Course>("scrape_course", { codigo: alvo });
  const disciplinas =
    c.semestres.reduce((acc, s) => acc + s.disciplinas.length, 0) +
    c.optativas.length +
    c.complementares.length;
  return { semestres: c.semestres.length, disciplinas };
}

export async function fetchDataStatus(): Promise<DataStatus | null> {
  if (!inTauri) return null;
  return invoke<DataStatus>("data_status");
}

export interface Selecao {
  disciplinaCodigo: string;
  turmaId: string;
}
export interface NotaRegistro {
  disciplinaCodigo: string;
  periodo: string;
  nota: number | null;
  exame: number | null;
}
export interface GradeOficial {
  semestre: number;
  itens: Selecao[];
  notas: NotaRegistro[];
  salvaEm: string;
}

export async function saveGradeOficial(
  semestre: number,
  itens: Selecao[],
  notas: NotaRegistro[],
): Promise<GradeOficial | null> {
  if (!inTauri) return null;
  return invoke<GradeOficial>("save_grade_oficial", { semestre, itens, notas });
}

export async function getGradeOficial(semestre: number): Promise<GradeOficial | null> {
  if (!inTauri) return null;
  return invoke<GradeOficial | null>("get_grade_oficial", { semestre });
}

export async function listHistorico(): Promise<GradeOficial[]> {
  if (!inTauri) return [];
  return invoke<GradeOficial[]>("list_historico");
}

export async function exportIcs(
  content: string,
  defaultName = "e-ufpel.ics",
): Promise<string | null> {
  if (!inTauri) return null;
  return invoke<string | null>("export_ics", { content, defaultName });
}

export { allDisciplines };

export async function limparCache(cursoCodigo: string): Promise<number> {
  if (!inTauri) return 0;
  return invoke<number>("limpar_cache", { cursoCodigo });
}

export async function getGcDays(): Promise<number> {
  if (!inTauri) return 60;
  return invoke<number>("get_gc_days");
}

export async function setGcDays(days: number): Promise<void> {
  if (!inTauri) return;
  await invoke("set_gc_days", { days });
}
