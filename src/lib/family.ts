import type { Patient } from "@/lib/store";

const gen = (r?: string) => {
  if (!r) return null;
  if (["Padre", "Madre", "Esposo/a o pareja"].includes(r)) return "parent";
  if (["Hijo", "Hija", "Hermano", "Hermana"].includes(r)) return "child";
  if (["Abuelo", "Abuela"].includes(r)) return "grand";
  return null;
};

/** Relationship of `other` as seen from `me`, inside the same family group. */
export function relativeTie(me: Patient, other: Patient): string {
  const a = gen(me.relationship), b = gen(other.relationship);
  const f = other.sex === "F";
  if (a === "child" && b === "child") return f ? "Hermana" : "Hermano";
  if (a === "child" && b === "parent") return f ? "Madre" : "Padre";
  if (a === "child" && b === "grand") return f ? "Abuela" : "Abuelo";
  if (a === "parent" && b === "child") return f ? "Hija" : "Hijo";
  if (a === "parent" && b === "parent") return "Esposo/a o pareja";
  if (a === "grand" && b === "child") return f ? "Nieta" : "Nieto";
  if (a === "grand" && b === "parent") return f ? "Hija" : "Hijo";
  return other.relationship || "Familiar";
}

export function tieGroup(tie: string): string {
  if (["Padre", "Madre"].includes(tie)) return "Padres";
  if (["Hermano", "Hermana"].includes(tie)) return "Hermanos";
  if (["Hijo", "Hija"].includes(tie)) return "Hijos";
  if (["Abuelo", "Abuela"].includes(tie)) return "Abuelos";
  if (["Nieto", "Nieta"].includes(tie)) return "Nietos";
  if (tie === "Esposo/a o pareja") return "Pareja";
  return "Otros familiares";
}
export const TIE_ORDER = ["Abuelos", "Padres", "Pareja", "Hermanos", "Hijos", "Nietos", "Otros familiares"];
