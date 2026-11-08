import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, ChevronRight, Pill, Plus, Search, Users } from "lucide-react";
import { useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { FormDialog } from "@/components/FormDialog";
import { DOCUMENT_TYPES } from "@/components/PatientPanel";
import { Reminders } from "@/components/Reminders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { matchesQuery } from "@/lib/search";
import { age, setState, uid, useStore } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Salud Compartida — Pacientes" },
      { name: "description", content: "Control de citas, medicamentos, dietas, talla y peso compartido entre especialistas." },
      { property: "og:title", content: "Salud Compartida — Pacientes" },
      { property: "og:description", content: "Historial médico interdisciplinario en un solo lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const s = useStore();
  const [q, setQ] = useState("");
  const now = new Date().toISOString();
  const patients = (s?.patients ?? []).filter((p) => matchesQuery(p.name, q));

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <section className="mb-8 overflow-hidden rounded-3xl bg-hero p-8 text-primary-foreground shadow-soft">
          <h1 className="text-3xl font-semibold md:text-4xl">Un solo historial, todos los especialistas</h1>
          <p className="mt-2 max-w-xl opacity-90">
            Citas, medicamentos, recomendaciones, dietas y crecimiento de cada persona, visibles para todo el equipo médico.
          </p>
        </section>

        {s && <Reminders s={s} />}

        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Users className="size-5 text-primary" /> Pacientes
          </h2>
          <FormDialog
            title="Nuevo paciente"
            trigger={
              <Button>
                <Plus className="size-4" /> Agregar
              </Button>
            }
            fields={[
              { name: "name", label: "Nombre completo", required: true },
              { name: "documentType", label: "Tipo de documento", type: "select", options: DOCUMENT_TYPES },
              { name: "documentId", label: "Número de documento" },
              { name: "birthDate", label: "Fecha de nacimiento", type: "date", required: true },
              { name: "sex", label: "Sexo", type: "select", options: ["F", "M"], required: true },
              { name: "phone", label: "Teléfono" },
              { name: "emergencyContact", label: "Contacto de emergencia (nombre)" },
              { name: "emergencyPhone", label: "Teléfono de emergencia" },
              { name: "bloodType", label: "Tipo de sangre", type: "select", options: ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"] },
              { name: "allergies", label: "Alergias" },
              { name: "conditions", label: "Enfermedades / diagnósticos", type: "textarea" },
            ]}
            onSubmit={(v) =>
              setState((st) => ({
                ...st,
                patients: [
                  ...st.patients,
                  {
                    id: uid(),
                    name: v.name,
                    birthDate: v.birthDate,
                    sex: v.sex as "F" | "M",
                    bloodType: v.bloodType,
                    allergies: v.allergies,
                    documentType: v.documentType,
                    documentId: v.documentId,
                    phone: v.phone,
                    emergencyContact: v.emergencyContact,
                    emergencyPhone: v.emergencyPhone,
                    conditions: v.conditions,
                    appointments: [],
                    medications: [],
                    recommendations: [],
                    diets: [],
                    measurements: [],
                    controls: [],
                    therapies: [],
                    consultations: [],
                  },
                ],
              }))
            }
          />
        </div>

        {s && s.patients.length > 0 && (
          <div className="relative mb-4 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Buscar paciente por nombre o apellido…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Buscar paciente"
            />
          </div>
        )}

        {s && s.patients.length === 0 && (
          <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">Aún no hay pacientes. Agrega el primero.</p>
        )}
        {s && s.patients.length > 0 && patients.length === 0 && (
          <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
            Ningún paciente coincide con “{q}”. Revisa el nombre o el apellido.
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {patients.map((p) => {
            const next = p.appointments.filter((a) => !a.done && a.date >= now).sort((a, b) => a.date.localeCompare(b.date))[0];
            const specialties = new Set(p.appointments.map((a) => a.specialty));
            return (
              <Link
                key={p.id}
                to="/pacientes/$id"
                params={{ id: p.id }}
                className="group rounded-2xl border bg-card p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-primary/40"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 place-items-center rounded-full bg-accent font-display font-semibold text-accent-foreground">
                      {p.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                    </span>
                    <div>
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {age(p.birthDate)} años · {specialties.size} especialidades
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="size-5 text-muted-foreground transition group-hover:text-primary" />
                </div>
                <div className="mt-4 space-y-1.5 text-sm">
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <CalendarDays className="size-4 text-primary" />
                    {next ? `${new Date(next.date).toLocaleDateString("es")} · ${next.specialty}` : "Sin citas próximas"}
                  </p>
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Pill className="size-4 text-primary" />
                    {p.medications.filter((m) => m.active).length} medicamentos activos
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
