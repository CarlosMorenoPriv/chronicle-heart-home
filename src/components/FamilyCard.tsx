import { Link, useNavigate } from "@tanstack/react-router";
import { Pencil, Plus, UserPlus, Users } from "lucide-react";
import { FormDialog } from "@/components/FormDialog";
import { Button } from "@/components/ui/button";
import { age, setState, uid, type Patient, type State } from "@/lib/store";

const RELATIONSHIPS = ["Padre", "Madre", "Hijo", "Hija", "Hermano", "Hermana", "Abuelo", "Abuela", "Nieto", "Nieta", "Tío", "Tía", "Primo", "Prima", "Esposo/a o pareja", "Otro"];

export function FamilyCard({ s, p }: { s: State; p: Patient }) {
  const navigate = useNavigate();
  const fam = s.families.find((f) => f.id === p.familyId);

  if (!fam) {
    return (
      <section className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-dashed bg-card p-5">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Users className="size-5 text-primary" /> Este paciente no pertenece a ningún grupo familiar.
        </p>
        <div className="flex flex-wrap gap-2">
          <FormDialog
            title="Crear grupo familiar"
            trigger={<Button size="sm"><Plus className="size-4" /> Crear grupo familiar</Button>}
            fields={[
              { name: "name", label: "Nombre del grupo", required: true, defaultValue: `Familia ${p.name.split(" ").slice(-1)[0]}` },
              { name: "relationship", label: `Parentesco de ${p.name.split(" ")[0]}`, type: "select", options: RELATIONSHIPS, required: true },
              { name: "fatherConditions", label: "Enfermedades del padre", type: "textarea" },
              { name: "motherConditions", label: "Enfermedades de la madre", type: "textarea" },
            ]}
            onSubmit={(v) => {
              const id = uid();
              setState((st) => ({
                ...st,
                families: [...st.families, { id, name: v.name, fatherConditions: v.fatherConditions, motherConditions: v.motherConditions }],
                patients: st.patients.map((x) => (x.id === p.id ? { ...x, familyId: id, relationship: v.relationship } : x)),
              }));
            }}
          />
          {s.families.length > 0 && (
            <FormDialog
              title="Unir a un grupo existente"
              trigger={<Button size="sm" variant="outline">Unir a grupo existente</Button>}
              fields={[
                { name: "family", label: "Grupo familiar", type: "select", options: s.families.map((f) => `${f.name} · ${f.id}`), required: true },
                { name: "relationship", label: "Parentesco", type: "select", options: RELATIONSHIPS, required: true },
              ]}
              onSubmit={(v) => {
                const fid = v.family.split(" · ").at(-1)!;
                setState((st) => ({ ...st, patients: st.patients.map((x) => (x.id === p.id ? { ...x, familyId: fid, relationship: v.relationship } : x)) }));
              }}
            />
          )}
        </div>
      </section>
    );
  }

  const members = s.patients.filter((x) => x.familyId === fam.id);

  return (
    <section className="mb-6 rounded-3xl border bg-card p-5 shadow-soft">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Users className="size-5 text-primary" /> {fam.name}
        </h2>
        <div className="flex gap-2">
          <FormDialog
            title="Antecedentes de los padres"
            trigger={<Button size="sm" variant="outline"><Pencil className="size-4" /> Editar</Button>}
            fields={[
              { name: "name", label: "Nombre del grupo", required: true, defaultValue: fam.name },
              { name: "fatherConditions", label: "Enfermedades del padre", type: "textarea", defaultValue: fam.fatherConditions },
              { name: "motherConditions", label: "Enfermedades de la madre", type: "textarea", defaultValue: fam.motherConditions },
            ]}
            onSubmit={(v) => setState((st) => ({ ...st, families: st.families.map((f) => (f.id === fam.id ? { ...f, name: v.name, fatherConditions: v.fatherConditions, motherConditions: v.motherConditions } : f)) }))}
          />
          <FormDialog
            title={`Nuevo miembro — ${fam.name}`}
            trigger={<Button size="sm"><UserPlus className="size-4" /> Agregar miembro</Button>}
            fields={[
              { name: "name", label: "Nombre completo", required: true },
              { name: "relationship", label: "Parentesco", type: "select", options: RELATIONSHIPS, required: true },
              { name: "birthDate", label: "Fecha de nacimiento", type: "date", required: true },
              { name: "sex", label: "Sexo", type: "select", options: ["F", "M"], required: true },
              { name: "bloodType", label: "Tipo de sangre", type: "select", options: ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"] },
              { name: "allergies", label: "Alergias" },
              { name: "conditions", label: "Enfermedades / condiciones", type: "textarea" },
            ]}
            onSubmit={(v) => {
              const id = uid();
              setState((st) => ({
                ...st,
                patients: [
                  ...st.patients,
                  {
                    id, name: v.name, birthDate: v.birthDate, sex: v.sex as "F" | "M", bloodType: v.bloodType, allergies: v.allergies, conditions: v.conditions,
                    familyId: fam.id, relationship: v.relationship,
                    phone: p.phone, emergencyContact: p.emergencyContact, emergencyPhone: p.emergencyPhone,
                    appointments: [], medications: [], recommendations: [], diets: [], measurements: [], controls: [], therapies: [], consultations: [],
                  },
                ],
              }));
              navigate({ to: "/pacientes/$id", params: { id } });
            }}
          />
        </div>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-muted/50 p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Enfermedades del padre</p>
          <p className="mt-1 whitespace-pre-line text-sm">{fam.fatherConditions || "Sin registrar"}</p>
        </div>
        <div className="rounded-2xl bg-muted/50 p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Enfermedades de la madre</p>
          <p className="mt-1 whitespace-pre-line text-sm">{fam.motherConditions || "Sin registrar"}</p>
        </div>
      </div>

      <p className="mb-2 text-sm font-medium">Miembros ({members.length})</p>
      <div className="flex flex-wrap gap-2">
        {members.map((m) => (
          <Link
            key={m.id}
            to="/pacientes/$id"
            params={{ id: m.id }}
            className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm transition hover:border-primary ${m.id === p.id ? "border-primary bg-accent" : ""}`}
          >
            <span className="grid size-8 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
              {m.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
            </span>
            <span>
              <span className="block font-medium">{m.name}</span>
              <span className="text-xs text-muted-foreground">{m.relationship || "Miembro"} · {age(m.birthDate)} años{m.bloodType ? ` · ${m.bloodType}` : ""}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
