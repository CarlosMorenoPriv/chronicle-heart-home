import { Link } from "@tanstack/react-router";
import { BellRing } from "lucide-react";
import { useEffect, useState } from "react";
import { allEvents, relativeDay, upcomingReminders } from "@/lib/events";
import type { State } from "@/lib/store";

/** Upcoming appointments and controls (next 7 days) for the current user, optionally for one patient. */
export function Reminders({ s, patientId }: { s: State; patientId?: string }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  if (!now) return null;
  const items = upcomingReminders(allEvents(s), s.user, now).filter((e) => !patientId || e.patientId === patientId);
  const who = s.user.role === "especialista" ? `tus pacientes, ${s.user.name}` : patientId ? "este paciente" : "tus pacientes";

  return (
    <section className="mb-6 rounded-3xl border border-primary/30 bg-accent/40 p-5 shadow-soft">
      <h2 className="mb-2 flex items-center gap-2 font-semibold">
        <BellRing className="size-5 text-primary" /> Recordatorios · próximos 7 días
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay citas ni controles próximos para {who}.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-xl bg-card px-3 py-2 text-sm">
              <span className="rounded-md bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">{relativeDay(e.date, now)}</span>
              <span className="font-medium">{e.kind}: {e.title}</span>
              <span className="text-muted-foreground">
                {e.date.length > 10 ? e.date.slice(11, 16) + " · " : ""}
                {!patientId && (
                  <>
                    <Link to="/pacientes/$id" params={{ id: e.patientId }} className="text-foreground hover:text-primary">{e.patient}</Link>
                    {" · "}
                  </>
                )}
                {e.specialist}{e.specialty ? ` (${e.specialty})` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
