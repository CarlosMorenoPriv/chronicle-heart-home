import type { State } from "@/lib/store";

/** Reads what the browser-only version saved. Accepts the JSON itself or it wrapped in quotes. */
export function parseLegacy(text: string): Partial<State> {
  let data: unknown = JSON.parse(text.trim());
  if (typeof data === "string") data = JSON.parse(data);
  if (!data || typeof data !== "object" || !Array.isArray((data as State).patients)) {
    throw new Error(
      "El texto no tiene el formato de los datos de la app (falta la lista de pacientes).",
    );
  }
  return data as Partial<State>;
}
