import type { AcademicCalendar, Course, Discipline, TimeBlock, Turma } from "./types";

const T = (dia: TimeBlock["dia"], inicio: string, fim: string): TimeBlock => ({ dia, inicio, fim });

function turma(
  disciplinaCodigo: string,
  identificador: string,
  horarios: TimeBlock[],
  extra: Partial<Turma> = {},
): Turma {
  return {
    id: `${disciplinaCodigo}-${identificador}`,
    disciplinaCodigo,
    identificador,
    periodo: "2026/2",
    vagas: extra.vagas ?? 30,
    matriculados: extra.matriculados ?? 12,
    cursos: extra.cursos ?? ["3900"],
    professores: extra.professores ?? [{ nome: "Prof. Exemplo", papel: "RESPONSAVEL" }],
    horarios,
  };
}

function d(
  codigo: string,
  nome: string,
  carater: Discipline["carater"],
  creditos: number,
  horas: number,
  semestre: number | null,
  prerequisitos: string[],
  turmas: Turma[],
  extra: Partial<Discipline> = {},
): Discipline {
  return { codigo, nome, carater, creditos, horas, semestre, prerequisitos, turmas, ...extra };
}

export const sampleCourse: Course = {
  codigo: "3900",
  nome: "Ciência da Computação",
  semestres: [
    {
      numero: 1,
      disciplinas: [
        d("22000294", "ALGORITMOS E PROGRAMAÇÃO", "OBRIGATORIA", 4, 60, 1, [], [
          turma("22000294", "T1", [T("SEG", "08:00", "09:40"), T("QUA", "08:00", "09:40")]),
          turma("22000294", "T2", [T("TER", "10:00", "11:40"), T("QUI", "10:00", "11:40")]),
        ], {
          ementa:
            "Resolução de problemas computacionais. Manipulação de variáveis. Elaboração de algoritmos utilizando os fluxos sequencial, condicional e repetições. Vetores, matrizes and registros. Sub-rotinas e funções.",
          objetivos:
            "Capacitar o aluno a representar a resolução de problemas por meio de algoritmos e aplicar princípios de lógica na construção de programas.",
          bibliografiaBasica: [
            "ASCENCIO, A. F. G.; CAMPOS, E. A. V. Fundamentos da Programação de Computadores. Prentice Hall, 2007.",
            "FARRER, H. et al. Programação Estruturada de Computadores. LTC, 2008.",
          ],
          bibliografiaComplementar: [
            "FORBELLONE, A. L. V.; EBERSPRÄCHER, H. F. Lógica de Programação. Makron Books, 2006.",
          ],
        }),
        d("22000196", "INTRODUÇÃO À CIÊNCIA DA COMPUTAÇÃO", "OBRIGATORIA", 4, 60, 1, [], [
          turma("22000196", "T1", [T("SEG", "10:00", "11:40"), T("QUA", "10:00", "11:40")]),
        ]),
        d("22000207", "LABORATÓRIO DE COMPUTAÇÃO", "OBRIGATORIA", 2, 30, 1, [], [
          turma("22000207", "P1", [T("SEG", "08:00", "09:40")]),
          turma("22000207", "P2", [T("SEX", "08:00", "09:40")]),
        ]),
        d("22000224", "LÓGICA PARA COMPUTAÇÃO", "OBRIGATORIA", 4, 60, 1, [], [
          turma("22000224", "T1", [T("TER", "08:00", "09:40"), T("QUI", "08:00", "09:40")]),
        ]),
        d("22000293", "SISTEMAS DISCRETOS", "OBRIGATORIA", 4, 60, 1, [], [
          turma("22000293", "T1", [T("SEG", "13:30", "15:10"), T("QUA", "13:30", "15:10")]),
        ]),
      ],
    },
    {
      numero: 2,
      disciplinas: [
        d("22000296", "PROGRAMAÇÃO DE COMPUTADORES", "OBRIGATORIA", 4, 60, 2, ["22000294"], [
          turma("22000296", "T1", [T("TER", "08:00", "09:40"), T("QUI", "08:00", "09:40")]),
          turma("22000296", "M3", [T("TER", "13:30", "15:10"), T("QUI", "13:30", "15:10")], {
            cursos: ["3910"],
            professores: [{ nome: "Prof. Eng. Comp.", papel: "RESPONSAVEL" }],
          }),
        ]),
        d("11100058", "CÁLCULO 1", "OBRIGATORIA", 4, 60, 2, [], [
          turma("11100058", "T1", [T("SEG", "13:30", "15:10"), T("QUA", "13:30", "15:10")]),
        ]),
        d("22000295", "ANÁLISE COMBINATÓRIA E TEORIA DOS GRAFOS", "OBRIGATORIA", 4, 60, 2, [], [
          turma("22000295", "T1", [T("SEG", "10:00", "11:40"), T("QUA", "10:00", "11:40")]),
        ]),
        d("22000199", "METODOLOGIA CIENTÍFICA PARA COMPUTAÇÃO", "OBRIGATORIA", 4, 60, 2, [], [
          turma("22000199", "T1", [T("SEX", "10:00", "11:40")]),
        ]),
        d("22000211", "TÉCNICAS DIGITAIS", "OBRIGATORIA", 4, 60, 2, ["22000196"], [
          turma("22000211", "T1", [T("TER", "15:10", "16:50"), T("QUI", "15:10", "16:50")]),
        ]),
      ],
    },
    {
      numero: 3,
      disciplinas: [
        d("22000297", "ALGORITMOS E ESTRUTURAS DE DADOS I", "OBRIGATORIA", 4, 60, 3, ["22000296"], [
          turma("22000297", "T1", [T("TER", "10:00", "11:40"), T("QUI", "10:00", "11:40")]),
        ]),
        d("22000201", "PROGRAMAÇÃO ORIENTADA A OBJETOS", "OBRIGATORIA", 4, 60, 3, ["22000296"], [
          turma("22000201", "T1", [T("SEG", "08:00", "09:40"), T("QUA", "08:00", "09:40")]),
        ]),
        d("22000197", "LINGUAGENS FORMAIS", "OBRIGATORIA", 4, 60, 3, ["22000293"], [
          turma("22000197", "T1", [T("SEG", "15:10", "16:50")]),
          turma("22000197", "T2", [T("QUA", "15:10", "16:50")]),
        ]),
        d("22000181", "ARQUITETURA E ORGANIZAÇÃO DE COMPUTADORES I", "OBRIGATORIA", 4, 60, 3, ["22000211"], [
          turma("22000181", "T1", [T("SEX", "08:00", "09:40")]),
        ]),
        d("11100059", "CÁLCULO 2", "OBRIGATORIA", 4, 60, 3, ["11100058"], [
          turma("11100059", "T1", [T("TER", "13:30", "15:10"), T("QUI", "13:30", "15:10")]),
        ]),
        d("06560017", "SOCIOLOGIA", "OBRIGATORIA", 2, 30, 3, [], [
          turma("06560017", "T1", [T("QUA", "17:10", "18:50")]),
        ]),
      ],
    },
  ],
  optativas: [
    d("22000307", "BANCO DE DADOS AVANÇADO", "OPTATIVA", 4, 60, null, [], [
      turma("22000307", "T1", [T("SEG", "17:10", "18:50")]),
    ]),
    d("22000314", "FERRAMENTAS DE INTELIGÊNCIA ARTIFICIAL", "OPTATIVA", 4, 60, null, [], [
      turma("22000314", "T1", [T("QUI", "17:10", "18:50")]),
    ]),
    d("22000193", "GERÊNCIA DE PROJETOS", "OPTATIVA", 4, 60, null, [], [
      turma("22000193", "T1", [T("TER", "17:10", "18:50")]),
    ]),
    d("11100060", "CÁLCULO 3", "OPTATIVA", 6, 90, null, ["11100059"], [
      turma("11100060", "T1", [T("SEX", "13:30", "15:10")]),
    ]),
  ],
  complementares: [
    d("22000175", "ATIVIDADES COMPLEMENTARES", "COMPLEMENTAR", 0, 320, null, [], []),
  ],
};

/** Calendário acadêmico de exemplo (MVP). O app real busca o índice dinâmico da CRA. */
export const sampleCalendar: AcademicCalendar = {
  ano: 2026,
  inicio: "2026-08-03",
  fim: "2026-12-19",
  recessos: ["2026-09-07", "2026-10-12", "2026-11-02"],
};

export function allDisciplines(course: Course): Discipline[] {
  const base = course.semestres.flatMap((s) => s.disciplinas);
  return [...base, ...course.optativas, ...course.complementares];
}

export function findDiscipline(course: Course, codigo: string): Discipline | undefined {
  return allDisciplines(course).find((x) => x.codigo === codigo);
}
