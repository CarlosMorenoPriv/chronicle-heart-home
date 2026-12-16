import type { Session } from "@supabase/supabase-js";
import { HeartPulse, Loader2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clearStore, hasUnsavedChanges, loadStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";

type Phase = "checking" | "signed-out" | "loading" | "ready" | "failed";

/** Shows the app only to signed-in users, after their data has loaded from Supabase. */
export function AuthGate({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("checking");
  const [error, setError] = useState("");
  // undefined until Supabase reports whether someone is signed in.
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    let client;
    try {
      client = supabase();
    } catch (e) {
      setError((e as Error).message);
      setPhase("failed");
      return;
    }
    const { data } = client.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // Token refreshes hand over a new session for the same user: reload only when the user changes.
  const userId = session === undefined ? undefined : (session?.user.id ?? null);
  useEffect(() => {
    if (userId === undefined) return;
    if (userId === null) {
      clearStore();
      setPhase("signed-out");
      return;
    }
    let cancelled = false;
    setPhase("loading");
    loadStore(userId, session?.user.email ?? "Usuario")
      .then(() => !cancelled && setPhase("ready"))
      .catch((e: unknown) => {
        console.error(e);
        if (cancelled) return;
        setError("No se pudieron cargar los datos. Revisa tu conexión e inténtalo de nuevo.");
        setPhase("failed");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when the user changes
  }, [userId]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges()) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  if (phase === "ready") return <>{children}</>;
  if (phase === "signed-out") return <LoginScreen />;
  return (
    <Centered>
      {phase === "failed" ? (
        <div className="space-y-4 text-center">
          <p className="text-sm text-destructive">{error}</p>
          <Button onClick={() => window.location.reload()}>Reintentar</Button>
        </div>
      ) : (
        <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Cargando…
        </p>
      )}
    </Centered>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex items-center justify-center gap-2">
          <span className="grid size-10 place-items-center rounded-xl bg-hero text-primary-foreground">
            <HeartPulse className="size-5" />
          </span>
          <span className="font-display text-xl font-semibold">Salud Compartida</span>
        </div>
        {children}
      </div>
    </main>
  );
}

function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <Centered>
      <form
        className="space-y-4 rounded-2xl border bg-card p-6 shadow-sm"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const { error } = await supabase().auth.signInWithPassword({
            email: email.trim(),
            password,
          });
          setBusy(false);
          if (error)
            setError(
              error.message === "Invalid login credentials"
                ? "Correo o contraseña incorrectos."
                : "No se pudo iniciar sesión. Inténtalo de nuevo.",
            );
        }}
      >
        <h1 className="text-center text-lg font-semibold">Iniciar sesión</h1>
        <div className="space-y-2">
          <Label htmlFor="email">Correo</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Contraseña</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />} Entrar
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          El acceso es solo para usuarios invitados.
        </p>
      </form>
    </Centered>
  );
}
