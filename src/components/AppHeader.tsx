import { Link } from "@tanstack/react-router";
import { AlertCircle, Check, HeartPulse, Loader2, LogOut, Stethoscope, Upload, User } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hasUnsavedChanges, setState, useStore, useSyncStatus, type Role } from "@/lib/store";
import { supabase } from "@/lib/supabase";

export function AppHeader() {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<Role>("paciente");
  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const u = s?.user;

  return (
    <header className="sticky top-0 z-30 border-b bg-card/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-hero text-primary-foreground">
            <HeartPulse className="size-5" />
          </span>
          <span className="font-display text-lg font-semibold">Salud Compartida</span>
        </Link>
        <nav className="order-last flex w-full items-center gap-1 overflow-x-auto text-sm lg:order-none lg:w-auto">
          {([["/", "Pacientes"], ["/agenda", "Agenda"], ["/calendario", "Calendario"], ["/especialistas", "Especialistas"], ["/medicamentos", "Medicamentos"]] as const).map(([to, label]) => (
            <Link key={to} to={to} activeOptions={{ exact: true }} className="rounded-lg px-3 py-1.5 text-muted-foreground hover:text-primary" activeProps={{ className: "bg-accent text-accent-foreground" }}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
        <SyncBadge />
        <Button asChild variant="ghost" size="icon" aria-label="Importar datos" title="Importar datos">
          <Link to="/importar"><Upload className="size-4" /></Link>
        </Button>
        <Dialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (o && u) {
              setRole(u.role);
              setName(u.name);
              setSpecialty(u.specialty ?? "");
            }
          }}
        >
          <DialogTrigger asChild>
            <Button variant="outline" className="gap-2">
              {u?.role === "especialista" ? <Stethoscope className="size-4 text-primary" /> : <User className="size-4 text-primary" />}
              <span className="max-w-40 truncate">{u ? `${u.name}${u.specialty ? " · " + u.specialty : ""}` : "…"}</span>
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>¿Quién está usando la app?</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-2">
              {(["paciente", "especialista"] as Role[]).map((r) => (
                <Button key={r} variant={role === r ? "default" : "outline"} onClick={() => setRole(r)} className="capitalize">
                  {r === "paciente" ? <User className="size-4" /> : <Stethoscope className="size-4" />} {r}
                </Button>
              ))}
            </div>
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={role === "especialista" ? "Dra. Ana Rojas" : "Tu nombre"} />
            </div>
            {role === "especialista" && (
              <div className="space-y-2">
                <Label>Especialidad</Label>
                <Input value={specialty} onChange={(e) => setSpecialty(e.target.value)} placeholder="Pediatría, Nutrición…" />
              </div>
            )}
            <Button
              disabled={!name.trim()}
              onClick={() => {
                setState((st) => ({ ...st, user: { role, name: name.trim(), specialty: role === "especialista" ? specialty.trim() || "General" : undefined } }));
                setOpen(false);
              }}
            >
              Guardar
            </Button>
          </DialogContent>
        </Dialog>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          onClick={() => {
            if (hasUnsavedChanges() && !confirm("Hay cambios que aún no se guardan. ¿Cerrar sesión de todos modos?")) return;
            void supabase().auth.signOut();
          }}
        >
          <LogOut className="size-4" />
        </Button>
        </div>
      </div>
    </header>
  );
}

function SyncBadge() {
  const status = useSyncStatus();
  if (status === "saving") return <span className="flex items-center gap-1 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" /> Guardando…</span>;
  if (status === "error") return <span className="flex items-center gap-1 text-xs text-destructive" title="Se reintenta automáticamente"><AlertCircle className="size-3" /> Sin guardar, reintentando</span>;
  if (status === "saved") return <span className="flex items-center gap-1 text-xs text-muted-foreground"><Check className="size-3" /> Guardado</span>;
  return null;
}
