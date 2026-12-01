import type { Dia, TimeBlock } from "./types";

const BYDAY: Record<Dia, string> = { SEG: "MO", TER: "TU", QUA: "WE", QUI: "TH", SEX: "FR", SAB: "SA" };
const WEEKDAY: Record<Dia, number> = { SEG: 1, TER: 2, QUA: 3, QUI: 4, SEX: 5, SAB: 6 };

const pad = (n: number) => String(n).padStart(2, "0");
const fmtDate = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const fmtDateTime = (d: Date, time: string) => {
  const [h, m] = time.split(":");
  return `${fmtDate(d)}T${h}${m}00`;
};
const parseISO = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

function firstWeekday(from: Date, weekday: number): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  while (d.getDay() !== weekday) d.setDate(d.getDate() + 1);
  return d;
}

function recessDates(start: string, end: string, weekday: number, recessos: string[]): Date[] {
  const set = new Set(recessos.map((r) => fmtDate(parseISO(r))));
  const out: Date[] = [];
  const endDate = parseISO(end);
  let d = firstWeekday(parseISO(start), weekday);
  while (d <= endDate) {
    if (set.has(fmtDate(d))) out.push(new Date(d));
    d.setDate(d.getDate() + 7);
  }
  return out;
}

export interface IcsEvent {
  uid: string;
  summary: string;
  description?: string;
  location?: string;
  blocks: TimeBlock[];
  start: string; // YYYY-MM-DD (início do semestre)
  end: string; // YYYY-MM-DD (fim do semestre)
  recessos?: string[]; // YYYY-MM-DD
}

/**
 * Gera um calendário iCalendar (RFC 5545) com eventos **recorrentes** (RRULE semanal
 * até o fim do semestre), respeitando os recessos via EXDATE.
 */
export function generateICS(events: IcsEvent[]): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Painel UFPel//Central do Estudante//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  const stamp = `${fmtDate(new Date())}T000000Z`;

  for (const ev of events) {
    for (const block of ev.blocks) {
      const first = firstWeekday(parseISO(ev.start), WEEKDAY[block.dia]);
      lines.push("BEGIN:VEVENT");
      lines.push(`UID:${ev.uid}-${block.dia}-${block.inicio.replace(":", "")}@painel-ufpel`);
      lines.push(`DTSTAMP:${stamp}`);
      lines.push(`DTSTART:${fmtDateTime(first, block.inicio)}`);
      lines.push(`DTEND:${fmtDateTime(first, block.fim)}`);
      lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[block.dia]};UNTIL=${fmtDate(parseISO(ev.end))}T235959Z`);
      lines.push(`SUMMARY:${ev.summary}`);
      if (ev.description) lines.push(`DESCRIPTION:${ev.description.replace(/\n/g, "\\n")}`);
      if (ev.location) lines.push(`LOCATION:${ev.location}`);
      for (const ex of recessDates(ev.start, ev.end, WEEKDAY[block.dia], ev.recessos ?? [])) {
        lines.push(`EXDATE:${fmtDateTime(ex, block.inicio)}`);
      }
      lines.push("END:VEVENT");
    }
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
