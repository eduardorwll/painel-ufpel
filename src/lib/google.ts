import type { Course, Dia, TurmaSelecionada } from "./types";
import { resolveGrade } from "./grade";
import { sampleCalendar } from "./sample-data";

const BYDAY: Record<Dia, string> = {
  SEG: "MO",
  TER: "TU",
  QUA: "WE",
  QUI: "TH",
  SEX: "FR",
  SAB: "SA",
};
const WEEKDAY: Record<Dia, number> = { SEG: 1, TER: 2, QUA: 3, QUI: 4, SEX: 5, SAB: 6 };

const pad = (n: number) => String(n).padStart(2, "0");
const parseISO = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

function firstWeekday(from: Date, weekday: number): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  while (d.getDay() !== weekday) d.setDate(d.getDate() + 1);
  return d;
}

function dt(d: Date, time: string): string {
  const [h, m] = time.split(":");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${h}:${m}:00`;
}

export interface GoogleEventInput {
  summary: string;
  description?: string;
  start: string;
  end: string;
  rrule?: string;
  exdates?: string[];
}

/** Monta os eventos recorrentes (por bloco de aula) para a API do Google Calendar. */
export function buildGoogleEvents(
  course: Course,
  selecionadas: TurmaSelecionada[],
): GoogleEventInput[] {
  const grade = resolveGrade(course, selecionadas);
  const until = sampleCalendar.fim.replace(/-/g, "");
  const out: GoogleEventInput[] = [];
  for (const s of grade) {
    for (const b of s.turma.horarios) {
      const d = firstWeekday(parseISO(sampleCalendar.inicio), WEEKDAY[b.dia]);
      out.push({
        summary: `${s.disciplina.nome} (${s.turma.identificador})`,
        description: `Prof.: ${s.turma.professores.map((p) => p.nome).join(", ") || "—"}`,
        start: dt(d, b.inicio),
        end: dt(d, b.fim),
        rrule: `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[b.dia]};UNTIL=${until}T235959Z`,
      });
    }
  }
  return out;
}
