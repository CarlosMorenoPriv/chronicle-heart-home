import { describe, it, expect } from "vitest";
import { bmi, lastMeasurement, normalize } from "@/lib/store";

describe("bmi", () => {
  it("calcula el IMC con talla en cm", () => {
    expect(bmi(70, 175)).toBeCloseTo(22.86, 2);
  });
});

describe("normalize", () => {
  it("agrega controles y terapias vacíos a datos guardados antiguos", () => {
    const s = normalize({ patients: [{ id: "a" } as never] });
    expect(s.patients[0]!.controls).toEqual([]);
    expect(s.patients[0]!.therapies).toEqual([]);
    expect(s.specialists.length).toBeGreaterThan(0);
  });
});

describe("lastMeasurement", () => {
  const patient = (measurements: { id: string; date: string; weight: number; height: number }[]) =>
    ({ id: "p1", measurements } as never);

  it("toma la medición más reciente, no la última agregada", () => {
    const m = lastMeasurement(patient([
      { id: "a", date: "2026-09-10", weight: 32.4, height: 137.5 },
      { id: "b", date: "2026-01-10", weight: 30.2, height: 132 },
      { id: "c", date: "2026-11-06", weight: 33.5, height: 139 },
    ]));
    expect(m).toMatchObject({ id: "c", weight: 33.5, height: 139 });
  });

  it("devuelve undefined si nunca se midió", () => {
    expect(lastMeasurement(patient([]))).toBeUndefined();
  });
});
