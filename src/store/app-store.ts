import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { TurmaSelecionada } from "../lib/types";

export interface SelfPerception {
  confianca: number;
  dificuldade: number;
  horas: number;
  estresse: number;
}

export interface NotaState {
  disciplinaCodigo: string;
  periodo: string;
  nota: number | null;
  exame: number | null;
}

type AiProvider = "opencode-go" | "gemini";

interface AppState {
  theme: "light" | "dark";
  nome: string;
  curso: string;
  /** Código UFPel do curso escolhido no onboarding. */
  cursoCodigo: string;
  onboarded: boolean;
  semestreAtual: number;
  metaFormatura: number;
  tetoCreditos: number;
  selecionadas: TurmaSelecionada[];
  /** Semestre oficial aberto para edição (null = grade do semestre atual). Transiente. */
  editandoSemestre: number | null;
  notas: NotaState[];
  self: Record<string, SelfPerception>;
  aiProvider: AiProvider;
  aiBaseUrl: string;
  aiModel: string;
  toggleTheme: () => void;
  setOnboarding: (nome: string, curso: string, semestre: number, cursoCodigo?: string) => void;
  setPerfil: (p: Partial<Pick<AppState, "semestreAtual" | "metaFormatura" | "tetoCreditos">>) => void;
  addSelecionada: (s: TurmaSelecionada) => void;
  removeSelecionada: (disciplinaCodigo: string) => void;
  setTurma: (disciplinaCodigo: string, turmaId: string) => void;
  setEditandoSemestre: (semestre: number | null) => void;
  clearGrade: () => void;
  upsertNota: (n: NotaState) => void;
  setSelf: (codigo: string, v: SelfPerception) => void;
  setAi: (p: Partial<Pick<AppState, "aiProvider" | "aiBaseUrl" | "aiModel">>) => void;
  reset: () => void;
}

export const CURSO_SEMESTRES = 8;

const initial = {
  theme: "dark" as const,
  nome: "",
  curso: "Ciência da Computação",
  cursoCodigo: "3900",
  onboarded: false,
  semestreAtual: 1,
  metaFormatura: CURSO_SEMESTRES,
  tetoCreditos: 28,
  selecionadas: [] as TurmaSelecionada[],
  editandoSemestre: null as number | null,
  notas: [] as NotaState[],
  self: {} as Record<string, SelfPerception>,
  aiProvider: "opencode-go" as AiProvider,
  aiBaseUrl: "https://opencode.ai",
  aiModel: "opencode-go/deepseek-v4-pro",
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...initial,
      toggleTheme: () => set((s) => ({ theme: s.theme === "dark" ? "light" : "dark" })),
      setOnboarding: (nome, curso, semestre, cursoCodigo = "3900") =>
        set({ nome, curso, cursoCodigo, semestreAtual: semestre, onboarded: true }),
      setPerfil: (p) => set(p),
      addSelecionada: (s) =>
        set((st) => ({
          selecionadas: [
            ...st.selecionadas.filter((x) => x.disciplinaCodigo !== s.disciplinaCodigo),
            s,
          ],
        })),
      removeSelecionada: (codigo) =>
        set((st) => ({ selecionadas: st.selecionadas.filter((x) => x.disciplinaCodigo !== codigo) })),
      setTurma: (codigo, turmaId) =>
        set((st) => ({
          selecionadas: st.selecionadas.map((x) =>
            x.disciplinaCodigo === codigo ? { ...x, turmaId } : x,
          ),
        })),
      setEditandoSemestre: (semestre) => set({ editandoSemestre: semestre }),
      clearGrade: () => set({ selecionadas: [], editandoSemestre: null }),
      upsertNota: (n) =>
        set((st) => ({
          notas: [...st.notas.filter((x) => x.disciplinaCodigo !== n.disciplinaCodigo), n],
        })),
      setSelf: (codigo, v) => set((st) => ({ self: { ...st.self, [codigo]: v } })),
      setAi: (p) => set(p),
      reset: () => set({ ...initial }),
    }),
    {
      name: "painel-ufpel",
      version: 4,
      // `editandoSemestre` é transiente: não deve sobreviver a um reload.
      partialize: ({ editandoSemestre: _ignorado, ...rest }) => rest,
      migrate: (persisted) => {
        const p = persisted as Record<string, unknown>;
        const clamp = (v: unknown) => Math.max(1, Math.min(Number(v) || 1, CURSO_SEMESTRES));
        if (p.semestreAtual !== undefined) p.semestreAtual = clamp(p.semestreAtual);
        if (p.metaFormatura !== undefined) p.metaFormatura = clamp(p.metaFormatura);
        // Usuários antigos não devem refazer onboarding.
        if (p.onboarded === undefined) p.onboarded = true;
        if (p.nome === undefined) p.nome = "";
        if (p.curso === undefined) p.curso = "Ciência da Computação";
        if (p.cursoCodigo === undefined) p.cursoCodigo = "3900";
        return p as unknown as AppState;
      },
    },
  ),
);
