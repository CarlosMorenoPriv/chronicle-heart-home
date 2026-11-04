import { describe, it, expect } from "vitest";
import { relativeTie } from "@/lib/family";
const p = (relationship: string, sex: "F" | "M") => ({ relationship, sex }) as never;
describe("relativeTie", () => {
  it("dos hijos son hermanos", () => expect(relativeTie(p("Hijo", "M"), p("Hija", "F"))).toBe("Hermana"));
  it("el padre visto por el hijo es Padre", () => expect(relativeTie(p("Hijo", "M"), p("Padre", "M"))).toBe("Padre"));
  it("el hijo visto por el padre es Hijo", () => expect(relativeTie(p("Padre", "M"), p("Hijo", "M"))).toBe("Hijo"));
});
