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
        end: "2026-12-12",
      },
    ]);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20261212T235959Z");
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
        end: "2026-12-12",
        recessos: ["2026-09-07"],
      },
    ]);
    expect(ics).toContain("EXDATE:20260907T080000");
  });

  test("adiciona EXDATE para dias facultativos", () => {
    const ics = generateICS(
      [
        {
          uid: "x",
          summary: "A",
          blocks: [{ dia: "SEG", inicio: "08:00", fim: "09:40" }],
          start: "2026-08-03",
          end: "2026-12-12",
        },
      ],
      { facultativos: ["2026-09-14"] },
    );
    expect(ics).toContain("EXDATE:20260914T080000");
  });

  test("adiciona evento de início dos exames (dia inteiro)", () => {
    const ics = generateICS([], { exames: ["2026-12-14"] });
    expect(ics).toContain("SUMMARY:Início dos exames");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261214");
    expect(ics).toContain("DTEND;VALUE=DATE:20261215");
  });
});
