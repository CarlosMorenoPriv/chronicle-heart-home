import { createFileRoute } from "@tanstack/react-router";
import { AppHeader } from "@/components/AppHeader";
import { MedicationModule } from "@/components/MedicationModule";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/medicamentos")({
  head: () => ({
    meta: [
      { title: "Medicamentos y dosificación — Salud Compartida" },
      {
        name: "description",
        content:
          "Recetas médicas de todos los pacientes, horarios de dosificación y registro de tomas.",
      },
      { property: "og:title", content: "Medicamentos y dosificación — Salud Compartida" },
      {
        property: "og:description",
        content: "Control unificado de recetas médicas y tomas programadas por paciente.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MedicationsPage,
});

function MedicationsPage() {
  const s = useStore();
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="mb-6 font-display text-3xl font-semibold">Medicamentos</h1>
        {s && <MedicationModule s={s} />}
      </main>
    </div>
  );
}
