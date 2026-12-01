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

const SLOT_PATTERNS: TimeBlock[][] = [
  [T("SEG", "08:00", "09:40"), T("QUA", "08:00", "09:40")],
  [T("TER", "08:00", "09:40"), T("QUI", "08:00", "09:40")],
  [T("SEG", "10:00", "11:40"), T("QUA", "10:00", "11:40")],
  [T("TER", "10:00", "11:40"), T("QUI", "10:00", "11:40")],
  [T("SEG", "13:30", "15:10"), T("QUA", "13:30", "15:10")],
  [T("TER", "13:30", "15:10"), T("QUI", "13:30", "15:10")],
  [T("SEX", "08:00", "09:40")],
  [T("SEX", "10:00", "11:40")],
  [T("SEX", "13:30", "15:10")],
  [T("SEG", "15:10", "16:50")],
  [T("TER", "15:10", "16:50")],
  [T("QUA", "15:10", "16:50")],
  [T("QUI", "15:10", "16:50")],
  [T("SEG", "17:10", "18:50")],
  [T("TER", "17:10", "18:50")],
  [T("QUA", "17:10", "18:50")],
];

function autoTurma(codigo: string, i: number): Turma {
  return turma(codigo, "T1", SLOT_PATTERNS[i % SLOT_PATTERNS.length]);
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
            "Resolução de problemas computacionais. Manipulação de variáveis. Elaboração de algoritmos utilizando os fluxos sequencial, condicional e repetições. Vetores, matrizes e registros. Sub-rotinas e funções.",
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
    {
      numero: 4,
      disciplinas: [
        d("11100110", "ÁLGEBRA LINEAR E GEOMETRIA ANALÍTICA", "OBRIGATORIA", 6, 90, 4, [], [autoTurma("11100110", 0)]),
        d("22000299", "ALGORITMOS E ESTRUTURAS DE DADOS II", "OBRIGATORIA", 4, 60, 4, ["22000297"], [autoTurma("22000299", 1)]),
        d("22000182", "ARQUITETURA E ORGANIZAÇÃO DE COMPUTADORES II", "OBRIGATORIA", 4, 60, 4, ["22000181"], [autoTurma("22000182", 2)]),
        d("06730016", "EPISTEMOLOGIA", "OBRIGATORIA", 2, 30, 4, [], [autoTurma("06730016", 6)]),
        d("22000298", "ESTATÍSTICA BÁSICA PARA COMPUTAÇÃO", "OBRIGATORIA", 4, 60, 4, ["11100059"], [autoTurma("22000298", 3)]),
        d("22000205", "TEORIA DA COMPUTAÇÃO", "OBRIGATORIA", 4, 60, 4, ["22000197"], [autoTurma("22000205", 4)]),
      ],
    },
    {
      numero: 5,
      disciplinas: [
        d("22000300", "ALGORITMOS E ESTRUTURAS DE DADOS III", "OBRIGATORIA", 4, 60, 5, ["22000299"], [autoTurma("22000300", 5)]),
        d("22000188", "CONCEITOS DE LINGUAGENS DE PROGRAMAÇÃO", "OBRIGATORIA", 4, 60, 5, ["22000201"], [autoTurma("22000188", 7)]),
        d("22000301", "FUNDAMENTOS DE INTELIGÊNCIA ARTIFICIAL", "OBRIGATORIA", 4, 60, 5, [], [autoTurma("22000301", 8)], {
          ementa:
            "Introdução à Inteligência Artificial: agentes, busca, representação do conhecimento, aprendizado de máquina e aplicações.",
          objetivos: "Compreender os fundamentos e técnicas clássicas de IA e aplicá-las a problemas computacionais.",
          bibliografiaBasica: ["RUSSELL, S.; NORVIG, P. Artificial Intelligence: A Modern Approach. 4. ed. 2020."],
        }),
        d("22000237", "PROGRAMAÇÃO DE SISTEMAS", "OBRIGATORIA", 4, 60, 5, ["22000181", "22000296"], [autoTurma("22000237", 9)]),
        d("22000302", "PROJETO DE BANCO DE DADOS", "OBRIGATORIA", 4, 60, 5, [], [autoTurma("22000302", 10)]),
        d("22000270", "SISTEMAS OPERACIONAIS", "OBRIGATORIA", 4, 60, 5, ["22000182", "22000297"], [autoTurma("22000270", 11)]),
      ],
    },
    {
      numero: 6,
      disciplinas: [
        d("22000268", "CÁLCULO NUMÉRICO COMPUTACIONAL", "OBRIGATORIA", 4, 60, 6, ["22000296", "11100059"], [autoTurma("22000268", 12)]),
        d("22000187", "COMPUTAÇÃO GRÁFICA", "OBRIGATORIA", 4, 60, 6, ["22000297", "11100110"], [autoTurma("22000187", 13)]),
        d("22000189", "ENGENHARIA DE SOFTWARE I", "OBRIGATORIA", 4, 60, 6, ["22000201"], [autoTurma("22000189", 14)], {
          ementa: "Processo de software, requisitos, modelagem, projeto, testes e qualidade.",
        }),
        d("22000273", "REDES DE COMPUTADORES", "OBRIGATORIA", 4, 60, 6, ["22000270"], [autoTurma("22000273", 15)]),
        d("22000203", "SEMÂNTICA FORMAL", "OBRIGATORIA", 4, 60, 6, ["22000197", "22000188"], [autoTurma("22000203", 0)]),
      ],
    },
    {
      numero: 7,
      disciplinas: [
        d("22000304", "DESENVOLVIMENTO DE SOFTWARES", "OBRIGATORIA", 4, 60, 7, ["22000201"], [autoTurma("22000304", 1)]),
        d("22000174", "ENGENHARIA DE SOFTWARE II", "OBRIGATORIA", 4, 60, 7, ["22000189"], [autoTurma("22000174", 2)]),
        d("22000272", "INTRODUÇÃO AO PROCESSAMENTO PARALELO E DISTRIBUÍDO", "OBRIGATORIA", 4, 60, 7, ["22000270"], [autoTurma("22000272", 3)]),
        d("22000303", "PROJETO DE COMPILADORES", "OBRIGATORIA", 4, 60, 7, ["22000197"], [autoTurma("22000303", 4)]),
        d("22000305", "TRABALHO DE CONCLUSÃO DE CURSO I", "OBRIGATORIA", 8, 120, 7, ["22000199"], [autoTurma("22000305", 5)]),
      ],
    },
    {
      numero: 8,
      disciplinas: [
        d("22000186", "COMPUTAÇÃO E SOCIEDADE", "OBRIGATORIA", 4, 60, 8, [], [autoTurma("22000186", 6)]),
        d("22000255", "PROCESSAMENTO DIGITAL DE IMAGENS", "OBRIGATORIA", 4, 60, 8, [], [autoTurma("22000255", 7)]),
        d("22000306", "TRABALHO DE CONCLUSÃO DE CURSO II", "OBRIGATORIA", 8, 120, 8, ["22000305"], [autoTurma("22000306", 8)]),
      ],
    },
  ],
  optativas: [
    d("22000307", "BANCO DE DADOS AVANÇADO", "OPTATIVA", 4, 60, null, [], [turma("22000307", "T1", [T("SEG", "17:10", "18:50")])]),
    d("22000314", "FERRAMENTAS DE INTELIGÊNCIA ARTIFICIAL", "OPTATIVA", 4, 60, null, [], [turma("22000314", "T1", [T("QUI", "17:10", "18:50")])]),
    d("22000193", "GERÊNCIA DE PROJETOS", "OPTATIVA", 4, 60, null, [], [turma("22000193", "T1", [T("TER", "17:10", "18:50")])]),
    d("11100060", "CÁLCULO 3", "OPTATIVA", 6, 90, null, ["11100059"], [turma("11100060", "T1", [T("SEX", "13:30", "15:10")])]),
    d("22000308", "ARQUITETURA E ORGANIZAÇÃO COMPUT. AVANÇADOS", "OPTATIVA", 4, 60, null, [], [autoTurma("22000308", 0)]),
    d("22000310", "AVALIAÇÃO DE DESEMPENHO DE SISTEMAS", "OPTATIVA", 4, 60, null, [], [autoTurma("22000310", 1)]),
    d("22000313", "COMPILADORES AVANÇADO", "OPTATIVA", 4, 60, null, [], [autoTurma("22000313", 2)]),
    d("22000315", "COMPUTAÇÃO FLEXÍVEL", "OPTATIVA", 4, 60, null, [], [autoTurma("22000315", 3)]),
    d("22000309", "COMUNICAÇÃO DE DADOS", "OPTATIVA", 4, 60, null, [], [autoTurma("22000309", 4)]),
    d("22000240", "CONCEPÇÃO DE CIRCUITOS INTEGRADOS", "OPTATIVA", 4, 60, null, [], [autoTurma("22000240", 5)]),
    d("22000317", "ESPECIFICAÇÃO E VERIFICAÇÃO DE SISTEMAS", "OPTATIVA", 4, 60, null, [], [autoTurma("22000317", 6)]),
    d("22000278", "FERRAMENTAS DE CAD", "OPTATIVA", 4, 60, null, [], [autoTurma("22000278", 7)]),
    d("22000176", "INFORMÁTICA INDUSTRIAL", "OPTATIVA", 4, 60, null, [], [autoTurma("22000176", 8)]),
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
