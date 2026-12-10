import { Link } from "@tanstack/react-router";
import { Check, Clock, Pencil, Pill, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { MedicationDialog } from "@/components/MedicationDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { allMedications, dosesForDay, localDateKey } from "@/lib/medications";
import { matchesQuery } from "@/lib/search";
import { updatePatient, type Medication, type State } from "@/lib/store";

const time = (t: string) =>
  new Date(t).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
const date = (t: string) =>
  new Date(`${t}T12:00`).toLocaleDateString("es", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export function MedicationModule({ s, patientId }: { s: State; patientId?: string }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [status, setStatus] = useState("all");
  const [day, setDay] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setDay(localDateKey(new Date()));
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const rows = allMedications(s).filter(
    ({ patient, medication: m }) =>
      (!patientId || patient.id === patientId) &&
      (!selected || patient.id === selected) &&
      matchesQuery(`${patient.name} ${m.name} ${m.prescribedBy} ${m.specialty}`, query) &&
      (status === "all" ||
        (status === "active"
          ? m.active && (!m.end || m.end >= localDateKey(now ?? new Date()))
          : !m.active || Boolean(m.end && m.end < localDateKey(now ?? new Date())))),
  );
  const doses = rows
    .flatMap((r) => dosesForDay(r.medication, day).map((at) => ({ ...r, at })))
    .sort((a, b) => a.at.localeCompare(b.at));
  const update = (pId: string, mId: string, fn: (m: Medication) => Medication) =>
    updatePatient(pId, (p) => ({
      ...p,
      medications: p.medications.map((m) => (m.id === mId ? fn(m) : m)),
    }));
  const mark = (pId: string, m: Medication, at: string) =>
    update(pId, m.id, (x) => {
      const taken = { ...x.taken };
      if (taken[at]) delete taken[at];
      else taken[at] = new Date().toISOString();
      return { ...x, taken };
    });
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Pill className="size-5 text-primary" />
            Recetas y dosificación
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {rows.length} recetas · {doses.length} tomas programadas para {day ? date(day) : "…"}
          </p>
        </div>
        <MedicationDialog s={s} {...(patientId ? { patientId } : {})} />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="relative min-w-0 flex-1 basis-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            aria-label="Buscar medicamento o médico"
            placeholder="Buscar medicamento, paciente o médico…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {!patientId && (
          <select
            aria-label="Filtrar por paciente"
            className="h-9 w-full rounded-md border bg-card px-3 text-sm sm:w-56"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            <option value="">Todos los pacientes</option>
            {s.patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label="Estado de las recetas"
          className="h-9 rounded-md border bg-card px-3 text-sm"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">Todas las recetas</option>
          <option value="active">Activas</option>
          <option value="inactive">Suspendidas o finalizadas</option>
        </select>
      </div>
      <Tabs defaultValue="tomas">
        <TabsList>
          <TabsTrigger value="tomas">
            <Clock className="mr-1 size-4" />
            Tomas del día
          </TabsTrigger>
          <TabsTrigger value="recetas">
            <Pill className="mr-1 size-4" />
            Recetas
          </TabsTrigger>
        </TabsList>
        <TabsContent value="tomas" className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="med-day">Fecha</Label>
            <Input
              id="med-day"
              className="w-44"
              type="date"
              value={day}
              onChange={(e) => setDay(e.target.value)}
            />
            <Button variant="outline" size="sm" onClick={() => setDay(localDateKey(new Date()))}>
              Hoy
            </Button>
          </div>
          {rows.some((r) => r.medication.active && !r.medication.schedule) && (
            <p className="border-l-2 border-primary bg-accent/40 px-4 py-3 text-sm">
              Hay recetas sin horario confirmado. En <strong>Recetas</strong>, selecciona{" "}
              <strong>Programar</strong> e indica la frecuencia ordenada.
            </p>
          )}
          {doses.length === 0 && (
            <p className="border-y py-10 text-center text-muted-foreground">
              Sin tomas programadas para esta fecha.
            </p>
          )}
          <div className="divide-y border-y">
            {doses.map(({ patient, medication: m, at }) => {
              const done = m.taken?.[at];
              const future = !now || new Date(at) > now;
              return (
                <div
                  key={`${patient.id}-${m.id}-${at}`}
                  className="flex flex-wrap items-center gap-4 py-4"
                >
                  <time className="w-16 shrink-0 font-display text-lg font-semibold text-primary">
                    {time(at)}
                  </time>
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="break-words font-semibold">
                      {m.name} <span className="font-normal text-muted-foreground">· {m.dose}</span>
                    </p>
                    <p className="break-words text-sm text-muted-foreground">
                      {patient.name} · {m.prescribedBy}
                    </p>
                    {m.instructions && (
                      <p className="mt-1 whitespace-pre-line break-words text-sm">
                        {m.instructions}
                      </p>
                    )}
                    {done && (
                      <p className="text-xs text-muted-foreground">
                        Registrada el {new Date(done).toLocaleString("es")}
                      </p>
                    )}
                  </div>
                  <Badge variant="secondary">
                    {done ? "Tomada" : future ? "Programada" : "Pendiente"}
                  </Badge>
                  <Button
                    size="sm"
                    variant={done ? "outline" : "default"}
                    disabled={!done && future}
                    onClick={() => mark(patient.id, m, at)}
                  >
                    <Check className="size-4" />
                    {done ? "Desmarcar" : "Marcar tomada"}
                  </Button>
                </div>
              );
            })}
          </div>
          {rows
            .filter(
              ({ medication: m }) =>
                m.active &&
                m.schedule?.mode === "needed" &&
                m.start <= day &&
                (!m.end || m.end >= day),
            )
            .map(({ patient, medication: m }) => (
              <div key={m.id} className="border-t py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {m.name} · {m.dose}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {patient.name} · Según necesidad
                    </p>
                    {m.instructions && (
                      <p className="mt-1 whitespace-pre-line text-sm">{m.instructions}</p>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={
                      !now ||
                      day !== localDateKey(now) ||
                      new Date(m.schedule?.firstDose ?? "") > now
                    }
                    onClick={() => mark(patient.id, m, new Date().toISOString())}
                  >
                    <Check className="size-4" />
                    Registrar toma ahora
                  </Button>
                </div>
                {Object.entries(m.taken ?? {})
                  .filter(([at]) => localDateKey(new Date(at)) === day)
                  .map(([at]) => (
                    <div key={at} className="mt-2 flex items-center gap-2 text-sm">
                      <span>Toma registrada a las {time(at)}</span>
                      <Button variant="ghost" size="sm" onClick={() => mark(patient.id, m, at)}>
                        Desmarcar
                      </Button>
                    </div>
                  ))}
              </div>
            ))}
        </TabsContent>
        <TabsContent value="recetas">
          {rows.length === 0 && (
            <p className="border-y py-10 text-center text-muted-foreground">
              No hay recetas que coincidan.
            </p>
          )}
          <div className="divide-y border-y">
            {rows.map(({ patient, medication: m }) => {
              const expired = Boolean(now && m.end && m.end < localDateKey(now));
              return (
                <article
                  key={`${patient.id}-${m.id}`}
                  className="flex flex-col justify-between gap-3 py-5 sm:flex-row"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words font-semibold">
                        {m.name} · {m.dose}
                      </h3>
                      <Badge variant="secondary">
                        {!m.active ? "Suspendida" : expired ? "Finalizada" : "Activa"}
                      </Badge>
                      <Badge variant="outline">{m.specialty}</Badge>
                    </div>
                    <Link
                      to="/pacientes/$id"
                      params={{ id: patient.id }}
                      className="text-sm text-primary hover:underline"
                    >
                      {patient.name}
                    </Link>
                    <p className="break-words text-sm">
                      {m.frequency} · {m.prescribedBy}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Desde {date(m.start)}
                      {m.end ? ` hasta ${date(m.end)}` : " · Sin fecha de fin"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {!m.schedule
                        ? "Horario sin confirmar"
                        : m.schedule.mode === "needed"
                          ? "Sin horario automático"
                          : `Primera toma: ${new Date(m.schedule.firstDose).toLocaleString("es")}`}
                      {m.consultationId ? " · Receta de consulta" : ""}
                    </p>
                    {m.instructions && (
                      <p className="whitespace-pre-line break-words text-sm">{m.instructions}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-start gap-1">
                    <MedicationDialog
                      s={s}
                      patientId={patient.id}
                      medication={m}
                      trigger={
                        <Button size="sm" variant="outline">
                          <Pencil className="size-4" />
                          {m.schedule ? "Editar" : "Programar"}
                        </Button>
                      }
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => update(patient.id, m.id, (x) => ({ ...x, active: !x.active }))}
                    >
                      {m.active ? "Suspender" : "Reactivar"}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Eliminar receta"
                      aria-label="Eliminar receta"
                      onClick={() => {
                        if (confirm("¿Eliminar esta receta y su registro de tomas?"))
                          updatePatient(patient.id, (p) => ({
                            ...p,
                            medications: p.medications.filter((x) => x.id !== m.id),
                          }));
                      }}
                    >
                      <Trash2 className="size-4 text-muted-foreground" />
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </section>
  );
}
