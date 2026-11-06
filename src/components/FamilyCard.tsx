import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, Pencil, Plus, UserPlus, Users } from "lucide-react";
import { FormDialog } from "@/components/FormDialog";
import { Button } from "@/components/ui/button";
import { relativeTie, TIE_ORDER, tieGroup } from "@/lib/family";
import { age, RELATIONSHIPS, setState, uid, type Patient, type State } from "@/lib/store";

export function FamilyCard({ s, p }: { s: State; p: Patient }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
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
    <section className="mb-6 rounded-3xl border bg-card shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-2 p-5">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <ChevronDown className={`size-5 shrink-0 text-primary transition-transform ${open ? "" : "-rotate-90"}`} />
          <Users className="size-5 shrink-0 text-primary" />
          <span className="truncate text-lg font-semibold">{fam.name}</span>
          <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
            {members.length} {members.length === 1 ? "miembro" : "miembros"}
          </span>
        </button>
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
            setOpen(true);
            navigate({ to: "/pacientes/$id", params: { id } });
          }}
        />
      </div>

      {open && (
        <div className="border-t px-5 pb-5 pt-4">
          <div className="mb-4 flex justify-end">
            <FormDialog
              title="Antecedentes de los padres"
              trigger={<Button size="sm" variant="outline"><Pencil className="size-4" /> Editar antecedentes</Button>}
              fields={[
                { name: "name", label: "Nombre del grupo", required: true, defaultValue: fam.name },
                { name: "fatherConditions", label: "Enfermedades del padre", type: "textarea", defaultValue: fam.fatherConditions },
                { name: "motherConditions", label: "Enfermedades de la madre", type: "textarea", defaultValue: fam.motherConditions },
              ]}
              onSubmit={(v) => setState((st) => ({ ...st, families: st.families.map((f) => (f.id === fam.id ? { ...f, name: v.name, fatherConditions: v.fatherConditions, motherConditions: v.motherConditions } : f)) }))}
            />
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

          <p className="mb-2 text-sm font-medium">Lazos familiares de {p.name.split(" ")[0]} ({members.length - 1})</p>
          {(() => {
            const others = members.filter((m) => m.id !== p.id).map((m) => ({ m, tie: relativeTie(p, m) }));
            const groups = TIE_ORDER.map((g) => ({ g, items: others.filter((o) => tieGroup(o.tie) === g) })).filter((x) => x.items.length);
            if (!groups.length) return <p className="mb-4 text-sm text-muted-foreground">Aún no hay otros miembros. Usa “Agregar miembro”.</p>;
            return (
              <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {groups.map(({ g, items }) => (
                  <div key={g} className="rounded-2xl border p-3">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary">{g}</p>
                    <ul className="space-y-1">
                      {items.map(({ m, tie }) => (
                        <li key={m.id}>
                          <Link to="/pacientes/$id" params={{ id: m.id }} className="flex justify-between gap-2 rounded-lg px-2 py-1 text-sm hover:bg-accent">
                            <span className="font-medium">{m.name}</span>
                            <span className="text-muted-foreground">{tie}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            );
          })()}
          <p className="mb-2 text-sm font-medium">Todos los miembros ({members.length})</p>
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
        </div>
      )}
    </section>
  );
}
