import { useServerFn } from "@tanstack/react-start";
import { Check, FileText, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { summarizeConsultFn } from "@/lib/consult-ai.functions";
import { MedicationDialog } from "@/components/MedicationDialog";
import { uid, updatePatient, useStore, type Author, type Consultation, type FollowUpTask, type Patient } from "@/lib/store";

type Draft = Omit<Consultation, "id" | "date" | "author" | "notes" | "specialty">;
const emptyDraft: Draft = { reason: "", findings: "", diagnosis: "", plan: "", tasks: [] };
const fmt = (d: string) => new Date(d + "T12:00").toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });

export function ConsultNotes({ p, user }: { p: Patient; user: Author }) {
  const s = useStore();
  const up = (fn: (p: Patient) => Patient) => updatePatient(p.id, fn);
  const list = [...p.consultations].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="rounded-3xl border bg-card p-5 shadow-soft">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <FileText className="size-5 text-primary" /> Notas de consulta
        </h2>
        <NewConsult p={p} user={user} />
      </div>
      {list.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Sin consultas registradas. Escribe tus notas y la IA te ayuda a ordenarlas.</p>
      ) : (
        <div className="divide-y">
          {list.map((c) => (
            <div key={c.id} className="space-y-2 py-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{c.reason || "Consulta"}</p>
                  <p className="text-sm text-muted-foreground">{fmt(c.date)} · {c.author.name}</p>
                </div>
                <div className="flex items-center gap-1">
                  <Badge className="bg-accent text-accent-foreground hover:bg-accent">{c.specialty}</Badge>
                  <Button size="icon" variant="ghost" aria-label="Eliminar" onClick={() => confirm("¿Eliminar esta consulta?") && up((x) => ({ ...x, consultations: x.consultations.filter((y) => y.id !== c.id) }))}>
                    <Trash2 className="size-4 text-muted-foreground" />
                  </Button>
                </div>
              </div>
              <dl className="grid gap-2 text-sm sm:grid-cols-3">
                <Item label="Hallazgos" value={c.findings} />
                <Item label="Diagnóstico" value={c.diagnosis} />
                <Item label="Plan" value={c.plan} />
              </dl>
              {s && <MedicationDialog s={{ ...s, user: { ...c.author, specialty: c.specialty } }} patientId={p.id} consultationId={c.id} trigger={<Button size="sm" variant="outline"><Plus className="size-4" /> Recetar medicamento</Button>} />}
              {p.medications.filter((m) => m.consultationId === c.id).map((m) => <p key={m.id} className="text-sm text-muted-foreground">Receta: {m.name} · {m.dose} · {m.frequency}</p>)}
              {c.tasks.length > 0 && (
                <ul className="space-y-1">
                  {c.tasks.map((t) => (
                    <li key={t.id} className="flex items-start gap-2 text-sm">
                      <button
                        aria-label={t.done ? "Marcar pendiente" : "Marcar hecha"}
                        className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded border ${t.done ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}
                        onClick={() => up((x) => ({ ...x, consultations: x.consultations.map((y) => (y.id === c.id ? { ...y, tasks: y.tasks.map((z) => (z.id === t.id ? { ...z, done: !z.done } : z)) } : y)) }))}
                      >
                        {t.done && <Check className="size-3" />}
                      </button>
                      <span className={t.done ? "text-muted-foreground line-through" : ""}>
                        {t.text} <span className="text-muted-foreground">· {t.owner}{t.due ? ` · ${t.due}` : ""}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <details className="text-sm text-muted-foreground">
                <summary className="cursor-pointer">Ver notas originales</summary>
                <p className="mt-1 whitespace-pre-line">{c.notes}</p>
              </details>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/50 p-3">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-line">{value || "—"}</dd>
    </div>
  );
}

function NewConsult({ p, user }: { p: Patient; user: Author }) {
  const summarize = useServerFn(summarizeConsultFn);
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const reset = () => {
    setNotes("");
    setSpecialty(user.specialty ?? "");
    setDraft(null);
    setError("");
  };

  const generate = async () => {
    setLoading(true);
    setError("");
    try {
      const r = await summarize({ data: { notes, patient: p.name, specialty: specialty || "General" } });
      if (!r.ok) setError(r.error);
      else
        setDraft({
          reason: r.summary.motivo,
          findings: r.summary.hallazgos,
          diagnosis: r.summary.diagnostico,
          plan: r.summary.plan,
          tasks: r.summary.tareas.map((t) => ({ id: uid(), text: t.tarea, owner: t.responsable, due: t.plazo, done: false })),
        });
    } catch {
      setError("No se pudo conectar con la IA. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const save = () => {
    const d = draft ?? emptyDraft;
    updatePatient(p.id, (x) => ({
      ...x,
      consultations: [
        ...x.consultations,
        { id: uid(), date: new Date().toISOString().slice(0, 10), author: user, specialty: specialty || "General", notes, ...d, tasks: d.tasks.filter((t) => t.text.trim()) },
      ],
    }));
    toast.success("Consulta guardada");
    setOpen(false);
  };

  const setTask = (id: string, patch: Partial<FollowUpTask>) => setDraft((d) => d && { ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) reset(); }}>
      <DialogTrigger asChild>
        <Button size="sm"><Plus className="size-4" /> Nueva consulta</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Notas de consulta — {p.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="cs-specialty">Especialidad</Label>
            <Input id="cs-specialty" value={specialty} onChange={(e) => setSpecialty(e.target.value)} placeholder="Neumología" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cs-notes">Notas de la consulta</Label>
            <Textarea id="cs-notes" rows={6} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Escribe libremente lo que observaste, indicaste y acordaste…" />
          </div>
          <Button variant="secondary" className="w-full" disabled={loading || notes.trim().length < 10} onClick={generate}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {loading ? "Organizando notas…" : draft ? "Volver a generar con IA" : "Generar resumen y tareas con IA"}
          </Button>
          {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

          {draft && (
            <div className="space-y-3 rounded-2xl border bg-muted/30 p-4">
              <p className="text-sm font-medium text-primary">Revisa y corrige antes de guardar</p>
              {([["reason", "Motivo"], ["findings", "Hallazgos"], ["diagnosis", "Diagnóstico / impresión"], ["plan", "Plan"]] as const).map(([k, l]) => (
                <div key={k} className="space-y-1.5">
                  <Label htmlFor={`cs-${k}`}>{l}</Label>
                  <Textarea id={`cs-${k}`} rows={2} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
                </div>
              ))}
              <div className="space-y-2">
                <Label>Tareas de seguimiento</Label>
                {draft.tasks.map((t) => (
                  <div key={t.id} className="grid gap-2 rounded-xl border bg-card p-2 sm:grid-cols-[1fr_8rem_8rem_auto]">
                    <Input aria-label="Tarea" value={t.text} onChange={(e) => setTask(t.id, { text: e.target.value })} />
                    <Input aria-label="Responsable" value={t.owner} onChange={(e) => setTask(t.id, { owner: e.target.value })} />
                    <Input aria-label="Plazo" value={t.due} onChange={(e) => setTask(t.id, { due: e.target.value })} />
                    <Button size="icon" variant="ghost" aria-label="Quitar tarea" onClick={() => setDraft({ ...draft, tasks: draft.tasks.filter((x) => x.id !== t.id) })}>
                      <Trash2 className="size-4 text-muted-foreground" />
                    </Button>
                  </div>
                ))}
                <Button size="sm" variant="outline" onClick={() => setDraft({ ...draft, tasks: [...draft.tasks, { id: uid(), text: "", owner: "", due: "", done: false }] })}>
                  <Plus className="size-4" /> Agregar tarea
                </Button>
              </div>
            </div>
          )}

          <Button className="w-full" disabled={notes.trim().length < 10 || loading} onClick={save}>
            {draft ? "Guardar consulta" : "Guardar solo las notas"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
