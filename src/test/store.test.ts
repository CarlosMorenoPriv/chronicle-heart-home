import { describe, it, expect } from "vitest";
import { bmi } from "@/lib/store";

describe("bmi", () => {
  it("calcula el IMC con talla en cm", () => {
    expect(bmi(70, 175)).toBeCloseTo(22.86, 2);
  });
});

import { normalize } from "@/lib/store";
describe("normalize", () => {
  it("agrega controles y terapias vacíos a datos guardados antiguos", () => {
    const s = normalize({ patients: [{ id: "a" } as never] });
    expect(s.patients[0]!.controls).toEqual([]);
    expect(s.patients[0]!.therapies).toEqual([]);
    expect(s.specialists.length).toBeGreaterThan(0);
  });
});
