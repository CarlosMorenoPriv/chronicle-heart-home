import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarRange, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { allEvents, dayKey, type CalEvent } from "@/lib/events";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/calendario")({
  head: () => ({
    meta: [
      { title: "Calendario — Salud Compartida" },
      { name: "description", content: "Calendario mensual y semanal de citas y controles programados." },
      { property: "og:title", content: "Calendario — Salud Compartida" },
      { property: "og:description", content: "Consulta citas y controles por mes o por semana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CalendarPage,
});

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const startOfWeek = (d: Date) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};
const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

function CalendarPage() {
  const s = useStore();
  const [mode, setMode] = useState<"mes" | "semana">("mes");
  const [cursor, setCursor] = useState<Date | null>(null);
  useEffect(() => setCursor(new Date()), []);
  if (!s || !cursor) return <AppHeader />;

  const events = allEvents(s);
  const byDay = new Map<string, CalEvent[]>();
  events.forEach((e) => {
    const k = e.date.slice(0, 10);
    byDay.set(k, [...(byDay.get(k) ?? []), e].sort((a, b) => a.date.localeCompare(b.date)));
  });
  const today = dayKey(new Date());

  const days =
    mode === "mes"
      ? Array.from({ length: 42 }, (_, i) => addDays(startOfWeek(new Date(cursor.getFullYear(), cursor.getMonth(), 1)), i))
      : Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(cursor), i));

  const move = (dir: number) =>
    setCursor(mode === "mes" ? new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1) : addDays(cursor, 7 * dir));

  const title =
    mode === "mes"
      ? cursor.toLocaleDateString("es", { month: "long", year: "numeric" })
      : `${days[0]!.toLocaleDateString("es", { day: "numeric", month: "short" })} – ${days[6]!.toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" })}`;

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <CalendarRange className="size-6 text-primary" /> Calendario
          </h1>
          <div className="flex gap-2">
            <Button size="sm" variant={mode === "mes" ? "default" : "outline"} onClick={() => setMode("mes")}>Mes</Button>
            <Button size="sm" variant={mode === "semana" ? "default" : "outline"} onClick={() => setMode("semana")}>Semana</Button>
          </div>
        </div>
        <div className="mb-3 flex items-center gap-2">
          <Button size="icon" variant="outline" aria-label="Anterior" onClick={() => move(-1)}><ChevronLeft className="size-4" /></Button>
          <Button size="sm" variant="outline" onClick={() => setCursor(new Date())}>Hoy</Button>
          <Button size="icon" variant="outline" aria-label="Siguiente" onClick={() => move(1)}><ChevronRight className="size-4" /></Button>
          <p className="ml-2 text-lg font-semibold capitalize">{title}</p>
        </div>
        <div className="mb-3 flex gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-full bg-primary" /> Cita</span>
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-full bg-chart-2" /> Control</span>
        </div>

        <div className="overflow-hidden rounded-3xl border bg-card shadow-soft">
          <div className="grid grid-cols-7 border-b bg-muted/50 text-center text-xs font-medium text-muted-foreground">
            {WEEKDAYS.map((d) => <div key={d} className="py-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {days.map((d) => {
              const k = dayKey(d);
              const list = byDay.get(k) ?? [];
              const outside = mode === "mes" && d.getMonth() !== cursor.getMonth();
              return (
                <div key={k} className={`border-b border-r p-1.5 ${mode === "mes" ? "min-h-24" : "min-h-72"} ${outside ? "bg-muted/30 text-muted-foreground" : ""}`}>
                  <p className={`mb-1 inline-grid size-6 place-items-center rounded-full text-xs ${k === today ? "bg-primary font-semibold text-primary-foreground" : ""}`}>{d.getDate()}</p>
                  <div className="space-y-1">
                    {(mode === "mes" ? list.slice(0, 3) : list).map((e) => (
                      <Link
                        key={e.id}
                        to="/pacientes/$id"
                        params={{ id: e.patientId }}
                        title={`${e.kind}: ${e.title} — ${e.patient} · ${e.specialist}`}
                        className={`block truncate rounded-md px-1.5 py-0.5 text-[11px] leading-tight ${e.kind === "Cita" ? "bg-primary/15 text-foreground" : "bg-chart-2/20 text-foreground"} ${e.done ? "line-through opacity-60" : ""}`}
                      >
                        {e.date.length > 10 && <span className="font-medium">{e.date.slice(11, 16)} </span>}
                        {mode === "semana" ? `${e.title} · ${e.patient} · ${e.specialist}` : e.patient.split(" ")[0]}
                      </Link>
                    ))}
                    {mode === "mes" && list.length > 3 && <p className="px-1 text-[11px] text-muted-foreground">+{list.length - 3} más</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
