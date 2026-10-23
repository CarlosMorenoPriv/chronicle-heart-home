import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, ArrowLeft, CalendarDays, Check, ClipboardCheck, Lightbulb, Plus, Pill, Ruler, Salad, Stethoscope, Trash2 } from "lucide-react";
import { parseSpecialistOption, specialistOption } from "@/lib/specialists";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useMemo, useState, type ReactNode } from "react";
import { AppHeader } from "@/components/AppHeader";
import { FormDialog } from "@/components/FormDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { age, bmi, uid, updatePatient, useStore, type Author, type Patient } from "@/lib/store";

export const Route = createFileRoute("/pacientes/$id")({
  head: () => ({
    meta: [
      { title: "Ficha del paciente — Salud Compartida" },
      { name: "description", content: "Historial interdisciplinario: citas, medicamentos, recomendaciones, dietas y crecimiento." },
      { property: "og:title", content: "Ficha del paciente — Salud Compartida" },
      { property: "og:description", content: "Historial médico compartido entre especialistas." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PatientPage,
});

const fmt = (d: string) => new Date(d.length === 10 ? d + "T12:00" : d).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
const today = () => new Date().toISOString().slice(0, 10);

function PatientPage() {
  const { id } = Route.useParams();
  const s = useStore();
  const p = s?.patients.find((x) => x.id === id);
  if (!s) return <AppHeader />;
  if (!p)
    return (
      <div>
        <AppHeader />
        <p className="p-10 text-center text-muted-foreground">Paciente no encontrado.</p>
      </div>
    );
  const u = s.user;
  const up = (fn: (p: Patient) => Patient) => updatePatient(p.id, fn);
  const spOpts = s.specialists.map(specialistOption);

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Link to="/" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
          <ArrowLeft className="size-4" /> Pacientes
        </Link>
        <section className="mb-6 rounded-3xl border bg-card p-6 shadow-soft">
          <h1 className="text-2xl font-semibold md:text-3xl">{p.name}</h1>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            <Badge variant="secondary">{age(p.birthDate)} años</Badge>
            <Badge variant="secondary">{p.sex === "F" ? "Femenino" : "Masculino"}</Badge>
            {p.bloodType && <Badge variant="secondary">Sangre {p.bloodType}</Badge>}
            {p.allergies && <Badge variant="destructive">Alergias: {p.allergies}</Badge>}
          </div>
          {p.conditions && <p className="mt-3 text-sm text-muted-foreground">{p.conditions}</p>}
          {(p.documentId || p.phone || p.emergencyContact || p.emergencyPhone) && (
            <div className="mt-3 grid gap-1 text-sm text-muted-foreground sm:grid-cols-2">
              {p.documentId && <p>Documento: <span className="text-foreground">{p.documentId}</span></p>}
              {p.phone && <p>Teléfono: <span className="text-foreground">{p.phone}</span></p>}
              {(p.emergencyContact || p.emergencyPhone) && (
                <p>Emergencia: <span className="text-foreground">{[p.emergencyContact, p.emergencyPhone].filter(Boolean).join(" · ")}</span></p>
              )}
            </div>
          )}
        </section>

        <Tabs defaultValue="resumen">
          <TabsList className="mb-4 flex h-auto flex-wrap justify-start">
            <TabsTrigger value="resumen">Resumen</TabsTrigger>
            <TabsTrigger value="citas">Citas</TabsTrigger>
            <TabsTrigger value="meds">Medicamentos</TabsTrigger>
            <TabsTrigger value="controles">Controles</TabsTrigger>
            <TabsTrigger value="terapias">Terapias</TabsTrigger>
            <TabsTrigger value="recs">Recomendaciones</TabsTrigger>
            <TabsTrigger value="dietas">Dietas</TabsTrigger>
            <TabsTrigger value="talla">Talla y peso</TabsTrigger>
          </TabsList>

          <TabsContent value="resumen"><Summary p={p} /></TabsContent>

          <TabsContent value="citas">
            <Section
              title="Citas"
              icon={<CalendarDays className="size-5" />}
              action={
                <FormDialog
                  title="Nueva cita"
                  trigger={<AddBtn />}
                  fields={[
                    { name: "date", label: "Fecha y hora", type: "datetime-local", required: true },
                    { name: "specialist", label: "Especialista", type: "select", options: spOpts, required: true },
                    { name: "reason", label: "Motivo", required: true },
                    { name: "notes", label: "Notas", type: "textarea" },
                  ]}
                  onSubmit={(v) => {
                    const sp = parseSpecialistOption(v.specialist, s.specialists);
                    up((x) => ({ ...x, appointments: [...x.appointments, { id: uid(), date: v.date, specialist: sp.name, specialty: sp.specialty, reason: v.reason, notes: v.notes }] }));
                  }}
                />
              }
            >
              {[...p.appointments].sort((a, b) => b.date.localeCompare(a.date)).map((a) => (
                <Row
                  key={a.id}
                  muted={a.done}
                  title={a.reason}
                  meta={`${new Date(a.date).toLocaleString("es", { dateStyle: "medium", timeStyle: "short" })} · ${a.specialist}`}
                  tag={a.specialty}
                  body={a.notes}
                  extra={
                    <Button size="sm" variant={a.done ? "secondary" : "outline"} onClick={() => up((x) => ({ ...x, appointments: x.appointments.map((y) => (y.id === a.id ? { ...y, done: !y.done } : y)) }))}>
                      <Check className="size-4" /> {a.done ? "Atendida" : "Marcar"}
                    </Button>
                  }
                  onDelete={() => up((x) => ({ ...x, appointments: x.appointments.filter((y) => y.id !== a.id) }))}
                />
              ))}
            </Section>
          </TabsContent>

          <TabsContent value="meds">
            <Section
              title="Medicamentos"
              icon={<Pill className="size-5" />}
              action={
                <FormDialog
                  title="Nuevo medicamento"
                  trigger={<AddBtn />}
                  fields={[
                    { name: "name", label: "Medicamento", required: true },
                    { name: "dose", label: "Dosis", required: true, placeholder: "500 mg" },
                    { name: "frequency", label: "Frecuencia", required: true, placeholder: "Cada 8 horas" },
                    { name: "prescribedBy", label: "Recetado por", required: true, defaultValue: u.role === "especialista" ? u.name : "" },
                    { name: "specialty", label: "Especialidad", required: true, defaultValue: u.specialty ?? "" },
                    { name: "start", label: "Inicio", type: "date", required: true, defaultValue: today() },
                    { name: "end", label: "Fin (opcional)", type: "date" },
                  ]}
                  onSubmit={(v) => up((x) => ({ ...x, medications: [...x.medications, { id: uid(), name: v.name, dose: v.dose, frequency: v.frequency, prescribedBy: v.prescribedBy, specialty: v.specialty, start: v.start, end: v.end || undefined, active: true }] }))}
                />
              }
            >
              {[...p.medications].sort((a, b) => Number(b.active) - Number(a.active)).map((m) => (
                <Row
                  key={m.id}
                  muted={!m.active}
                  title={`${m.name} · ${m.dose}`}
                  meta={`${m.frequency} · desde ${fmt(m.start)}${m.end ? " hasta " + fmt(m.end) : ""} · ${m.prescribedBy}`}
                  tag={m.specialty}
                  extra={
                    <Button size="sm" variant="outline" onClick={() => up((x) => ({ ...x, medications: x.medications.map((y) => (y.id === m.id ? { ...y, active: !y.active } : y)) }))}>
                      {m.active ? "Suspender" : "Reactivar"}
                    </Button>
                  }
                  onDelete={() => up((x) => ({ ...x, medications: x.medications.filter((y) => y.id !== m.id) }))}
                />
              ))}
            </Section>
          </TabsContent>

          <TabsContent value="recs">
            <Section
              title="Recomendaciones"
              icon={<Lightbulb className="size-5" />}
              action={
                <FormDialog
                  title="Nueva recomendación"
                  trigger={<AddBtn />}
                  fields={[{ name: "text", label: `Recomendación (firmada por ${u.name}${u.specialty ? ", " + u.specialty : ""})`, type: "textarea", required: true }]}
                  onSubmit={(v) => up((x) => ({ ...x, recommendations: [...x.recommendations, { id: uid(), date: today(), text: v.text, author: u }] }))}
                />
              }
            >
              {[...p.recommendations].sort((a, b) => b.date.localeCompare(a.date)).map((r) => (
                <Row key={r.id} title={r.text} meta={`${fmt(r.date)} · ${authorLabel(r.author)}`} tag={r.author.specialty ?? "Paciente"} onDelete={() => up((x) => ({ ...x, recommendations: x.recommendations.filter((y) => y.id !== r.id) }))} />
              ))}
            </Section>
          </TabsContent>

          <TabsContent value="dietas">
            <Section
              title="Dietas"
              icon={<Salad className="size-5" />}
              action={
                <FormDialog
                  title="Nueva dieta"
                  trigger={<AddBtn />}
                  fields={[
                    { name: "title", label: "Nombre del plan", required: true },
                    { name: "details", label: "Detalle", type: "textarea", required: true },
                  ]}
                  onSubmit={(v) => up((x) => ({ ...x, diets: [...x.diets, { id: uid(), date: today(), title: v.title, details: v.details, author: u }] }))}
                />
              }
            >
              {[...p.diets].sort((a, b) => b.date.localeCompare(a.date)).map((d) => (
                <Row key={d.id} title={d.title} body={d.details} meta={`${fmt(d.date)} · ${authorLabel(d.author)}`} tag={d.author.specialty ?? "Paciente"} onDelete={() => up((x) => ({ ...x, diets: x.diets.filter((y) => y.id !== d.id) }))} />
              ))}
            </Section>
          </TabsContent>

          <TabsContent value="controles">
            <Section
              title="Controles"
              icon={<ClipboardCheck className="size-5" />}
              action={
                <FormDialog
                  title="Nuevo control"
                  trigger={<AddBtn />}
                  fields={[
                    { name: "date", label: "Fecha", type: "date", required: true, defaultValue: today() },
                    { name: "type", label: "Tipo de control", required: true, placeholder: "Control de crecimiento" },
                    { name: "specialist", label: "Especialista", type: "select", options: spOpts, required: true },
                    { name: "findings", label: "Hallazgos / resultado", type: "textarea", required: true },
                    { name: "nextDate", label: "Próximo control (opcional)", type: "date" },
                  ]}
                  onSubmit={(v) => {
                    const sp = parseSpecialistOption(v.specialist, s.specialists);
                    up((x) => ({ ...x, controls: [...x.controls, { id: uid(), date: v.date, type: v.type, specialist: sp.name, specialty: sp.specialty, findings: v.findings, nextDate: v.nextDate || undefined }] }));
                  }}
                />
              }
            >
              {[...p.controls].sort((a, b) => b.date.localeCompare(a.date)).map((c) => (
                <Row key={c.id} title={c.type} body={c.findings} meta={`${fmt(c.date)} · ${c.specialist}${c.nextDate ? " · próximo: " + fmt(c.nextDate) : ""}`} tag={c.specialty} onDelete={() => up((x) => ({ ...x, controls: x.controls.filter((y) => y.id !== c.id) }))} />
              ))}
            </Section>
          </TabsContent>

          <TabsContent value="terapias">
            <Section
              title="Terapias"
              icon={<Activity className="size-5" />}
              action={
                <FormDialog
                  title="Nueva terapia"
                  trigger={<AddBtn />}
                  fields={[
                    { name: "name", label: "Terapia", required: true, placeholder: "Terapia de lenguaje" },
                    { name: "therapist", label: "Terapeuta", type: "select", options: spOpts, required: true },
                    { name: "frequency", label: "Frecuencia", required: true, placeholder: "2 veces por semana" },
                    { name: "sessionsPlanned", label: "Sesiones planificadas", type: "number", required: true },
                    { name: "start", label: "Inicio", type: "date", required: true, defaultValue: today() },
                    { name: "notes", label: "Notas", type: "textarea" },
                  ]}
                  onSubmit={(v) => {
                    const sp = parseSpecialistOption(v.therapist, s.specialists);
                    up((x) => ({ ...x, therapies: [...x.therapies, { id: uid(), name: v.name, therapist: sp.name, specialty: sp.specialty, frequency: v.frequency, sessionsPlanned: Math.max(1, +v.sessionsPlanned || 1), sessionsDone: 0, start: v.start, notes: v.notes, active: true }] }));
                  }}
                />
              }
            >
              {[...p.therapies].sort((a, b) => Number(b.active) - Number(a.active)).map((t) => (
                <Row
                  key={t.id}
                  muted={!t.active}
                  title={`${t.name} · ${t.sessionsDone}/${t.sessionsPlanned} sesiones`}
                  meta={`${t.frequency} · desde ${fmt(t.start)} · ${t.therapist}`}
                  tag={t.specialty}
                  body={t.notes}
                  extra={
                    <>
                      <Button size="sm" variant="outline" disabled={!t.active || t.sessionsDone >= t.sessionsPlanned} onClick={() => up((x) => ({ ...x, therapies: x.therapies.map((y) => (y.id === t.id ? { ...y, sessionsDone: y.sessionsDone + 1 } : y)) }))}>
                        +1 sesión
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => up((x) => ({ ...x, therapies: x.therapies.map((y) => (y.id === t.id ? { ...y, active: !y.active } : y)) }))}>
                        {t.active ? "Finalizar" : "Reactivar"}
                      </Button>
                    </>
                  }
                  onDelete={() => up((x) => ({ ...x, therapies: x.therapies.filter((y) => y.id !== t.id) }))}
                />
              ))}
            </Section>
          </TabsContent>

          <TabsContent value="talla"><Growth p={p} up={up} /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

const authorLabel = (a: Author) => (a.role === "especialista" ? `${a.name}` : `${a.name} (paciente)`);

function AddBtn(props: React.ComponentProps<typeof Button>) {
  return (
    <Button size="sm" {...props}>
      <Plus className="size-4" /> Agregar
    </Button>
  );
}

function Section({ title, icon, action, children }: { title: string; icon: ReactNode; action?: ReactNode; children: ReactNode }) {
  const empty = Array.isArray(children) && children.length === 0;
  return (
    <div className="rounded-3xl border bg-card p-5 shadow-soft">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <span className="text-primary">{icon}</span> {title}
        </h2>
        {action}
      </div>
      {empty ? <p className="py-8 text-center text-sm text-muted-foreground">Sin registros todavía.</p> : <div className="divide-y">{children}</div>}
    </div>
  );
}

function Row({ title, meta, tag, body, extra, muted, onDelete }: { title: string; meta: string; tag?: string; body?: string; extra?: ReactNode; muted?: boolean; onDelete?: () => void }) {
  return (
    <div className={`flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between ${muted ? "opacity-55" : ""}`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium">{title}</p>
          {tag && <Badge className="bg-accent text-accent-foreground hover:bg-accent">{tag}</Badge>}
        </div>
        <p className="text-sm text-muted-foreground">{meta}</p>
        {body && <p className="mt-1 whitespace-pre-line text-sm">{body}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {extra}
        {onDelete && (
          <Button size="icon" variant="ghost" aria-label="Eliminar" onClick={() => confirm("¿Eliminar este registro?") && onDelete()}>
            <Trash2 className="size-4 text-muted-foreground" />
          </Button>
        )}
      </div>
    </div>
  );
}

function Summary({ p }: { p: Patient }) {
  const specialties = useMemo(() => {
    const set = new Set<string>();
    p.appointments.forEach((a) => set.add(a.specialty));
    p.medications.forEach((m) => set.add(m.specialty));
    p.recommendations.forEach((r) => r.author.specialty && set.add(r.author.specialty));
    p.diets.forEach((d) => d.author.specialty && set.add(d.author.specialty));
    return [...set].filter(Boolean).sort();
  }, [p]);
  const [filter, setFilter] = useState<string | null>(null);
  const last = [...p.measurements].sort((a, b) => a.date.localeCompare(b.date)).at(-1);

  const items = [
    ...p.appointments.map((a) => ({ date: a.date, sp: a.specialty, kind: "Cita", text: `${a.reason} — ${a.specialist}` })),
    ...p.medications.map((m) => ({ date: m.start, sp: m.specialty, kind: "Medicamento", text: `${m.name} ${m.dose}, ${m.frequency}${m.active ? "" : " (suspendido)"}` })),
    ...p.recommendations.map((r) => ({ date: r.date, sp: r.author.specialty ?? "Paciente", kind: "Recomendación", text: r.text })),
    ...p.diets.map((d) => ({ date: d.date, sp: d.author.specialty ?? "Paciente", kind: "Dieta", text: d.title })),
    ...p.controls.map((c) => ({ date: c.date, sp: c.specialty, kind: "Control", text: `${c.type}: ${c.findings}` })),
    ...p.therapies.map((t) => ({ date: t.start, sp: t.specialty, kind: "Terapia", text: `${t.name} (${t.sessionsDone}/${t.sessionsPlanned} sesiones)` })),
  ]
    .filter((i) => !filter || i.sp === filter)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4">
        <Stat label="Medicamentos activos" value={p.medications.filter((m) => m.active).length} />
        <Stat label="Citas pendientes" value={p.appointments.filter((a) => !a.done).length} />
        {last && <Stat label="Último IMC" value={bmi(last.weight, last.height).toFixed(1)} sub={`${last.weight} kg · ${last.height} cm`} />}
      </div>
      <div className="rounded-3xl border bg-card p-5 shadow-soft lg:col-span-2">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
          <Stethoscope className="size-5 text-primary" /> Vista interdisciplinaria
        </h2>
        <div className="mb-4 flex flex-wrap gap-2">
          <Button size="sm" variant={!filter ? "default" : "outline"} onClick={() => setFilter(null)}>Todas</Button>
          {specialties.map((s) => (
            <Button key={s} size="sm" variant={filter === s ? "default" : "outline"} onClick={() => setFilter(s)}>{s}</Button>
          ))}
        </div>
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Sin registros.</p>
        ) : (
          <ol className="relative space-y-4 border-l pl-5">
            {items.map((i, k) => (
              <li key={k} className="relative">
                <span className="absolute -left-[26px] top-1.5 size-2.5 rounded-full bg-primary" />
                <p className="text-xs text-muted-foreground">{fmt(i.date.slice(0, 10))} · {i.kind} · <span className="text-accent-foreground">{i.sp}</span></p>
                <p className="text-sm">{i.text}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="rounded-3xl border bg-card p-5 shadow-soft">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-display text-3xl font-semibold text-primary">{value}</p>
      {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
    </div>
  );
}

function Growth({ p, up }: { p: Patient; up: (fn: (p: Patient) => Patient) => void }) {
  const data = [...p.measurements].sort((a, b) => a.date.localeCompare(b.date)).map((m) => ({ ...m, label: fmt(m.date), imc: +bmi(m.weight, m.height).toFixed(1) }));
  return (
    <Section
      title="Talla y peso"
      icon={<Ruler className="size-5" />}
      action={
        <FormDialog
          title="Nueva medición"
          trigger={<AddBtn />}
          fields={[
            { name: "date", label: "Fecha", type: "date", required: true, defaultValue: today() },
            { name: "weight", label: "Peso (kg)", type: "number", required: true },
            { name: "height", label: "Talla (cm)", type: "number", required: true },
          ]}
          onSubmit={(v) => up((x) => ({ ...x, measurements: [...x.measurements, { id: uid(), date: v.date, weight: +v.weight, height: +v.height }] }))}
        />
      }
    >
      {data.length > 0 && (
        <div className="grid gap-4 pb-4 md:grid-cols-2">
          {([["weight", "Peso (kg)", "var(--chart-1)"], ["height", "Talla (cm)", "var(--chart-2)"]] as const).map(([k, t, c]) => (
            <div key={k} className="h-56 rounded-2xl bg-muted/50 p-3">
              <p className="mb-1 text-sm font-medium">{t}</p>
              <ResponsiveContainer width="100%" height="90%">
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" fontSize={11} />
                  <YAxis fontSize={11} domain={["auto", "auto"]} width={36} />
                  <Tooltip />
                  <Line type="monotone" dataKey={k} stroke={c} strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ))}
        </div>
      )}
      {[...data].reverse().map((m) => (
        <Row key={m.id} title={`${m.weight} kg · ${m.height} cm`} meta={m.label} tag={`IMC ${m.imc}`} onDelete={() => up((x) => ({ ...x, measurements: x.measurements.filter((y) => y.id !== m.id) }))} />
      ))}
    </Section>
  );
}
