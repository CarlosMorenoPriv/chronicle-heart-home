import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardPaste, FileUp, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { parseLegacy } from "@/lib/legacy";
import { importState, LEGACY_KEY, type State } from "@/lib/store";

export const Route = createFileRoute("/importar")({
  head: () => ({ meta: [{ title: "Importar datos — Salud Compartida" }] }),
  component: ImportPage,
});

const CONSOLE_SNIPPET = `copy(localStorage.getItem("${LEGACY_KEY}"))`;

function ImportPage() {
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);

  let parsed: Partial<State> | null = null;
  let error = "";
  if (text.trim()) {
    try {
      parsed = parseLegacy(text);
    } catch (e) {
      error =
        e instanceof SyntaxError
          ? "El texto pegado no es un JSON válido. Revisa que se haya copiado completo."
          : (e as Error).message;
    }
  }
  const local = typeof window !== "undefined" ? localStorage.getItem(LEGACY_KEY) : null;
  const children = (key: "appointments" | "medications" | "consultations" | "measurements") =>
    (parsed?.patients ?? []).reduce((n, p) => n + (p[key]?.length ?? 0), 0);

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          <Upload className="size-6 text-primary" /> Importar datos
        </h1>

        <section className="space-y-3 rounded-2xl border bg-card p-5 text-sm">
          <h2 className="font-semibold">Cómo copiar los datos de la versión anterior</h2>
          <ol className="list-decimal space-y-2 pl-5 text-muted-foreground">
            <li>
              Abre la versión anterior de la app en el navegador y en el equipo donde se ingresaron
              los datos.
            </li>
            <li>
              Presiona <kbd className="rounded border px-1">F12</kbd> y entra a la pestaña{" "}
              <b>Console</b>.
            </li>
            <li>
              Pega esta línea y presiona Enter. Si el navegador pide permiso para pegar, escribe{" "}
              <code>allow pasting</code> primero.
              <pre className="mt-1 overflow-x-auto rounded-lg bg-muted p-2 text-foreground">
                {CONSOLE_SNIPPET}
              </pre>
              <Button
                size="sm"
                variant="outline"
                className="mt-1"
                onClick={() =>
                  void navigator.clipboard
                    .writeText(CONSOLE_SNIPPET)
                    .then(() => toast.success("Línea copiada"))
                }
              >
                <ClipboardPaste className="size-4" /> Copiar la línea
              </Button>
            </li>
            <li>Los datos quedan copiados. Vuelve aquí y pégalos en el cuadro de abajo.</li>
          </ol>
          <p className="text-muted-foreground">
            Esto solo lee los datos: no cambia nada en la versión anterior.
          </p>
        </section>

        <section className="space-y-3">
          <Textarea
            rows={8}
            placeholder='Pega aquí los datos copiados ({"user":…,"patients":[…]})'
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setDone(false);
            }}
            className="font-mono text-xs"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <label className="cursor-pointer">
                <FileUp className="size-4" /> Cargar desde archivo .json
                <input
                  type="file"
                  accept="application/json,.json,.txt"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setText(await f.text());
                      setDone(false);
                    }
                  }}
                />
              </label>
            </Button>
            {local && (
              <Button
                variant="outline"
                onClick={() => {
                  setText(local);
                  setDone(false);
                }}
              >
                Usar los datos guardados en este navegador
              </Button>
            )}
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </section>

        {parsed && !done && (
          <section className="space-y-3 rounded-2xl border bg-card p-5 text-sm">
            <h2 className="font-semibold">Se van a importar</h2>
            <ul className="grid grid-cols-2 gap-1 text-muted-foreground sm:grid-cols-3">
              <li>{parsed.patients?.length ?? 0} pacientes</li>
              <li>{parsed.families?.length ?? 0} familias</li>
              <li>{parsed.specialists?.length ?? 0} especialistas</li>
              <li>{children("appointments")} citas</li>
              <li>{children("medications")} medicamentos</li>
              <li>{children("consultations")} consultas</li>
              <li>{children("measurements")} mediciones</li>
            </ul>
            <p className="text-muted-foreground">
              Pacientes: {(parsed.patients ?? []).map((p) => p.name).join(", ") || "ninguno"}
            </p>
            <p className="text-muted-foreground">
              Si un paciente, familia o especialista ya existe aquí (mismo registro), se reemplaza
              por la copia importada. Lo demás que ya esté en la base de datos se conserva.
            </p>
            <Button
              onClick={() => {
                importState(parsed!);
                setDone(true);
                toast.success("Datos importados. Se están guardando en la base de datos.");
              }}
            >
              Importar a la base de datos
            </Button>
          </section>
        )}

        {done && (
          <p className="rounded-2xl border bg-card p-5 text-sm">
            Listo. Revisa el estado "Guardado" arriba y luego ve a{" "}
            <Link to="/" className="text-primary underline">
              Pacientes
            </Link>
            .
          </p>
        )}
      </main>
    </div>
  );
}
