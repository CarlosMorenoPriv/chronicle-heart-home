import { AlertTriangle, CalendarHeart, Droplet, IdCard, Phone, Siren } from "lucide-react";
import { age, type Patient } from "@/lib/store";

const fmtBirth = (d: string) => new Date(d + "T12:00").toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });

export function PatientPanel({ p }: { p: Patient }) {
  const initials = p.name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  return (
    <section className="mb-4 overflow-hidden rounded-3xl border bg-card shadow-soft">
      <div className="flex flex-wrap items-center gap-4 bg-hero p-6 text-primary-foreground">
        <span className="grid size-16 place-items-center rounded-2xl bg-primary-foreground/20 font-display text-2xl font-semibold">{initials}</span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold md:text-3xl">{p.name}</h1>
          <p className="opacity-90">
            {p.sex === "F" ? "Femenino" : "Masculino"} · {age(p.birthDate)} años{p.relationship ? ` · ${p.relationship}` : ""}
          </p>
        </div>
      </div>

      <div className="grid gap-3 p-5 md:grid-cols-3">
        <div className="flex items-center gap-3 rounded-2xl border bg-muted/40 p-4">
          <CalendarHeart className="size-6 shrink-0 text-primary" />
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Fecha de nacimiento</p>
            <p className="font-semibold">{fmtBirth(p.birthDate)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border-2 border-primary bg-primary/10 p-4">
          <Droplet className="size-7 shrink-0 fill-primary text-primary" />
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Tipo de sangre</p>
            <p className="font-display text-2xl font-bold text-primary">{p.bloodType || "Sin registrar"}</p>
          </div>
        </div>
        <div className={`flex items-center gap-3 rounded-2xl border-2 p-4 ${p.allergies ? "border-destructive bg-destructive/10" : "bg-muted/40"}`}>
          <AlertTriangle className={`size-7 shrink-0 ${p.allergies ? "text-destructive" : "text-muted-foreground"}`} />
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Alergias</p>
            <p className={`font-semibold ${p.allergies ? "text-destructive" : "text-muted-foreground"}`}>{p.allergies || "Ninguna registrada"}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-x-6 gap-y-2 border-t px-5 py-4 text-sm sm:grid-cols-2">
        {p.conditions && <p className="sm:col-span-2"><span className="text-muted-foreground">Condiciones: </span>{p.conditions}</p>}
        <p className="flex items-center gap-2"><IdCard className="size-4 text-primary" /><span className="text-muted-foreground">Documento:</span> {p.documentId || "—"}</p>
        <p className="flex items-center gap-2"><Phone className="size-4 text-primary" /><span className="text-muted-foreground">Teléfono:</span> {p.phone || "—"}</p>
        <p className="flex items-center gap-2 sm:col-span-2"><Siren className="size-4 text-primary" /><span className="text-muted-foreground">Emergencia:</span> {[p.emergencyContact, p.emergencyPhone].filter(Boolean).join(" · ") || "—"}</p>
      </div>
    </section>
  );
}
