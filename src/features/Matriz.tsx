import type { AcademicCalendar, Course } from "../lib/types";
import { Calendar } from "./Calendar";

/** Simulador de rematrícula: o calendário da grade simulada em tempo real (sem exportação). */
export function Matriz({ course, calendar }: { course: Course; calendar: AcademicCalendar }) {
  return <Calendar course={course} calendar={calendar} mode="simulador" />;
}
