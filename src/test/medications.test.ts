import { describe, expect, it } from "vitest";
import { allMedications, dosesForDay, prescriptionError } from "@/lib/medications";
import { normalize, type Medication } from "@/lib/store";

const med: Medication = {
  id: "rx1",
  name: "Medicamento recetado",
  dose: "500 mg",
  frequency: "Cada 8 horas",
  prescribedBy: "Dra. Ana",
  specialty: "Medicina",
  start: "2026-12-10",
  active: true,
  schedule: { mode: "interval", firstDose: "2026-12-10T07:00", intervalHours: 8 },
};
const hours = (day: string, m = med) => dosesForDay(m, day).map((t) => new Date(t).getHours());

describe("recetas unificadas y dosificación indicada", () => {
  it("reúne las recetas de cada paciente sin copiarlas", () => {
    const s = normalize({
      patients: [
        { id: "p1", medications: [med] },
        { id: "p2", medications: [{ ...med, id: "rx2" }] },
      ] as never,
    });
    expect(allMedications(s).map((r) => [r.patient.id, r.medication.id])).toEqual([
      ["p1", "rx1"],
      ["p2", "rx2"],
    ]);
  });
  it("cada 8 horas desde las 07:00 programa 07:00, 15:00 y 23:00", () => {
    expect(hours("2026-12-10")).toEqual([7, 15, 23]);
  });
  it("mantiene el intervalo al pasar al siguiente día", () => {
    expect(hours("2026-12-11")).toEqual([7, 15, 23]);
  });
  it("no programa antes de la primera dosis", () => {
    expect(dosesForDay(med, "2026-12-09")).toEqual([]);
  });
  it("incluye el último día y no programa después del fin", () => {
    const m = { ...med, end: "2026-12-11" };
    expect(hours("2026-12-11", m)).toEqual([7, 15, 23]);
    expect(dosesForDay(m, "2026-12-12")).toEqual([]);
  });
  it("no programa medicamentos suspendidos", () => {
    expect(dosesForDay({ ...med, active: false }, "2026-12-10")).toEqual([]);
  });
  it("no inventa horarios para recetas antiguas o según necesidad", () => {
    expect(dosesForDay({ ...med, schedule: undefined }, "2026-12-10")).toEqual([]);
    expect(
      dosesForDay(
        {
          ...med,
          schedule: {
            ...med.schedule,
            mode: "needed",
            firstDose: "2026-12-10T07:00",
            intervalHours: 8,
          },
        },
        "2026-12-10",
      ),
    ).toEqual([]);
  });
  it("rechaza un intervalo de cero horas", () => {
    expect(
      prescriptionError({
        ...med,
        schedule: { mode: "interval", firstDose: "2026-12-10T07:00", intervalHours: 0 },
      }),
    ).not.toBe("");
  });
  it("rechaza una fecha de fin anterior al inicio", () => {
    expect(prescriptionError({ ...med, end: "2026-12-09" })).not.toBe("");
  });
});
