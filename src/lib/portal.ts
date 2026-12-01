import { invoke } from "@tauri-apps/api/core";
import { inTauri } from "./data";
import { allDisciplines, sampleCourse, sampleProfessores } from "./sample-data";
import type { Discipline } from "./types";

export interface DisciplinaResumo {
  codigo: string;
  id: string;
  nome: string;
  creditos: number;
  modalidade: string;
}

/** Disciplinas de outros cursos (fallback web) — usadas na subaba do simulador. */
const EXTRAS: Discipline[] = [
  {
    codigo: "99990001",
    nome: "TÓPICOS ESPECIAIS EM COMPUTAÇÃO",
    carater: "OPTATIVA",
    creditos: 4,
    horas: 60,
    semestre: null,
    prerequisitos: [],
    turmas: [
      {
        id: "99990001-T1",
        disciplinaCodigo: "99990001",
        identificador: "T1",
        periodo: "2026/2",
        vagas: 30,
        matriculados: 0,
        cursos: ["3910"],
        professores: [],
        horarios: [{ dia: "SEX", inicio: "10:00", fim: "11:40" }],
      },
    ],
  },
  {
    codigo: "99990002",
    nome: "INTRODUÇÃO À ROBÓTICA",
    carater: "OPTATIVA",
    creditos: 4,
    horas: 60,
    semestre: null,
    prerequisitos: [],
    turmas: [
      {
        id: "99990002-T1",
        disciplinaCodigo: "99990002",
        identificador: "T1",
        periodo: "2026/2",
        vagas: 30,
        matriculados: 0,
        cursos: ["3910"],
        professores: [],
        horarios: [{ dia: "SEX", inicio: "13:30", fim: "15:10" }],
      },
    ],
  },
];

/** Índice global de disciplinas (desktop) ou amostra (web). */
export async function listDisciplinas(): Promise<DisciplinaResumo[]> {
  if (inTauri) return invoke<DisciplinaResumo[]>("list_disciplinas");
  return [...allDisciplines(sampleCourse), ...EXTRAS].map((d) => ({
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
  return [...allDisciplines(sampleCourse), ...EXTRAS].find((d) => d.codigo === id) ?? null;
}

// ---------- Projetos ----------
export interface ProjetoResumo {
  id: string;
  titulo: string;
  categoria: string;
  unidade: string;
  inicio: string;
  fim: string;
}
export interface ProjetoDetalhe {
  id: string;
  titulo: string;
  enfase?: string;
  inicio?: string;
  fim?: string;
  unidade?: string;
  coordenador?: string;
  areaCnpq?: string;
  resumo?: string;
  objetivoGeral?: string;
  equipe: { nome: string; chSemanal?: string; inicio?: string; fim?: string }[];
  financeiro?: {
    fontes: { sigla: string; valor: string; administrador: string }[];
    plano: { descricao: string; valor: string }[];
  };
}

export async function listProjetos(): Promise<ProjetoResumo[]> {
  if (inTauri) return invoke<ProjetoResumo[]>("list_projetos");
  return [
    { id: "p8082", titulo: "Prova de Teoremas para Gramática de Grafos", categoria: "Pesquisa", unidade: "Centro de Desenvolvimento Tecnológico", inicio: "26/05/2018", fim: "31/07/2022" },
    { id: "p9378", titulo: "Design da Interação Multisensorial para Acessibilidade", categoria: "Pesquisa", unidade: "Centro de Desenvolvimento Tecnológico", inicio: "01/01/2019", fim: "31/12/2022" },
    { id: "p10082", titulo: "Simulação da Irrigação por Aspersão (SIA)", categoria: "Pesquisa", unidade: "Centro de Desenvolvimento Tecnológico", inicio: "06/08/2019", fim: "08/08/2022" },
  ];
}

export async function getProjeto(id: string): Promise<ProjetoDetalhe | null> {
  if (inTauri) return invoke<ProjetoDetalhe>("get_projeto", { id });
  const p = (await listProjetos()).find((x) => x.id === id);
  if (!p) return null;
  return { ...p, objetivoGeral: "Projeto de exemplo (web).", equipe: [] };
}

// ---------- Servidores ----------
export interface ServidorResumo {
  id: string;
  nome: string;
  cargo: string;
  unidade: string;
}
export interface ServidorDetalhe {
  id: string;
  nome: string;
  siape?: string;
  categoria?: string;
  cargo?: string;
  classe?: string;
  titulacao?: string;
  lotacao?: string;
  regime?: string;
  situacao?: string;
  lattesUrl?: string;
  formacao?: string;
  areas: string[];
  disciplinas: { codigo: string; nome: string }[];
  projetos: { id: string; titulo: string }[];
}

export async function listServidores(): Promise<ServidorResumo[]> {
  if (inTauri) return invoke<ServidorResumo[]>("list_servidores");
  return sampleProfessores.map((p) => ({
    id: p.id,
    nome: p.nome,
    cargo: "Docente",
    unidade: "Centro de Desenvolvimento Tecnológico",
  }));
}

export async function getServidor(id: string): Promise<ServidorDetalhe | null> {
  if (inTauri) return invoke<ServidorDetalhe>("get_servidor", { id });
  const p = sampleProfessores.find((x) => x.id === id);
  if (!p) return null;
  return {
    id: p.id,
    nome: p.nome,
    categoria: "Docente",
    lattesUrl: p.lattesUrl,
    formacao: p.formacao,
    areas: p.areas ?? [],
    disciplinas: p.disciplinas ?? [],
    projetos: (p.projetos ?? []).map((x) => ({ id: x.id, titulo: x.titulo })),
  };
}

// ---------- Unidades ----------
export interface UnidadeResumo {
  id: string;
  nome: string;
  tipo: string;
  unidadeSuperior: string;
  sigla: string;
}
export interface UnidadeDetalhe {
  id: string;
  nome: string;
  sigla?: string;
  siorg?: string;
  descricao?: string;
  unidadeSuperior?: string;
  ficha: Record<string, string>;
}

export async function listUnidades(): Promise<UnidadeResumo[]> {
  if (inTauri) return invoke<UnidadeResumo[]>("list_unidades");
  return [
    { id: "443", nome: "Centro de Desenvolvimento Tecnológico", tipo: "UNIDADE", unidadeSuperior: "Reitoria", sigla: "CDTEC" },
    { id: "386", nome: "Departamento de Física", tipo: "DEPARTAMENTO", unidadeSuperior: "Instituto de Física e Matemática", sigla: "DF" },
    { id: "364", nome: "Instituto de Biologia", tipo: "INSTITUTO", unidadeSuperior: "Reitoria", sigla: "IB" },
  ];
}

export async function getUnidade(id: string): Promise<UnidadeDetalhe | null> {
  if (inTauri) return invoke<UnidadeDetalhe>("get_unidade", { id });
  const u = (await listUnidades()).find((x) => x.id === id);
  if (!u) return null;
  return { ...u, ficha: {} };
}
