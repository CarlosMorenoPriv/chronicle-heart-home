import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const summarizeConsultFn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ notes: z.string().min(10).max(8000), patient: z.string().max(200), specialty: z.string().max(100) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { summarizeConsult } = await import("./consult-ai.server");
    return summarizeConsult(data);
  });
