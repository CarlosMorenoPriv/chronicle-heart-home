import { describe, it, expect } from "vitest";
import { upcomingReminders, type CalEvent } from "@/lib/events";

const ev = (id: string, date: string, specialist: string, done = false): CalEvent => ({ id, date, kind: "Cita", title: "x", patientId: "p", patient: "P", specialist, specialty: "S", done });
const now = new Date(2026, 9, 28, 10, 0);
const events = [ev("hoy", "2026-10-28T15:00", "Dr. A"), ev("7d", "2026-11-04", "Dr. B"), ev("8d", "2026-11-05", "Dr. A"), ev("ayer", "2026-10-27", "Dr. A"), ev("hecha", "2026-10-29", "Dr. A", true)];

describe("recordatorios", () => {
  it("el paciente ve las citas pendientes de hoy a 7 días", () => {
    expect(upcomingReminders(events, { role: "paciente", name: "Fam" }, now).map((e) => e.id)).toEqual(["hoy", "7d"]);
  });
  it("el especialista solo ve las suyas", () => {
    expect(upcomingReminders(events, { role: "especialista", name: "dr. a" }, now).map((e) => e.id)).toEqual(["hoy"]);
  });
});
