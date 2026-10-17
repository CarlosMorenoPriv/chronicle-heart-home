import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Check, ClipboardCheck, Plus } from "lucide-react";
import { useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { FormDialog } from "@/components/FormDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { parseSpecialistOption, specialistOption } from "@/lib/specialists";
import { uid, updatePatient, useStore } from "@/lib/store";

export const Route = createFileRoute("/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda de citas — Salud Compartida" },
      { name: "description", content: "Agenda todas las citas y controles de los pacientes con cada especialista." },
      { property: "og:title", content: "Agenda de citas — Salud Compartida" },
      { property: "og:description", content: "Agendamiento de citas y próximos controles." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AgendaPage,
});

type Item = { key: string; date: string; patientId: string; patient: string; title: string; who: string; specialty: string; kind: "Cita" | "Control"; done?: boolean; apptId?: string };

function AgendaPage() {
  const s = useStore();
  const [view, setView] = useState<"proximas" | "pasadas">("proximas");
  const [spFilter, setSpFilter] = useState("");
  if (!s) return <AppHeader />;
  const now = new Date().toISOString().slice(0, 16);

  const items: Item[] = s.patients.flatMap((p) => [
    ...p.appointments.map((a) => ({ key: a.id, date: a.date, patientId: p.id, patient: p.name, title: a.reason, who: a.specialist, specialty: a.specialty, kind: "Cita" as const, done: a.done, apptId: a.id })),
    ...p.controls.filter((c) => c.nextDate).map((c) => ({ key: c.id + "n", date: c.nextDate!, patientId: p.id, patient: p.name, title: `Próximo ${c.type.toLowerCase()}`, who: c.specialist, specialty: c.specialty, kind: "Control" as const })),
  ]);
  const specialties = [...new Set(items.map((i) => i.specialty).filter(Boolean))].sort();
  const shown = items
    .filter((i) => (view === "proximas" ? !i.done && i.date >= now.slice(0, i.date.length) : i.done || i.date < now.slice(0, i.date.length)))
    .filter((i) => !spFilter || i.specialty === spFilter)
    .sort((a, b) => (view === "proximas" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));

  const patientOpts = s.patients.map((p) => `${p.name} · ${p.id}`);

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <CalendarDays className="size-6 text-primary" /> Agenda
          </h1>
          <FormDialog
            title="Agendar cita"
            trigger={<Button><Plus className="size-4" /> Agendar cita</Button>}
            fields={[
              { name: "patient", label: "Paciente", type: "select", options: patientOpts, required: true },
              { name: "specialist", label: "Especialista", type: "select", options: s.specialists.map(specialistOption), required: true },
              { name: "date", label: "Fecha y hora", type: "datetime-local", required: true },
              { name: "reason", label: "Motivo", required: true },
              { name: "notes", label: "Notas", type: "textarea" },
            ]}
            onSubmit={(v) => {
              const pid = v.patient.split(" · ").at(-1)!;
              const sp = parseSpecialistOption(v.specialist, s.specialists);
              updatePatient(pid, (x) => ({ ...x, appointments: [...x.appointments, { id: uid(), date: v.date, specialist: sp.name, specialty: sp.specialty, reason: v.reason, notes: v.notes }] }));
            }}
          />
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Button size="sm" variant={view === "proximas" ? "default" : "outline"} onClick={() => setView("proximas")}>Próximas</Button>
          <Button size="sm" variant={view === "pasadas" ? "default" : "outline"} onClick={() => setView("pasadas")}>Pasadas / atendidas</Button>
          <select className="h-9 rounded-md border border-input bg-card px-3 text-sm" value={spFilter} onChange={(e) => setSpFilter(e.target.value)}>
            <option value="">Todas las especialidades</option>
            {specialties.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>

        <div className="rounded-3xl border bg-card p-5 shadow-soft">
          {shown.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No hay citas en esta vista.</p>
          ) : (
            <div className="divide-y">
              {shown.map((i) => (
                <div key={i.key} className={`flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between ${i.done ? "opacity-60" : ""}`}>
                  <div className="flex items-start gap-3">
                    <div className="w-20 shrink-0 rounded-xl bg-accent p-2 text-center text-accent-foreground">
                      <p className="text-xs">{new Date(i.date.length === 10 ? i.date + "T12:00" : i.date).toLocaleDateString("es", { month: "short" })}</p>
                      <p className="font-display text-xl font-semibold">{new Date(i.date.length === 10 ? i.date + "T12:00" : i.date).getDate()}</p>
                      {i.date.length > 10 && <p className="text-xs">{i.date.slice(11, 16)}</p>}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{i.title}</p>
                        <Badge variant="secondary">{i.kind === "Control" ? <ClipboardCheck className="size-3" /> : null}{i.kind}</Badge>
                        {i.specialty && <Badge className="bg-accent text-accent-foreground hover:bg-accent">{i.specialty}</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        <Link to="/pacientes/$id" params={{ id: i.patientId }} className="text-foreground hover:text-primary">{i.patient}</Link> · {i.who}
                      </p>
                    </div>
                  </div>
                  {i.apptId && (
                    <Button size="sm" variant={i.done ? "secondary" : "outline"} onClick={() => updatePatient(i.patientId, (x) => ({ ...x, appointments: x.appointments.map((y) => (y.id === i.apptId ? { ...y, done: !y.done } : y)) }))}>
                      <Check className="size-4" /> {i.done ? "Atendida" : "Marcar atendida"}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
