import type { Patient, State } from "@/lib/store";

/**
 * Converts the app state to database rows and back, and works out which rows changed.
 * The app keeps working on one in-memory State (as it did with localStorage); the store
 * saves only the rows that differ from what the database already has.
 */

export type Row = Record<string, unknown>;
export type Rows = Record<Table, Row[]>;

/** Parents before children: the order upserts run in. Deletes run in reverse. */
export const TABLES = [
  "profiles",
  "families",
  "specialists",
  "patients",
  "appointments",
  "medications",
  "recommendations",
  "diets",
  "measurements",
  "controls",
  "therapies",
  "consultations",
] as const;
export type Table = (typeof TABLES)[number];

/** Fields per table, as "appField:db_column" or just "name" when both match. */
const FIELDS: Record<Exclude<Table, "profiles">, string[]> = {
  families: [
    "id",
    "name",
    "fatherConditions:father_conditions",
    "motherConditions:mother_conditions",
    "notes",
  ],
  specialists: ["id", "name", "specialty", "phone", "email", "place", "schedule"],
  patients: [
    "id",
    "name",
    "birthDate:birth_date",
    "sex",
    "photo",
    "bloodType:blood_type",
    "allergies",
    "documentType:document_type",
    "documentId:document_id",
    "phone",
    "emergencyContact:emergency_contact",
    "emergencyPhone:emergency_phone",
    "conditions",
    "familyId:family_id",
    "relationship",
  ],
  appointments: ["id", "date", "specialist", "specialty", "reason", "notes", "done"],
  medications: [
    "id",
    "name",
    "dose",
    "frequency",
    "prescribedBy:prescribed_by",
    "specialty",
    "start",
    "end",
    "active",
    "consultationId:consultation_id",
    "instructions",
    "schedule",
    "taken",
  ],
  recommendations: ["id", "date", "text", "author"],
  diets: ["id", "date", "title", "details", "author"],
  measurements: ["id", "date", "weight", "height"],
  controls: ["id", "date", "type", "specialist", "specialty", "findings", "nextDate:next_date"],
  therapies: [
    "id",
    "name",
    "therapist",
    "specialty",
    "frequency",
    "sessionsPlanned:sessions_planned",
    "sessionsDone:sessions_done",
    "start",
    "notes",
    "active",
  ],
  consultations: [
    "id",
    "date",
    "author",
    "specialty",
    "notes",
    "reason",
    "findings",
    "diagnosis",
    "plan",
    "tasks",
  ],
};

/** The patient lists stored in their own tables, keyed by table name. */
const CHILDREN = [
  "appointments",
  "medications",
  "recommendations",
  "diets",
  "measurements",
  "controls",
  "therapies",
  "consultations",
] as const satisfies readonly (keyof Patient & Table)[];

const pairs = (table: keyof typeof FIELDS) =>
  FIELDS[table].map((f) => (f.includes(":") ? f.split(":") : [f, f]) as [string, string]);

function toRow(table: keyof typeof FIELDS, item: object, position: number, extra: Row = {}): Row {
  const row: Row = { ...extra, position };
  for (const [app, db] of pairs(table)) row[db] = (item as Row)[app] ?? null;
  return row;
}

function fromRow<T>(table: keyof typeof FIELDS, row: Row): T {
  const item: Row = {};
  for (const [app, db] of pairs(table))
    if (row[db] !== null && row[db] !== undefined) item[app] = row[db];
  return item as T;
}

const byPosition = (a: Row, b: Row) => Number(a.position) - Number(b.position);

export function toRows(s: State, userId: string): Rows {
  const rows = Object.fromEntries(TABLES.map((t) => [t, [] as Row[]])) as Rows;
  rows.profiles.push({
    id: userId,
    role: s.user.role,
    name: s.user.name,
    specialty: s.user.specialty ?? null,
  });
  s.families.forEach((f, i) => rows.families.push(toRow("families", f, i)));
  s.specialists.forEach((sp, i) => rows.specialists.push(toRow("specialists", sp, i)));
  s.patients.forEach((p, i) => {
    rows.patients.push(toRow("patients", p, i));
    for (const t of CHILDREN)
      (p[t] ?? []).forEach((c, j) => rows[t].push(toRow(t, c, j, { patient_id: p.id })));
  });
  return rows;
}

export function fromRows(rows: Rows, fallbackName: string): State {
  const profile = rows.profiles[0];
  const children = Object.fromEntries(
    CHILDREN.map((t) => [t, new Map<string, unknown[]>()]),
  ) as Record<(typeof CHILDREN)[number], Map<string, unknown[]>>;
  for (const t of CHILDREN) {
    for (const r of [...rows[t]].sort(byPosition)) {
      const list = children[t].get(r.patient_id as string) ?? [];
      list.push(fromRow(t, r));
      children[t].set(r.patient_id as string, list);
    }
  }
  return {
    user: profile
      ? {
          role: profile.role as State["user"]["role"],
          name: (profile.name as string) || fallbackName,
          ...(profile.specialty ? { specialty: profile.specialty as string } : {}),
        }
      : { role: "paciente", name: fallbackName },
    families: [...rows.families].sort(byPosition).map((r) => fromRow("families", r)),
    specialists: [...rows.specialists].sort(byPosition).map((r) => fromRow("specialists", r)),
    patients: [...rows.patients].sort(byPosition).map((r) => {
      const p = fromRow<Patient>("patients", r);
      for (const t of CHILDREN) (p as Record<string, unknown>)[t] = children[t].get(p.id) ?? [];
      return p;
    }),
  };
}

export type Plan = { upserts: [Table, Row[]][]; deletes: [Table, string[]][] };

/** Rows that are new or changed go to upserts; rows that disappeared go to deletes. */
export function diffRows(prev: Rows, next: Rows): Plan {
  const plan: Plan = { upserts: [], deletes: [] };
  for (const t of TABLES) {
    const before = new Map(prev[t].map((r) => [r.id as string, JSON.stringify(r)]));
    const changed = next[t].filter((r) => before.get(r.id as string) !== JSON.stringify(r));
    if (changed.length) plan.upserts.push([t, changed]);
    const kept = new Set(next[t].map((r) => r.id as string));
    const gone = [...before.keys()].filter((id) => !kept.has(id));
    if (gone.length) plan.deletes.unshift([t, gone]);
  }
  return plan;
}

export const emptyRows = (): Rows =>
  Object.fromEntries(TABLES.map((t) => [t, []])) as unknown as Rows;
