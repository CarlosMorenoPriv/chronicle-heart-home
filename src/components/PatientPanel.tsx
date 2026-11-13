import { AlertTriangle, CalendarHeart, Camera, Droplet, HeartPulse, IdCard, Pencil, Phone, Ruler, Scale, Siren, Trash2 } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { FormDialog } from "@/components/FormDialog";
import { Button } from "@/components/ui/button";
import { age, lastMeasurement, RELATIONSHIPS, uid, updatePatient, type Family, type Patient } from "@/lib/store";

export const DOCUMENT_TYPES = ["Registro civil", "Tarjeta de identidad", "Cédula de ciudadanía", "Cédula de extranjería", "Pasaporte", "Otro"];


const fmtBirth = (d: string) => new Date(d + "T12:00").toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });
const fmtShort = (d: string) => new Date(d.length === 10 ? d + "T12:00" : d).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
const today = () => new Date().toISOString().slice(0, 10);

/** Reduce la imagen a máx. 256px y la devuelve como data URL JPEG para guardarla en el dispositivo. */
function fileToPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 256 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la imagen"));
    };
    img.src = url;
  });
}

function Box({ icon, label, value, tone }: { icon: ReactNode; label: string; value: string; tone: "plain" | "primary" | "danger" | "warn" }) {
  const cls = {
    plain: "border bg-muted/40",
    primary: "border-2 border-primary bg-primary/10",
    danger: "border-2 border-destructive bg-destructive/10",
    warn: "border-2 border-chart-4 bg-chart-4/10",
  }[tone];
  return (
    <div className={`flex items-start gap-3 rounded-2xl p-4 ${cls}`}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="whitespace-pre-line break-words font-semibold">{value}</p>
      </div>
    </div>
  );
}

export function PatientPanel({ p, families = [] }: { p: Patient; families?: Family[] }) {
  const initials = p.name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  const fam = families.find((f) => f.id === p.familyId);
  const familyOptions = ["Ninguno", ...families.map((f) => `${f.name} · ${f.id}`)];
  const last = lastMeasurement(p);
  const fileRef = useRef<HTMLInputElement>(null);
  const pickPhoto = () => fileRef.current?.click();
  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const photo = await fileToPhoto(file);
    updatePatient(p.id, (x) => ({ ...x, photo }));
  };
  return (
    <section className="mb-4 overflow-hidden rounded-3xl border bg-card shadow-soft">
      <div className="flex flex-wrap items-center gap-4 bg-hero p-6 text-primary-foreground">
        <div className="relative shrink-0">
          {p.photo ? (
            <img src={p.photo} alt={`Foto de ${p.name}`} className="size-20 rounded-2xl object-cover" />
          ) : (
            <span className="grid size-20 place-items-center rounded-2xl bg-primary-foreground/20 font-display text-2xl font-semibold">{initials}</span>
          )}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" aria-label="Elegir fotografía" onChange={onPhoto} />
          <div className="absolute -bottom-2 -right-2 flex gap-1">
            <Button type="button" size="icon" variant="secondary" className="size-7 rounded-full" aria-label={p.photo ? "Cambiar fotografía" : "Agregar fotografía"} onClick={pickPhoto}>
              <Camera className="size-3.5" />
            </Button>
            {p.photo && (
              <Button type="button" size="icon" variant="secondary" className="size-7 rounded-full" aria-label="Quitar fotografía" onClick={() => updatePatient(p.id, (x) => ({ ...x, photo: undefined }))}>
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold md:text-3xl">{p.name}</h1>
          <p className="opacity-90">
            {p.sex === "F" ? "Femenino" : "Masculino"} · {age(p.birthDate)} años{p.relationship ? ` · ${p.relationship}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FormDialog
            title="Registrar peso y talla"
            trigger={<Button variant="secondary" size="sm"><Scale className="size-4" /> Peso y talla</Button>}
            fields={[
              { name: "date", label: "Fecha", type: "date", required: true, defaultValue: today() },
              { name: "weight", label: "Peso (kg)", type: "number", required: true, placeholder: "32.4" },
              { name: "height", label: "Talla (cm)", type: "number", required: true, placeholder: "137.5" },
            ]}
            onSubmit={(v) =>
              updatePatient(p.id, (x) => ({
                ...x,
                measurements: [...x.measurements, { id: uid(), date: v.date, weight: +v.weight, height: +v.height }],
              }))
            }
          />
          <FormDialog
            title="Editar datos del paciente"
            trigger={<Button variant="secondary" size="sm"><Pencil className="size-4" /> Editar datos</Button>}
          fields={[
            { name: "name", label: "Nombre completo", required: true, defaultValue: p.name },
            { name: "documentType", label: "Tipo de documento", type: "select", options: DOCUMENT_TYPES, defaultValue: p.documentType ?? "" },
            { name: "documentId", label: "Número de documento", defaultValue: p.documentId ?? "" },
            { name: "birthDate", label: "Fecha de nacimiento", type: "date", required: true, defaultValue: p.birthDate },
            { name: "sex", label: "Sexo", type: "select", options: ["F", "M"], required: true, defaultValue: p.sex },
            { name: "bloodType", label: "Tipo de sangre", type: "select", options: ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"], defaultValue: p.bloodType ?? "" },
            { name: "allergies", label: "Alergias", type: "textarea", defaultValue: p.allergies ?? "" },
            { name: "conditions", label: "Enfermedades / diagnósticos", type: "textarea", defaultValue: p.conditions ?? "" },
            { name: "phone", label: "Teléfono", defaultValue: p.phone ?? "" },
            { name: "emergencyContact", label: "Contacto de emergencia (nombre)", defaultValue: p.emergencyContact ?? "" },
            { name: "emergencyPhone", label: "Teléfono de emergencia", defaultValue: p.emergencyPhone ?? "" },
            { name: "family", label: "Grupo familiar", type: "select", options: familyOptions, defaultValue: fam ? `${fam.name} · ${fam.id}` : "Ninguno" },
            { name: "relationship", label: "Parentesco", type: "select", options: RELATIONSHIPS, defaultValue: p.relationship ?? "" },
          ]}
          onSubmit={(v) => {
            const newFamilyId = v.family && v.family !== "Ninguno" ? v.family.split(" · ").at(-1) : undefined;
            return updatePatient(p.id, (x) => ({
              ...x,
              name: v.name.trim(),
              documentType: v.documentType,
              documentId: v.documentId,
              birthDate: v.birthDate,
              sex: v.sex as "F" | "M",
              bloodType: v.bloodType,
              allergies: v.allergies,
              conditions: v.conditions,
              phone: v.phone,
              emergencyContact: v.emergencyContact,
              emergencyPhone: v.emergencyPhone,
              familyId: newFamilyId,
              relationship: v.relationship || undefined,
            }));
          }}
          />
        </div>
      </div>

      <div className="grid gap-x-6 gap-y-2 border-b px-5 py-4 text-sm sm:grid-cols-2">
        <p className="flex items-center gap-2"><IdCard className="size-4 text-primary" /><span className="text-muted-foreground">{p.documentType || "Documento"}:</span> {p.documentId || "—"}</p>
        <p className="flex items-center gap-2"><CalendarHeart className="size-4 text-primary" /><span className="text-muted-foreground">Fecha de nacimiento:</span> {fmtBirth(p.birthDate)}</p>
        <p className="flex items-center gap-2"><Droplet className="size-4 fill-primary text-primary" /><span className="text-muted-foreground">Tipo de sangre:</span> <span className="rounded-md bg-primary/10 px-2 font-semibold text-primary">{p.bloodType || "Sin registrar"}</span></p>
        <p className="flex items-center gap-2"><Phone className="size-4 text-primary" /><span className="text-muted-foreground">Teléfono:</span> {p.phone || "—"}</p>
        <p className="flex items-center gap-2"><Scale className="size-4 text-primary" /><span className="text-muted-foreground">Peso:</span> <span className="font-semibold">{last ? `${last.weight} kg` : "Sin registrar"}</span>{last && <span className="text-xs text-muted-foreground">({fmtShort(last.date)})</span>}</p>
        <p className="flex items-center gap-2"><Ruler className="size-4 text-primary" /><span className="text-muted-foreground">Talla:</span> <span className="font-semibold">{last ? `${last.height} cm` : "Sin registrar"}</span>{last && <span className="text-xs text-muted-foreground">({fmtShort(last.date)})</span>}</p>
        <p className="flex items-center gap-2 sm:col-span-2"><Siren className="size-4 text-primary" /><span className="text-muted-foreground">Emergencia:</span> {[p.emergencyContact, p.emergencyPhone].filter(Boolean).join(" · ") || "—"}</p>
      </div>

      <div className="grid gap-3 p-5 sm:grid-cols-2">
        <Box icon={<AlertTriangle className={`size-6 ${p.allergies ? "text-destructive" : "text-muted-foreground"}`} />} label="Alergias" value={p.allergies || "Ninguna registrada"} tone={p.allergies ? "danger" : "plain"} />
        <Box icon={<HeartPulse className="size-6 text-chart-4" />} label="Enfermedades" value={p.conditions || "Ninguna registrada"} tone={p.conditions ? "warn" : "plain"} />
      </div>
    </section>
  );
}
