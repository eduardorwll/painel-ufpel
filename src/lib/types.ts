export type Carater = "OBRIGATORIA" | "OPTATIVA" | "COMPLEMENTAR";
export type Dia = "SEG" | "TER" | "QUA" | "QUI" | "SEX" | "SAB";

export interface TimeBlock {
  dia: Dia;
  inicio: string; // HH:MM
  fim: string; // HH:MM
}

export interface Professor {
  nome: string;
  papel?: string;
}

export interface Turma {
  id: string;
  disciplinaCodigo: string;
  identificador: string;
  periodo: string;
  vagas: number;
  matriculados: number;
  cursos: string[];
  professores: Professor[];
  horarios: TimeBlock[];
}

export interface Discipline {
  codigo: string;
  /** Alias secundário (id numérico do portal). */
  id?: string;
  nome: string;
  carater: Carater;
  creditos: number;
  horas: number;
  semestre: number | null;
  prerequisitos: string[];
  ementa?: string;
  objetivos?: string;
  conteudo?: string;
  bibliografiaBasica?: string[];
  bibliografiaComplementar?: string[];
  turmas: Turma[];
}

export interface Semester {
  numero: number;
  disciplinas: Discipline[];
}

export interface Course {
  codigo: string;
  nome: string;
  semestres: Semester[];
  optativas: Discipline[];
  complementares: Discipline[];
}

export interface Nota {
  disciplinaCodigo: string;
  periodo: string;
  nota: number | null;
  exame: number | null;
}

export interface TurmaSelecionada {
  disciplinaCodigo: string;
  turmaId: string;
}

export interface AcademicCalendar {
  ano: number;
  inicio: string; // YYYY-MM-DD
  fim: string; // YYYY-MM-DD
  recessos: string[];
  exames: string[];
  facultativos: string[];
}

export interface ProjetoResumo {
  id: string;
  titulo: string;
  tipo: "ENSINO" | "EXTENSAO" | "PESQUISA";
  inicio: string;
  fim: string;
  ch?: number;
  coordenador?: string;
}

export interface ProfessorPerfil {
  id: string;
  nome: string;
  formacao?: string;
  areas?: string[];
  lattesUrl?: string;
  projetos: ProjetoResumo[];
  disciplinas: { codigo: string; nome: string; periodo: string }[];
}
