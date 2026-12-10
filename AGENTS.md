<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Rules
- All app data lives in the browser (localStorage) via `src/lib/store.ts`; the user chose device-only storage, no backend.
- AI calls (consultation summaries) go through a createServerFn in `src/lib/*.functions.ts` that dynamically imports a `*.server.ts` helper using Lovable AI Gateway; keeps the API key server-side while the rest of the data stays in the browser.
- Medication prescriptions have a single source of truth in each patient's medications; the shared prescription dialog is used by patient, consultation and unified views to avoid duplicate records.
- Medication schedules use explicit prescribed intervals and a local first-dose datetime; never infer dosage from clinical notes or automatically schedule as-needed prescriptions.
