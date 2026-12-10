import type { Medication, Patient, State } from "@/lib/store";

export function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function prescriptionError(m: Medication): string {
  if (!m.name.trim() || !m.dose.trim() || !m.prescribedBy.trim())
    return "Completa el medicamento, la dosis y el médico que lo ordenó.";
  if (!m.schedule || !Number.isFinite(new Date(m.schedule.firstDose).getTime()))
    return "Indica una fecha y hora de inicio válidas.";
  if (m.end && m.end < m.schedule.firstDose.slice(0, 10))
    return "La fecha de fin no puede ser anterior al inicio.";
  if (
    m.schedule.mode === "interval" &&
    (!Number.isFinite(m.schedule.intervalHours) ||
      m.schedule.intervalHours < 1 ||
      m.schedule.intervalHours > 168)
  )
    return "Indica un intervalo entre 1 y 168 horas, según la receta.";
  return "";
}

/** Exact elapsed intervals from the prescribed first dose; inclusive local end date. */
export function dosesForDay(m: Medication, day: string): string[] {
  if (!m.active || !m.schedule || m.schedule.mode !== "interval" || prescriptionError(m)) return [];
  const first = new Date(m.schedule.firstDose).getTime();
  const from = new Date(`${day}T00:00:00`).getTime();
  const endOfDay = new Date(`${day}T00:00:00`);
  endOfDay.setDate(endOfDay.getDate() + 1);
  const until = endOfDay.getTime();
  if (!Number.isFinite(from) || (m.end && day > m.end)) return [];
  const interval = m.schedule.intervalHours * 3600000;
  const n = Math.max(0, Math.ceil((from - first) / interval));
  const doses: string[] = [];
  for (let t = first + n * interval; t < until; t += interval)
    doses.push(new Date(t).toISOString());
  return doses;
}

export function allMedications(s: State): { patient: Patient; medication: Medication }[] {
  return s.patients.flatMap((patient) =>
    patient.medications.map((medication) => ({ patient, medication })),
  );
}
