import { createOpenAI } from "@ai-sdk/openai";
import { NoObjectGeneratedError, Output, streamText } from "ai";
import { z } from "zod";

const RUN_ID = "X-Lovable-AIG-Run-ID";

function runIdFetch() {
  let runId: string | undefined;
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    if (runId && !headers.has(RUN_ID)) headers.set(RUN_ID, runId);
    const res = await fetch(input, { ...init, headers });
    runId ??= res.headers.get(RUN_ID)?.trim() || undefined;
    return res;
  };
}

const schema = z.object({
  motivo: z.string(),
  hallazgos: z.string(),
  diagnostico: z.string(),
  plan: z.string(),
  tareas: z.array(z.object({ tarea: z.string(), responsable: z.string(), plazo: z.string() })),
});
export type ConsultSummary = z.infer<typeof schema>;

export type SummaryResult = { ok: true; summary: ConsultSummary } | { ok: false; error: string };

export async function summarizeConsult(input: { notes: string; patient: string; specialty: string }): Promise<SummaryResult> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return { ok: false, error: "La función de IA no está configurada." };
  const provider = createOpenAI({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch(),
  });
  try {
    const result = streamText({
      model: provider.responses("openai/gpt-6-astra"),
      maxRetries: 0,
      output: Output.object({ schema }),
      system:
        "Eres un asistente clínico. A partir de las notas de consulta de un especialista, redacta en español un resumen organizado y claro. No inventes datos: si algo no aparece en las notas, escribe 'No consignado'. Las tareas de seguimiento deben ser concretas (entre 1 y 6), indicando responsable (paciente, especialista, familia u otro especialista) y plazo sugerido.",
      messages: [{ role: "user", content: `Paciente: ${input.patient}\nEspecialidad: ${input.specialty}\n\nNotas de la consulta:\n${input.notes}` }],
      providerOptions: {
        openai: { store: false, forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", include: ["reasoning.encrypted_content"] },
      },
    });
    const summary = await result.output;
    return { ok: true, summary: { ...summary, tareas: summary.tareas.slice(0, 8) } };
  } catch (e) {
    if (NoObjectGeneratedError.isInstance(e)) return { ok: false, error: "La IA no pudo organizar las notas. Intenta agregar más detalle." };
    const status = (e as { statusCode?: number }).statusCode;
    console.error("summarizeConsult failed", e);
    if (status === 402) return { ok: false, error: "Se agotaron los créditos de IA del espacio de trabajo." };
    if (status === 429) return { ok: false, error: "Demasiadas solicitudes. Espera un momento e inténtalo de nuevo." };
    if (status === 403) return { ok: false, error: "El acceso a la IA no está permitido en este momento." };
    return { ok: false, error: "No se pudo generar el resumen. Inténtalo de nuevo." };
  }
}
