import { useState, type ReactNode } from "react";
import { Pill, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { prescriptionError } from "@/lib/medications";
import { uid, updatePatient, type Medication, type State } from "@/lib/store";

export function MedicationDialog({
  s,
  patientId,
  medication,
  consultationId,
  trigger,
}: {
  s: State;
  patientId?: string;
  medication?: Medication;
  consultationId?: string;
  trigger?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(patientId ?? "");
  const [name, setName] = useState("");
  const [dose, setDose] = useState("");
  const [doctor, setDoctor] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [mode, setMode] = useState<"interval" | "needed">("interval");
  const [first, setFirst] = useState("");
  const [interval, setInterval] = useState("");
  const [end, setEnd] = useState("");
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState("");
  const reset = () => {
    setSelected(patientId ?? "");
    setName(medication?.name ?? "");
    setDose(medication?.dose ?? "");
    setDoctor(medication?.prescribedBy ?? (s.user.role === "especialista" ? s.user.name : ""));
    setSpecialty(medication?.specialty ?? s.user.specialty ?? "");
    setMode(medication?.schedule?.mode ?? "interval");
    setFirst(medication?.schedule?.firstDose ?? "");
    setInterval(medication?.schedule ? String(medication.schedule.intervalHours) : "");
    setEnd(medication?.end ?? "");
    setInstructions(medication?.instructions ?? "");
    setError("");
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) reset();
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm" disabled={!s.patients.length}>
            <Plus className="size-4" /> Nueva receta
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pill className="size-5 text-primary" />
            {medication ? "Editar receta y horario" : "Nueva receta médica"}
          </DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!s.patients.some((p) => p.id === selected)) {
              setError("Selecciona un paciente.");
              return;
            }
            const m: Medication = {
              ...medication,
              id: medication?.id ?? uid(),
              name: name.trim(),
              dose: dose.trim(),
              prescribedBy: doctor.trim(),
              specialty: specialty.trim(),
              frequency: mode === "needed" ? "Según necesidad" : `Cada ${interval} horas`,
              start: first.slice(0, 10),
              active: medication?.active ?? true,
              ...(end ? { end } : {}),
              instructions: instructions.trim(),
              schedule: {
                mode,
                firstDose: first,
                intervalHours: mode === "needed" ? 0 : Number(interval),
              },
              ...(consultationId ? { consultationId } : {}),
            };
            if (!end) delete m.end;
            const issue = prescriptionError(m);
            if (issue) {
              setError(issue);
              return;
            }
            updatePatient(selected, (p) => ({
              ...p,
              medications: medication
                ? p.medications.map((x) => (x.id === medication.id ? m : x))
                : [...p.medications, m],
            }));
            toast.success(medication ? "Receta actualizada" : "Receta registrada en Medicamentos");
            setOpen(false);
          }}
        >
          {!patientId && (
            <div className="space-y-1.5">
              <Label htmlFor="rx-patient">Paciente</Label>
              <select
                id="rx-patient"
                required
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
                className="h-9 w-full rounded-md border bg-card px-3 text-sm"
              >
                <option value="">Seleccionar…</option>
                {s.patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          {patientId && (
            <p className="text-sm text-muted-foreground">
              {s.patients.find((p) => p.id === patientId)?.name}
            </p>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="rx-name">Medicamento</Label>
            <Input id="rx-name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rx-dose">Dosis por toma, según receta</Label>
            <Input
              id="rx-dose"
              required
              placeholder="Ej. 1 tableta de 500 mg"
              value={dose}
              onChange={(e) => setDose(e.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rx-doctor">Médico que ordena</Label>
              <Input
                id="rx-doctor"
                required
                value={doctor}
                onChange={(e) => setDoctor(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rx-specialty">Especialidad</Label>
              <Input
                id="rx-specialty"
                required
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rx-mode">Frecuencia indicada</Label>
            <select
              id="rx-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value === "needed" ? "needed" : "interval")}
              className="h-9 w-full rounded-md border bg-card px-3 text-sm"
            >
              <option value="interval">Cada cierto número de horas</option>
              <option value="needed">Según necesidad (sin horario automático)</option>
            </select>
          </div>
          {mode === "interval" && (
            <div className="space-y-1.5">
              <Label htmlFor="rx-interval">Intervalo entre tomas (horas)</Label>
              <Input
                id="rx-interval"
                type="number"
                required
                min="1"
                max="168"
                step="any"
                value={interval}
                onChange={(e) => setInterval(e.target.value)}
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="rx-first">
              {mode === "interval" ? "Primera toma: fecha y hora" : "Inicio del tratamiento"}
            </Label>
            <Input
              id="rx-first"
              type="datetime-local"
              required
              value={first}
              onChange={(e) => setFirst(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rx-end">Último día de tratamiento (opcional)</Label>
            <Input
              id="rx-end"
              type="date"
              min={first.slice(0, 10)}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rx-instructions">Indicaciones de la receta</Label>
            <Textarea
              id="rx-instructions"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Registra únicamente la dosis y frecuencia ordenadas por el médico. No cambies el
            tratamiento sin consultarlo.
          </p>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full">
            Guardar receta
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
