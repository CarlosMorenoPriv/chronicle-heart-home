import { describe, it, expect } from "vitest";
import { bmi } from "@/lib/store";

describe("bmi", () => {
  it("calcula el IMC con talla en cm", () => {
    expect(bmi(70, 175)).toBeCloseTo(22.86, 2);
  });
});
