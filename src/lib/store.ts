import { useSyncExternalStore } from "react";
import { diffRows, emptyRows, fromRows, TABLES, toRows, type Row, type Rows, type Table } from "@/lib/db";
import { supabase } from "@/lib/supabase";

export type Role = "paciente" | "especialista";
export type Author = { role: Role; name: string; specialty?: string };

export type Appointment = { id: string; date: string; specialist: string; specialty: string; reason: string; notes?: string; done?: boolean };
export type Medication = { id: string; name: string; dose: string; frequency: string; prescribedBy: string; specialty: string; start: string; end?: string; active: boolean; consultationId?: string; instructions?: string; schedule?: { mode: "interval" | "needed"; firstDose: string; intervalHours: number }; taken?: Record<string, string> };
export type Recommendation = { id: string; date: string; text: string; author: Author };
export type Diet = { id: string; date: string; title: string; details: string; author: Author };
export type Measurement = { id: string; date: string; weight: number; height: number };
export type Control = { id: string; date: string; type: string; specialist: string; specialty: string; findings: string; nextDate?: string };
export type Therapy = { id: string; name: string; therapist: string; specialty: string; frequency: string; sessionsPlanned: number; sessionsDone: number; start: string; notes?: string; active: boolean };
export type FollowUpTask = { id: string; text: string; owner: string; due: string; done: boolean };
export type Consultation = { id: string; date: string; author: Author; specialty: string; notes: string; reason: string; findings: string; diagnosis: string; plan: string; tasks: FollowUpTask[] };
export type Family = { id: string; name: string; fatherConditions: string; motherConditions: string; notes?: string };
export type Specialist = { id: string; name: string; specialty: string; phone?: string; email?: string; place?: string; schedule?: string };

export type Patient = {
  id: string;
  name: string;
  birthDate: string;
  sex: "F" | "M";
  /** Foto del paciente como data URL (imagen reducida, guardada en el dispositivo). */
  photo?: string;
  bloodType?: string;
  allergies?: string;
  documentType?: string;
  documentId?: string;
  phone?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  conditions?: string;
  familyId?: string;
  relationship?: string;
  appointments: Appointment[];
  medications: Medication[];
  recommendations: Recommendation[];
  diets: Diet[];
  measurements: Measurement[];
  controls: Control[];
  therapies: Therapy[];
  consultations: Consultation[];
};

export type State = { user: Author; patients: Patient[]; specialists: Specialist[]; families: Family[] };

/** Fills fields added in later versions so older saved data keeps working. */
export function normalize(raw: Partial<State>): State {
  return {
    user: raw.user ?? seed.user,
    specialists: raw.specialists ?? seed.specialists,
    families: raw.families ?? [],
    patients: (raw.patients ?? []).map((p) => ({ ...p, controls: p.controls ?? [], therapies: p.therapies ?? [], consultations: p.consultations ?? [] })),
  };
}

const KEY = "control-medico-v1";
export const uid = () => Math.random().toString(36).slice(2, 10);

export const RELATIONSHIPS = ["Padre", "Madre", "Hijo", "Hija", "Hermano", "Hermana", "Abuelo", "Abuela", "Nieto", "Nieta", "Tío", "Tía", "Primo", "Prima", "Esposo/a o pareja", "Otro"];

const seed: State = {
  user: { role: "paciente", name: "Familia" },
  patients: [
    {
      id: "demo1",
      name: "María Fernanda López",
      birthDate: "2016-04-12",
      sex: "F",
      bloodType: "O+",
      allergies: "Penicilina",
      conditions: "Asma leve",
      familyId: "fam1",
      relationship: "Hija",
      appointments: [
        { id: uid(), date: "2026-10-22T09:30", specialist: "Dra. Ana Rojas", specialty: "Pediatría", reason: "Control de crecimiento" },
        { id: uid(), date: "2026-10-28T15:00", specialist: "Dr. Luis Paz", specialty: "Neumología", reason: "Revisión de asma" },
        { id: uid(), date: "2026-09-10T10:00", specialist: "Lic. Sofía Vargas", specialty: "Nutrición", reason: "Plan alimentario", done: true },
      ],
      medications: [
        { id: uid(), name: "Salbutamol inhalador", dose: "2 puffs", frequency: "Si hay crisis", prescribedBy: "Dr. Luis Paz", specialty: "Neumología", start: "2026-08-01", active: true },
        { id: uid(), name: "Vitamina D", dose: "400 UI", frequency: "1 vez al día", prescribedBy: "Dra. Ana Rojas", specialty: "Pediatría", start: "2026-07-15", active: true },
      ],
      recommendations: [
        { id: uid(), date: "2026-09-10", text: "Evitar bebidas azucaradas y aumentar el consumo de agua.", author: { role: "especialista", name: "Lic. Sofía Vargas", specialty: "Nutrición" } },
        { id: uid(), date: "2026-08-01", text: "Actividad física moderada permitida; llevar inhalador siempre.", author: { role: "especialista", name: "Dr. Luis Paz", specialty: "Neumología" } },
      ],
      diets: [
        { id: uid(), date: "2026-09-10", title: "Plan balanceado escolar", details: "Desayuno: avena con fruta. Almuerzo: proteína + verduras + cereal. Merienda: yogur natural. Cena ligera.", author: { role: "especialista", name: "Lic. Sofía Vargas", specialty: "Nutrición" } },
      ],
      measurements: [
        { id: uid(), date: "2026-01-10", weight: 30.2, height: 132 },
        { id: uid(), date: "2026-04-12", weight: 31.0, height: 134 },
        { id: uid(), date: "2026-07-15", weight: 31.8, height: 136 },
        { id: uid(), date: "2026-09-10", weight: 32.4, height: 137.5 },
      ],
      controls: [
        { id: uid(), date: "2026-09-10", type: "Control nutricional", specialist: "Lic. Sofía Vargas", specialty: "Nutrición", findings: "Buen apego al plan. Peso dentro de lo esperado.", nextDate: "2026-11-10" },
      ],
      therapies: [
        { id: uid(), name: "Terapia respiratoria", therapist: "Lic. Carla Méndez", specialty: "Fisioterapia", frequency: "2 veces por semana", sessionsPlanned: 12, sessionsDone: 5, start: "2026-09-01", active: true },
      ],
      consultations: [],
    },
  ],
  families: [{ id: "fam1", name: "Familia López", fatherConditions: "Hipertensión arterial", motherConditions: "Asma, rinitis alérgica" }],
  specialists: [
    { id: "sp1", name: "Dra. Ana Rojas", specialty: "Pediatría", phone: "", place: "", schedule: "Lun a Vie 8:00–12:00" },
    { id: "sp2", name: "Dr. Luis Paz", specialty: "Neumología", schedule: "Mar y Jue 14:00–18:00" },
    { id: "sp3", name: "Lic. Sofía Vargas", specialty: "Nutrición", schedule: "Lun, Mié, Vie 9:00–13:00" },
    { id: "sp4", name: "Lic. Carla Méndez", specialty: "Fisioterapia", schedule: "Lun a Sáb 7:00–15:00" },
  ],
};

/** Where the pre-database version kept everything in the browser; read only to import it. */
export const LEGACY_KEY = KEY;
export const sampleState = seed;

// The app works on one in-memory State, loaded from Supabase after login. Every change
// is shown at once and then saved: only the rows that differ from the database are sent.
let state: State | null = null;
let userId: string | null = null;
let synced: Rows = emptyRows();
let saving = false;
let pending = false;
let retry: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export type SyncStatus = "idle" | "saving" | "saved" | "error";
let status: SyncStatus = "idle";
const statusListeners = new Set<() => void>();
function setStatus(s: SyncStatus) {
  status = s;
  statusListeners.forEach((l) => l());
}

const notify = () => listeners.forEach((l) => l());

/** Supabase returns at most 1000 rows per request, so read each table in pages. */
async function fetchTable(table: Table, uid: string): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    let q = supabase().from(table).select("*").order("id").range(from, from + 999);
    if (table === "profiles") q = q.eq("id", uid);
    const { data, error } = await q;
    if (error) throw error;
    out.push(...(data as Row[]));
    if (data.length < 1000) return out;
  }
}

/** Loads everything for the signed-in user. Throws if the database can't be read. */
export async function loadStore(uid: string, fallbackName: string) {
  const tables = await Promise.all(TABLES.map((t) => fetchTable(t, uid)));
  const rows = Object.fromEntries(TABLES.map((t, i) => [t, tables[i]])) as Rows;
  state = fromRows(rows, fallbackName);
  userId = uid;
  // Compare future changes against the app's own shape of what was loaded, so nothing
  // is re-sent just because the database fills in columns the app doesn't use.
  synced = toRows(state, uid);
  if (!rows.profiles.length) synced.profiles = [];
  notify();
  if (!rows.profiles.length) void save();
}

export function clearStore() {
  state = null;
  userId = null;
  synced = emptyRows();
  clearTimeout(retry);
  setStatus("idle");
  notify();
}

async function save() {
  if (!state || !userId) return;
  if (saving) {
    pending = true;
    return;
  }
  saving = true;
  pending = false;
  clearTimeout(retry);
  setStatus("saving");
  const next = toRows(state, userId);
  const plan = diffRows(synced, next);
  try {
    for (const [table, rows] of plan.upserts) {
      for (let i = 0; i < rows.length; i += 500) {
        const { error } = await supabase().from(table).upsert(rows.slice(i, i + 500));
        if (error) throw error;
      }
    }
    for (const [table, ids] of plan.deletes) {
      const { error } = await supabase().from(table).delete().in("id", ids);
      if (error) throw error;
    }
    synced = next;
    setStatus("saved");
  } catch (e) {
    console.error("No se pudieron guardar los cambios", e);
    setStatus("error");
    // Nothing is lost: the next attempt sends everything that still differs.
    retry = setTimeout(() => void save(), 5000);
  } finally {
    saving = false;
  }
  if (pending) void save();
}

/** True while some change hasn't reached the database yet. */
export const hasUnsavedChanges = () => saving || pending || status === "error";

export function setState(fn: (s: State) => State) {
  if (!state) return;
  state = fn(state);
  notify();
  void save();
}

/**
 * Adds data saved by the browser-only version. Patients, families and specialists with
 * the same id are replaced by the imported copy; everything else already here is kept.
 */
export function importState(raw: Partial<State>) {
  const data = normalize({ ...raw, specialists: raw.specialists ?? [] });
  const merge = <T extends { id: string }>(current: T[], incoming: T[]) => {
    const ids = new Set(incoming.map((x) => x.id));
    return [...current.filter((x) => !ids.has(x.id)), ...incoming];
  };
  setState((s) => ({
    ...s,
    families: merge(s.families, data.families),
    specialists: merge(s.specialists, data.specialists),
    patients: merge(s.patients, data.patients),
  }));
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      statusListeners.add(l);
      return () => statusListeners.delete(l);
    },
    () => status,
    () => "idle",
  );
}

const load = () => state;

export function updatePatient(id: string, fn: (p: Patient) => Patient) {
  setState((s) => ({ ...s, patients: s.patients.map((p) => (p.id === id ? fn(p) : p)) }));
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Returns null during server render, before login and while loading; then the data. */
export function useStore(): State | null {
  return useSyncExternalStore(subscribe, load, () => null);
}

export function bmi(weight: number, heightCm: number) {
  const m = heightCm / 100;
  return m > 0 ? weight / (m * m) : 0;
}

/** The most recent weight/height record, by date. Returns undefined if nothing measured. */
export function lastMeasurement(p: Patient): Measurement | undefined {
  return [...p.measurements].sort((a, b) => b.date.localeCompare(a.date))[0];
}

export function age(birth: string) {
  const b = new Date(birth);
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--;
  return a;
}
