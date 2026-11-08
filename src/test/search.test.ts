import { describe, expect, it } from "vitest";
import { matchesQuery } from "@/lib/search";

describe("matchesQuery", () => {
  it("finds a patient by first or last name, ignoring accents and case", () => {
    const name = "María Fernanda López";
    expect(matchesQuery(name, "maria")).toBe(true);
    expect(matchesQuery(name, "LOPEZ")).toBe(true);
    expect(matchesQuery(name, "fernanda")).toBe(true);
  });

  it("matches when every query word appears, in any order", () => {
    expect(matchesQuery("María Fernanda López", "lopez maria")).toBe(true);
    expect(matchesQuery("María Fernanda López", "lopez carlos")).toBe(false);
  });

  it("finds a specialist by name or specialty", () => {
    const text = "Dra. Ana Rojas Pediatría";
    expect(matchesQuery(text, "rojas")).toBe(true);
    expect(matchesQuery(text, "pediatria")).toBe(true);
    expect(matchesQuery(text, "cardiologia")).toBe(false);
  });

  it("empty query matches everything", () => {
    expect(matchesQuery("cualquier cosa", "  ")).toBe(true);
  });
});
