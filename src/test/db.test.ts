import { describe, expect, it } from "vitest";
import { diffRows, emptyRows, fromRows, toRows } from "@/lib/db";
import { sampleState, type State } from "@/lib/store";

const USER = "00000000-0000-0000-0000-000000000001";

/** What Supabase hands back: every column present, missing values as null. */
function roundTrip(s: State) {
  return fromRows(toRows(s, USER), "x");
}

describe("toRows / fromRows", () => {
  it("devuelve exactamente el mismo estado al guardar y volver a leer", () => {
    expect(roundTrip(sampleState)).toEqual(sampleState);
  });

  it("conserva el orden de las listas aunque la base las devuelva desordenadas", () => {
    const rows = toRows(sampleState, USER);
    rows.measurements.reverse();
    rows.specialists.reverse();
    expect(fromRows(rows, "x")).toEqual(sampleState);
  });

  it("guarda campos anidados de medicamentos y consultas", () => {
    const s: State = structuredClone(sampleState);
    s.patients[0]!.medications[0]!.schedule = {
      mode: "interval",
      firstDose: "2026-10-01T08:00",
      intervalHours: 8,
    };
    s.patients[0]!.medications[0]!.taken = { "2026-10-01T08:00": "2026-10-01T08:05" };
    s.patients[0]!.consultations = [
      {
        id: "c1",
        date: "2026-10-01",
        author: { role: "especialista", name: "Dra. Ana Rojas", specialty: "Pediatría" },
        specialty: "Pediatría",
        notes: "n",
        reason: "r",
        findings: "f",
        diagnosis: "d",
        plan: "p",
        tasks: [{ id: "t1", text: "Control", owner: "Familia", due: "1 mes", done: false }],
      },
    ];
    expect(roundTrip(s)).toEqual(s);
  });
});

describe("diffRows", () => {
  it("no envía nada si no hubo cambios", () => {
    const rows = toRows(sampleState, USER);
    expect(diffRows(rows, toRows(sampleState, USER))).toEqual({ upserts: [], deletes: [] });
  });

  it("al cargar por primera vez envía todo, padres antes que hijos", () => {
    const plan = diffRows(emptyRows(), toRows(sampleState, USER));
    const order = plan.upserts.map(([t]) => t);
    expect(order.indexOf("families")).toBeLessThan(order.indexOf("patients"));
    expect(order.indexOf("patients")).toBeLessThan(order.indexOf("appointments"));
  });

  it("envía solo la fila cambiada y borra la que se quitó", () => {
    const before = toRows(sampleState, USER);
    const s: State = structuredClone(sampleState);
    const p = s.patients[0]!;
    p.allergies = "Ninguna";
    const removed = p.appointments.pop()!;
    const plan = diffRows(before, toRows(s, USER));
    expect(plan.upserts).toEqual([
      ["patients", [expect.objectContaining({ id: p.id, allergies: "Ninguna" })]],
    ]);
    expect(plan.deletes).toEqual([["appointments", [removed.id]]]);
  });
});
