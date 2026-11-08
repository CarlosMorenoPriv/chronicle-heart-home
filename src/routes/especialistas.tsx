import { createFileRoute } from "@tanstack/react-router";
import { Clock, Mail, MapPin, Pencil, Phone, Plus, Search, Stethoscope, Trash2 } from "lucide-react";
import { useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { FormDialog, type Field } from "@/components/FormDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { matchesQuery } from "@/lib/search";
import { setState, uid, useStore, type Specialist } from "@/lib/store";
import { DEFAULT_SPECIALTIES } from "@/lib/specialties";

const OTHER = "Otra (escribir abajo)";

export const Route = createFileRoute("/especialistas")({
  head: () => ({
    meta: [
      { title: "Especialistas — Salud Compartida" },
      { name: "description", content: "Directorio de especialistas con especialidad, contacto y horarios de atención." },
      { property: "og:title", content: "Especialistas — Salud Compartida" },
      { property: "og:description", content: "Directorio del equipo médico interdisciplinario." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SpecialistsPage,
});

const fields = (opts: string[], sp?: Specialist): Field[] => [
  { name: "name", label: "Nombre", required: true, placeholder: "Dra. Ana Rojas", defaultValue: sp?.name },
  { name: "specialty", label: "Especialidad", type: "select", options: [...opts, OTHER], required: true, defaultValue: sp?.specialty },
  { name: "otherSpecialty", label: "Otra especialidad (si no está en la lista)" },
  { name: "phone", label: "Teléfono", defaultValue: sp?.phone },
  { name: "email", label: "Correo", defaultValue: sp?.email },
  { name: "place", label: "Consultorio / dirección", defaultValue: sp?.place },
  { name: "schedule", label: "Horario de atención", placeholder: "Lun a Vie 8:00–12:00", defaultValue: sp?.schedule },
];

const toSpecialist = (v: Record<string, string>, id: string): Specialist => ({
  id,
  name: v.name,
  specialty: v.specialty === OTHER ? v.otherSpecialty.trim() || "General" : v.specialty,
  phone: v.phone,
  email: v.email,
  place: v.place,
  schedule: v.schedule,
});

function SpecialistsPage() {
  const s = useStore();
  const [q, setQ] = useState("");
  const [spec, setSpec] = useState("");
  const all = s?.specialists ?? [];
  const opts = [...new Set([...DEFAULT_SPECIALTIES, ...all.map((x) => x.specialty)])].sort((a, b) => a.localeCompare(b));
  const list = (s?.specialists ?? [])
    .filter((x) => matchesQuery(`${x.name} ${x.specialty}`, q) && (!spec || x.specialty === spec))
    .sort((a, b) => a.specialty.localeCompare(b.specialty) || a.name.localeCompare(b.name));

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <Stethoscope className="size-6 text-primary" /> Especialistas
          </h1>
          <FormDialog
            title="Nuevo especialista"
            trigger={<Button><Plus className="size-4" /> Agregar</Button>}
            fields={fields(opts)}
            onSubmit={(v) => setState((st) => ({ ...st, specialists: [...st.specialists, toSpecialist(v, uid())] }))}
          />
        </div>
        <div className="relative mb-4 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar por nombre, apellido o especialidad…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Buscar especialista"
          />
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          <Button size="sm" variant={!spec ? "default" : "outline"} onClick={() => setSpec("")}>Todas</Button>
          {opts.map((o) => (
            <Button key={o} size="sm" variant={spec === o ? "default" : "outline"} onClick={() => setSpec(o)}>
              {o} ({all.filter((x) => x.specialty === o).length})
            </Button>
          ))}
        </div>
        {s && list.length === 0 && (
          <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
            {q || spec ? `Ningún especialista coincide con la búsqueda${q ? ` “${q}”` : ""}.` : "No hay especialistas todavía. Usa Agregar para registrar uno."}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((sp) => (
            <div key={sp.id} className="rounded-2xl border bg-card p-5 shadow-soft">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{sp.name}</p>
                  <Badge className="mt-1 bg-accent text-accent-foreground hover:bg-accent">{sp.specialty}</Badge>
                </div>
                <div className="flex">
                  <FormDialog
                    title="Editar especialista"
                    trigger={<Button size="icon" variant="ghost" aria-label="Editar"><Pencil className="size-4 text-muted-foreground" /></Button>}
                    fields={fields(opts, sp)}
                    onSubmit={(v) => setState((st) => ({ ...st, specialists: st.specialists.map((x) => (x.id === sp.id ? toSpecialist(v, sp.id) : x)) }))}
                  />
                  <Button size="icon" variant="ghost" aria-label="Eliminar" onClick={() => confirm("¿Eliminar este especialista?") && setState((st) => ({ ...st, specialists: st.specialists.filter((x) => x.id !== sp.id) }))}>
                    <Trash2 className="size-4 text-muted-foreground" />
                  </Button>
                </div>
              </div>
              <div className="mt-3 space-y-1 text-sm text-muted-foreground">
                {sp.schedule && <p className="flex items-center gap-2"><Clock className="size-4 text-primary" />{sp.schedule}</p>}
                {sp.phone && <p className="flex items-center gap-2"><Phone className="size-4 text-primary" />{sp.phone}</p>}
                {sp.email && <p className="flex items-center gap-2"><Mail className="size-4 text-primary" />{sp.email}</p>}
                {sp.place && <p className="flex items-center gap-2"><MapPin className="size-4 text-primary" />{sp.place}</p>}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
