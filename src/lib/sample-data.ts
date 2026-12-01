import type {
  AcademicCalendar,
  Course,
  Discipline,
  ProfessorPerfil,
  ProjetoResumo,
  TimeBlock,
  Turma,
} from "./types";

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
    professores: extra.professores ?? [
      { nome: "Guilherme Tomaschewski Netto", papel: "RESPONSAVEL" },
    ],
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

const NOMES_PROFESSORES = [
  "Guilherme Tomaschewski Netto",
  "Ana Marilza Pernas Fleischmann",
  "Daiane Fonseca Freitas",
  "Luciano Volcan Agostini",
  "Anderson Priebe Ferrugem",
];

/** Duas turmas por disciplina (horários e professores distintos) para simular escolha real. */
function autoTurmas(codigo: string, i: number): Turma[] {
  return [
    turma(codigo, "T1", SLOT_PATTERNS[i % SLOT_PATTERNS.length], {
      professores: [{ nome: NOMES_PROFESSORES[i % NOMES_PROFESSORES.length], papel: "RESPONSAVEL" }],
    }),
    turma(codigo, "T2", SLOT_PATTERNS[(i + 5) % SLOT_PATTERNS.length], {
      professores: [
        { nome: NOMES_PROFESSORES[(i + 1) % NOMES_PROFESSORES.length], papel: "RESPONSAVEL" },
      ],
    }),
  ];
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
        d("22000294", "ALGORITMOS E PROGRAMAÇÃO", "OBRIGATORIA", 4, 60, 1, [], autoTurmas("22000294", 0), {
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
        d("22000196", "INTRODUÇÃO À CIÊNCIA DA COMPUTAÇÃO", "OBRIGATORIA", 4, 60, 1, [], autoTurmas("22000196", 2)),
        d("22000207", "LABORATÓRIO DE COMPUTAÇÃO", "OBRIGATORIA", 2, 30, 1, [], autoTurmas("22000207", 6)),
        d("22000224", "LÓGICA PARA COMPUTAÇÃO", "OBRIGATORIA", 4, 60, 1, [], autoTurmas("22000224", 3)),
        d("22000293", "SISTEMAS DISCRETOS", "OBRIGATORIA", 4, 60, 1, [], autoTurmas("22000293", 4)),
      ],
    },
    {
      numero: 2,
      disciplinas: [
        d("22000296", "PROGRAMAÇÃO DE COMPUTADORES", "OBRIGATORIA", 4, 60, 2, ["22000294"], [
          ...autoTurmas("22000296", 1),
          turma("22000296", "M3", [T("TER", "13:30", "15:10"), T("QUI", "13:30", "15:10")], {
            cursos: ["3910"],
            matriculados: 8,
            professores: [{ nome: "Prof. Eng. Comp.", papel: "RESPONSAVEL" }],
          }),
        ]),
        d("11100058", "CÁLCULO 1", "OBRIGATORIA", 4, 60, 2, [], autoTurmas("11100058", 4)),
        d("22000295", "ANÁLISE COMBINATÓRIA E TEORIA DOS GRAFOS", "OBRIGATORIA", 4, 60, 2, [], autoTurmas("22000295", 2)),
        d("22000199", "METODOLOGIA CIENTÍFICA PARA COMPUTAÇÃO", "OBRIGATORIA", 4, 60, 2, [], autoTurmas("22000199", 7)),
        d("22000211", "TÉCNICAS DIGITAIS", "OBRIGATORIA", 4, 60, 2, ["22000196"], autoTurmas("22000211", 9)),
      ],
    },
    {
      numero: 3,
      disciplinas: [
        d("22000297", "ALGORITMOS E ESTRUTURAS DE DADOS I", "OBRIGATORIA", 4, 60, 3, ["22000296"], autoTurmas("22000297", 3)),
        d("22000201", "PROGRAMAÇÃO ORIENTADA A OBJETOS", "OBRIGATORIA", 4, 60, 3, ["22000296"], autoTurmas("22000201", 0)),
        d("22000197", "LINGUAGENS FORMAIS", "OBRIGATORIA", 4, 60, 3, ["22000293"], autoTurmas("22000197", 9)),
        d("22000181", "ARQUITETURA E ORGANIZAÇÃO DE COMPUTADORES I", "OBRIGATORIA", 4, 60, 3, ["22000211"], autoTurmas("22000181", 6)),
        d("11100059", "CÁLCULO 2", "OBRIGATORIA", 4, 60, 3, ["11100058"], autoTurmas("11100059", 5)),
        d("06560017", "SOCIOLOGIA", "OBRIGATORIA", 2, 30, 3, [], autoTurmas("06560017", 13)),
      ],
    },
    {
      numero: 4,
      disciplinas: [
        d("11100110", "ÁLGEBRA LINEAR E GEOMETRIA ANALÍTICA", "OBRIGATORIA", 6, 90, 4, [], autoTurmas("11100110", 4)),
        d("22000299", "ALGORITMOS E ESTRUTURAS DE DADOS II", "OBRIGATORIA", 4, 60, 4, ["22000297"], autoTurmas("22000299", 1)),
        d("22000182", "ARQUITETURA E ORGANIZAÇÃO DE COMPUTADORES II", "OBRIGATORIA", 4, 60, 4, ["22000181"], autoTurmas("22000182", 2)),
        d("06730016", "EPISTEMOLOGIA", "OBRIGATORIA", 2, 30, 4, [], autoTurmas("06730016", 6)),
        d("22000298", "ESTATÍSTICA BÁSICA PARA COMPUTAÇÃO", "OBRIGATORIA", 4, 60, 4, ["11100059"], autoTurmas("22000298", 3)),
        d("22000205", "TEORIA DA COMPUTAÇÃO", "OBRIGATORIA", 4, 60, 4, ["22000197"], autoTurmas("22000205", 5)),
      ],
    },
    {
      numero: 5,
      disciplinas: [
        d("22000300", "ALGORITMOS E ESTRUTURAS DE DADOS III", "OBRIGATORIA", 4, 60, 5, ["22000299"], autoTurmas("22000300", 5)),
        d("22000188", "CONCEITOS DE LINGUAGENS DE PROGRAMAÇÃO", "OBRIGATORIA", 4, 60, 5, ["22000201"], autoTurmas("22000188", 7)),
        d("22000301", "FUNDAMENTOS DE INTELIGÊNCIA ARTIFICIAL", "OBRIGATORIA", 4, 60, 5, [], autoTurmas("22000301", 8), {
          ementa:
            "Introdução à Inteligência Artificial: agentes, busca, representação do conhecimento, aprendizado de máquina e aplicações.",
          objetivos: "Compreender os fundamentos e técnicas clássicas de IA e aplicá-las a problemas computacionais.",
          bibliografiaBasica: ["RUSSELL, S.; NORVIG, P. Artificial Intelligence: A Modern Approach. 4. ed. 2020."],
        }),
        d("22000237", "PROGRAMAÇÃO DE SISTEMAS", "OBRIGATORIA", 4, 60, 5, ["22000181", "22000296"], autoTurmas("22000237", 9)),
        d("22000302", "PROJETO DE BANCO DE DADOS", "OBRIGATORIA", 4, 60, 5, [], autoTurmas("22000302", 10)),
        d("22000270", "SISTEMAS OPERACIONAIS", "OBRIGATORIA", 4, 60, 5, ["22000182", "22000297"], autoTurmas("22000270", 11)),
      ],
    },
    {
      numero: 6,
      disciplinas: [
        d("22000268", "CÁLCULO NUMÉRICO COMPUTACIONAL", "OBRIGATORIA", 4, 60, 6, ["22000296", "11100059"], autoTurmas("22000268", 12)),
        d("22000187", "COMPUTAÇÃO GRÁFICA", "OBRIGATORIA", 4, 60, 6, ["22000297", "11100110"], autoTurmas("22000187", 13)),
        d("22000189", "ENGENHARIA DE SOFTWARE I", "OBRIGATORIA", 4, 60, 6, ["22000201"], autoTurmas("22000189", 14), {
          ementa: "Processo de software, requisitos, modelagem, projeto, testes e qualidade.",
        }),
        d("22000273", "REDES DE COMPUTADORES", "OBRIGATORIA", 4, 60, 6, ["22000270"], autoTurmas("22000273", 15)),
        d("22000203", "SEMÂNTICA FORMAL", "OBRIGATORIA", 4, 60, 6, ["22000197", "22000188"], autoTurmas("22000203", 0)),
      ],
    },
    {
      numero: 7,
      disciplinas: [
        d("22000304", "DESENVOLVIMENTO DE SOFTWARES", "OBRIGATORIA", 4, 60, 7, ["22000201"], autoTurmas("22000304", 1)),
        d("22000174", "ENGENHARIA DE SOFTWARE II", "OBRIGATORIA", 4, 60, 7, ["22000189"], autoTurmas("22000174", 2)),
        d("22000272", "INTRODUÇÃO AO PROCESSAMENTO PARALELO E DISTRIBUÍDO", "OBRIGATORIA", 4, 60, 7, ["22000270"], autoTurmas("22000272", 3)),
        d("22000303", "PROJETO DE COMPILADORES", "OBRIGATORIA", 4, 60, 7, ["22000197"], autoTurmas("22000303", 4)),
        d("22000305", "TRABALHO DE CONCLUSÃO DE CURSO I", "OBRIGATORIA", 8, 120, 7, ["22000199"], autoTurmas("22000305", 5)),
      ],
    },
    {
      numero: 8,
      disciplinas: [
        d("22000186", "COMPUTAÇÃO E SOCIEDADE", "OBRIGATORIA", 4, 60, 8, [], autoTurmas("22000186", 6)),
        d("22000255", "PROCESSAMENTO DIGITAL DE IMAGENS", "OBRIGATORIA", 4, 60, 8, [], autoTurmas("22000255", 7)),
        d("22000306", "TRABALHO DE CONCLUSÃO DE CURSO II", "OBRIGATORIA", 8, 120, 8, ["22000305"], autoTurmas("22000306", 8)),
      ],
    },
  ],
  optativas: [
    d("22000307", "BANCO DE DADOS AVANÇADO", "OPTATIVA", 4, 60, null, [], autoTurmas("22000307", 13)),
    d("22000314", "FERRAMENTAS DE INTELIGÊNCIA ARTIFICIAL", "OPTATIVA", 4, 60, null, [], autoTurmas("22000314", 12)),
    d("22000193", "GERÊNCIA DE PROJETOS", "OPTATIVA", 4, 60, null, [], autoTurmas("22000193", 14)),
    d("11100060", "CÁLCULO 3", "OPTATIVA", 6, 90, null, ["11100059"], autoTurmas("11100060", 8)),
    d("22000308", "ARQUITETURA E ORGANIZAÇÃO COMPUT. AVANÇADOS", "OPTATIVA", 4, 60, null, [], autoTurmas("22000308", 0)),
    d("22000310", "AVALIAÇÃO DE DESEMPENHO DE SISTEMAS", "OPTATIVA", 4, 60, null, [], autoTurmas("22000310", 1)),
    d("22000313", "COMPILADORES AVANÇADO", "OPTATIVA", 4, 60, null, [], autoTurmas("22000313", 2)),
    d("22000315", "COMPUTAÇÃO FLEXÍVEL", "OPTATIVA", 4, 60, null, [], autoTurmas("22000315", 3)),
    d("22000309", "COMUNICAÇÃO DE DADOS", "OPTATIVA", 4, 60, null, [], autoTurmas("22000309", 4)),
    d("22000240", "CONCEPÇÃO DE CIRCUITOS INTEGRADOS", "OPTATIVA", 4, 60, null, [], autoTurmas("22000240", 5)),
    d("22000317", "ESPECIFICAÇÃO E VERIFICAÇÃO DE SISTEMAS", "OPTATIVA", 4, 60, null, [], autoTurmas("22000317", 6)),
    d("22000278", "FERRAMENTAS DE CAD", "OPTATIVA", 4, 60, null, [], autoTurmas("22000278", 7)),
    d("22000176", "INFORMÁTICA INDUSTRIAL", "OPTATIVA", 4, 60, null, [], autoTurmas("22000176", 9)),
  ],
  complementares: [
    d("22000175", "ATIVIDADES COMPLEMENTARES", "COMPLEMENTAR", 0, 320, null, [], []),
  ],
};

/** Calendário acadêmico de exemplo (MVP). O app real busca o índice dinâmico da CRA. */
export const sampleCalendar: AcademicCalendar = {
  ano: 2026,
  inicio: "2026-08-03",
  fim: "2026-12-12",
  recessos: ["2026-09-07", "2026-10-12", "2026-11-02", "2026-11-20"],
  exames: ["2026-12-14"],
  facultativos: ["2026-10-28"],
};

export function allDisciplines(course: Course): Discipline[] {
  const base = course.semestres.flatMap((s) => s.disciplinas);
  return [...base, ...course.optativas, ...course.complementares];
}

export function findDiscipline(course: Course, codigo: string): Discipline | undefined {
  return allDisciplines(course).find((x) => x.codigo === codigo);
}

/**
 * Dados "worst case" para o break-ui (dev-only): nomes muito longos, muitos
 * pré-requisitos, disciplina sem turma e lista grande de optativas.
 */
export const worstCourse: Course = {
  codigo: "3900",
  nome: "Ciência da Computação — Bacharelado com Ênfase em Sistemas Complexos e Computação de Alto Desempenho",
  semestres: [
    {
      numero: 1,
      disciplinas: [
        d(
          "22000999",
          "INTRODUÇÃO ÀS METODOLOGIAS AVANÇADAS DE PESQUISA OPERACIONAL E OTIMIZAÇÃO COMBINATÓRIA APLICADA A SISTEMAS COMPLEXOS E DISTRIBUÍDOS",
          "OBRIGATORIA",
          4,
          60,
          1,
          ["22000294", "22000196", "22000207", "22000224", "22000293", "22000296", "11100058", "22000295"],
          autoTurmas("22000999", 0),
        ),
        d("22000998", "DISCIPLINA SEM TURMA OFERTADA", "OBRIGATORIA", 0, 0, 1, [], []),
        d(
          "22000997",
          "LABORATÓRIO DE PESQUISA APLICADA COM NOME MUITO LONGO PARA TESTAR TRUNCAMENTO E QUEBRA DE LINHA",
          "OBRIGATORIA",
          4,
          60,
          1,
          [],
          autoTurmas("22000997", 1),
        ),
      ],
    },
  ],
  optativas: Array.from({ length: 40 }, (_, i) =>
    d(
      `2299${String(i).padStart(4, "0")}`,
      `OPTATIVA DE NOME EXTREMAMENTE LONGO PARA TESTAR A LISTA ${i + 1} — TÓPICOS ESPECIAIS EM COMPUTAÇÃO`,
      "OPTATIVA",
      4,
      60,
      null,
      [],
      autoTurmas(`2299${String(i).padStart(4, "0")}`, i),
    ),
  ),
  complementares: [
    d("22000175", "ATIVIDADES COMPLEMENTARES", "COMPLEMENTAR", 0, 320, null, [], []),
  ],
};

export const sampleProfessores: ProfessorPerfil[] = [
  {
    id: "132456",
    nome: "GUILHERME TOMASCHEWSKI NETTO",
    formacao:
      "Doutorado em Oceanologia (FURG, 2019) · Mestrado em Computação (UFRGS, 2000) · Graduação em Ciência da Computação (UCPel, 1995)",
    areas: ["Sistemas de Computação", "Sistemas ciberfísicos"],
    lattesUrl: "http://lattes.cnpq.br/5706816490232270",
    projetos: [
      {
        id: "u7901",
        titulo: "Gurias da Comp",
        tipo: "EXTENSAO",
        inicio: "2024-03-31",
        fim: "2030-03-31",
        ch: 1,
        coordenador: "GUILHERME TOMASCHEWSKI NETTO",
      },
      {
        id: "u9876",
        titulo: "Semana Acadêmica da Computação (SACOMP)",
        tipo: "EXTENSAO",
        inicio: "2025-07-08",
        fim: "2028-07-07",
        ch: 12,
      },
      {
        id: "u1506",
        titulo: "Programa de Monitoria da UFPel",
        tipo: "ENSINO",
        inicio: "2019-04-01",
        fim: "2027-02-01",
        ch: 5,
      },
    ],
    disciplinas: [
      { codigo: "22000294", nome: "ALGORITMOS E PROGRAMAÇÃO", periodo: "2026/2" },
      { codigo: "22000207", nome: "LABORATÓRIO DE COMPUTAÇÃO", periodo: "2026/2" },
      { codigo: "22000296", nome: "PROGRAMAÇÃO DE COMPUTADORES", periodo: "2026/2" },
    ],
  },
  {
    id: "18899",
    nome: "DAIANE FONSECA FREITAS",
    formacao: "Mestrado em Computação · Graduação em Ciência da Computação",
    areas: ["Engenharia de Software", "Educação em Computação"],
    projetos: [
      {
        id: "p-daiane-1",
        titulo: "Práticas de Programação para Ingressantes",
        tipo: "ENSINO",
        inicio: "2024-03-01",
        fim: "2026-12-31",
        ch: 4,
        coordenador: "DAIANE FONSECA FREITAS",
      },
    ],
    disciplinas: [
      { codigo: "22000294", nome: "ALGORITMOS E PROGRAMAÇÃO", periodo: "2026/2" },
      { codigo: "22000296", nome: "PROGRAMAÇÃO DE COMPUTADORES", periodo: "2026/2" },
    ],
  },
  {
    id: "33068",
    nome: "ANA MARILZA PERNAS FLEISCHMANN",
    formacao: "Doutorado em Computação · Mestrado em Computação",
    areas: ["Sistemas Distribuídos", "Internet das Coisas", "Visão Computacional"],
    projetos: [
      {
        id: "p-ana-1",
        titulo: "Pesquisa em Visão Computacional e IoT",
        tipo: "PESQUISA",
        inicio: "2024-01-01",
        fim: "2026-12-31",
        ch: 8,
        coordenador: "ANA MARILZA PERNAS FLEISCHMANN",
      },
      {
        id: "p-ana-2",
        titulo: "Laboratório de Sistemas Embarcados",
        tipo: "ENSINO",
        inicio: "2023-03-01",
        fim: "2026-03-01",
        ch: 6,
      },
    ],
    disciplinas: [
      { codigo: "22000196", nome: "INTRODUÇÃO À CIÊNCIA DA COMPUTAÇÃO", periodo: "2026/2" },
      { codigo: "22000270", nome: "SISTEMAS OPERACIONAIS", periodo: "2026/1" },
    ],
  },
  {
    id: "27452",
    nome: "LUCIANO VOLCAN AGOSTINI",
    formacao: "Doutorado em Computação (UFRGS) · Mestrado em Computação (UFRGS)",
    areas: ["Arquitetura de Computadores", "Projeto de Circuitos Integrados"],
    projetos: [
      {
        id: "p-luciano-1",
        titulo: "Pesquisa em Arquiteturas de Hardware Dedicado",
        tipo: "PESQUISA",
        inicio: "2023-01-01",
        fim: "2027-12-31",
        ch: 10,
        coordenador: "LUCIANO VOLCAN AGOSTINI",
      },
    ],
    disciplinas: [
      { codigo: "22000181", nome: "ARQUITETURA E ORGANIZAÇÃO DE COMPUTADORES I", periodo: "2026/2" },
      { codigo: "22000182", nome: "ARQUITETURA E ORGANIZAÇÃO DE COMPUTADORES II", periodo: "2026/1" },
    ],
  },
];

export const sampleProjetos: ProjetoResumo[] = [
  {
    id: "u7901",
    titulo: "Gurias da Comp",
    tipo: "EXTENSAO",
    inicio: "2024-03-31",
    fim: "2030-03-31",
    ch: 1,
    coordenador: "GUILHERME TOMASCHEWSKI NETTO",
  },
  {
    id: "u6411",
    titulo: "Veículo aquático não tripulado para monitoramento ambiental",
    tipo: "PESQUISA",
    inicio: "2023-02-06",
    fim: "2027-02-06",
    coordenador: "GUILHERME TOMASCHEWSKI NETTO",
  },
  {
    id: "u9876",
    titulo: "Semana Acadêmica da Computação (SACOMP)",
    tipo: "EXTENSAO",
    inicio: "2025-07-08",
    fim: "2028-07-07",
    ch: 12,
  },
  {
    id: "u1506",
    titulo: "Programa de Monitoria da UFPel",
    tipo: "ENSINO",
    inicio: "2019-04-01",
    fim: "2027-02-01",
    ch: 5,
  },
  {
    id: "p-ana-1",
    titulo: "Pesquisa em Visão Computacional e IoT",
    tipo: "PESQUISA",
    inicio: "2024-01-01",
    fim: "2026-12-31",
    ch: 8,
    coordenador: "ANA MARILZA PERNAS FLEISCHMANN",
  },
];

export const sampleOtherCourses: Course[] = [
  {
    codigo: "3910",
    nome: "Engenharia de Computação",
    semestres: [
      {
        numero: 1,
        disciplinas: [
          d("22000294", "ALGORITMOS E PROGRAMAÇÃO", "OBRIGATORIA", 4, 60, 1, [], autoTurmas("22000294", 1)),
          d("22000296", "PROGRAMAÇÃO DE COMPUTADORES", "OBRIGATORIA", 4, 60, 1, [], autoTurmas("22000296", 2)),
        ],
      },
      {
        numero: 2,
        disciplinas: [
          d("22000297", "ALGORITMOS E ESTRUTURAS DE DADOS I", "OBRIGATORIA", 4, 60, 2, ["22000296"], autoTurmas("22000297", 3)),
          d("22000181", "ARQUITETURA E ORGANIZAÇÃO DE COMPUTADORES I", "OBRIGATORIA", 4, 60, 2, [], autoTurmas("22000181", 4)),
        ],
      },
    ],
    optativas: [],
    complementares: [],
  },
  {
    codigo: "6100",
    nome: "Engenharia de Materiais",
    semestres: [
      {
        numero: 1,
        disciplinas: [
          d("22000294", "ALGORITMOS E PROGRAMAÇÃO", "OBRIGATORIA", 4, 60, 1, [], autoTurmas("22000294", 5)),
        ],
      },
    ],
    optativas: [],
    complementares: [],
  },
];
