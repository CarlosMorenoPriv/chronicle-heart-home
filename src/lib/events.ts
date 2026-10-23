import type { Author, State } from "@/lib/store";

export type CalEvent = {
  id: string;
  /** "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm" */
  date: string;
  kind: "Cita" | "Control";
  title: string;
  patientId: string;
  patient: string;
  specialist: string;
  specialty: string;
  done: boolean;
};

/** Pending and past appointments plus scheduled next controls for all patients. */
export function allEvents(s: State): CalEvent[] {
  return s.patients.flatMap((p) => [
    ...p.appointments.map((a) => ({ id: a.id, date: a.date, kind: "Cita" as const, title: a.reason, patientId: p.id, patient: p.name, specialist: a.specialist, specialty: a.specialty, done: !!a.done })),
    ...p.controls
      .filter((c) => c.nextDate)
      .map((c) => ({ id: c.id + "-next", date: c.nextDate!, kind: "Control" as const, title: `Próximo ${c.type.toLowerCase()}`, patientId: p.id, patient: p.name, specialist: c.specialist, specialty: c.specialty, done: false })),
  ]);
}

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * Upcoming, not-done events from today up to `days` days ahead.
 * Specialists see only events where they are the specialist; patients see all.
 */
export function upcomingReminders(events: CalEvent[], user: Author, now: Date, days = 7): CalEvent[] {
  const from = dayKey(now);
  const end = new Date(now);
  end.setDate(end.getDate() + days);
  const to = dayKey(end);
  return events
    .filter((e) => !e.done && e.date.slice(0, 10) >= from && e.date.slice(0, 10) <= to)
    .filter((e) => user.role !== "especialista" || e.specialist.trim().toLowerCase() === user.name.trim().toLowerCase())
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Human label for how far away a date is: "Hoy", "Mañana", "En 3 días". */
export function relativeDay(date: string, now: Date): string {
  const a = new Date(dayKey(now) + "T00:00");
  const b = new Date(date.slice(0, 10) + "T00:00");
  const diff = Math.round((b.getTime() - a.getTime()) / 86400000);
  return diff === 0 ? "Hoy" : diff === 1 ? "Mañana" : `En ${diff} días`;
}
