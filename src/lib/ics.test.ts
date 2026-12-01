import { describe, expect, test } from "bun:test";
import { generateICS } from "./ics";

describe("generateICS", () => {
  test("gera RRULE semanal com BYDAY e UNTIL", () => {
    const ics = generateICS([
      {
        uid: "22000294-T1",
        summary: "ALGORITMOS E PROGRAMAÇÃO",
        blocks: [{ dia: "SEG", inicio: "08:00", fim: "09:40" }],
        start: "2026-08-03",
        end: "2026-12-19",
      },
    ]);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20261219T235959Z");
    expect(ics).toContain("DTSTART:20260803T080000");
    expect(ics).toContain("END:VCALENDAR");
  });

  test("adiciona EXDATE para recessos que caem no dia da aula", () => {
    const ics = generateICS([
      {
        uid: "x",
        summary: "A",
        blocks: [{ dia: "SEG", inicio: "08:00", fim: "09:40" }],
        start: "2026-08-03",
        end: "2026-12-19",
        recessos: ["2026-09-07"],
      },
    ]);
    expect(ics).toContain("EXDATE:20260907T080000");
  });
});
