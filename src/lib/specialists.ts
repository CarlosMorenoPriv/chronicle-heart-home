import type { Specialist } from "@/lib/store";

/** Option label used in select fields: "Name — Specialty". */
export const specialistOption = (s: Specialist) => `${s.name} — ${s.specialty}`;

export function parseSpecialistOption(value: string, list: Specialist[]) {
  const found = list.find((s) => specialistOption(s) === value);
  return found ? { name: found.name, specialty: found.specialty } : { name: value, specialty: "" };
}
