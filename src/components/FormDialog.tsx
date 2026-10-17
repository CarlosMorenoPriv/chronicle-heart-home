import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type Field = {
  name: string;
  label: string;
  type?: "text" | "date" | "datetime-local" | "number" | "textarea" | "select";
  options?: string[];
  required?: boolean;
  placeholder?: string;
  defaultValue?: string;
};

export function FormDialog({
  title,
  trigger,
  fields,
  onSubmit,
}: {
  title: string;
  trigger: ReactNode;
  fields: Field[];
  onSubmit: (v: Record<string, string>) => void;
}) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState<Record<string, string>>({});
  const init = () => Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? ""]));
  const valid = fields.every((f) => !f.required || (v[f.name] ?? "").trim());

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setV(init());
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            onSubmit(v);
            setOpen(false);
          }}
        >
          {fields.map((f) => (
            <div key={f.name} className="space-y-1.5">
              <Label htmlFor={f.name}>
                {f.label}
                {f.required && <span className="text-destructive"> *</span>}
              </Label>
              {f.type === "textarea" ? (
                <Textarea id={f.name} value={v[f.name] ?? ""} placeholder={f.placeholder} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
              ) : f.type === "select" ? (
                <select
                  id={f.name}
                  className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                  value={v[f.name] ?? ""}
                  onChange={(e) => setV({ ...v, [f.name]: e.target.value })}
                >
                  <option value="">Seleccionar…</option>
                  {f.options?.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <Input
                  id={f.name}
                  type={f.type ?? "text"}
                  step="any"
                  value={v[f.name] ?? ""}
                  placeholder={f.placeholder}
                  onChange={(e) => setV({ ...v, [f.name]: e.target.value })}
                />
              )}
            </div>
          ))}
          {!valid && (
            <p className="text-sm text-muted-foreground">
              Falta completar: {fields.filter((f) => f.required && !(v[f.name] ?? "").trim()).map((f) => f.label).join(", ")}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={!valid}>
            Guardar
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
