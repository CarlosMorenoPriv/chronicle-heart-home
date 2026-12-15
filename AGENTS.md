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
- All app data lives in Supabase (project `tbdbiwaytikxaolozqnt`), behind email login. `src/lib/store.ts` keeps one in-memory State and syncs it to Supabase through `src/lib/db.ts` and the client in `src/lib/supabase.ts`. Never go back to localStorage for app data; the old `control-medico-v1` localStorage key is only read by the `/importar` page.
- Do NOT connect Lovable Cloud or Lovable's own Supabase integration, and do not create a new Supabase client or project: the app already uses its own Supabase project, configured by `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env`.
- The database schema lives in `supabase/migrations/`. Any new field, table or change to the shape of stored data needs a new migration there AND has to be applied to the Supabase project by the developer; changing only the TypeScript types or the UI will lose that data. Keep `src/lib/db.ts` in sync with the tables. UI, text and layout changes need no migration.
- Row Level Security is on for every table; any new table must enable RLS with policies `to authenticated`. Public signup is closed: users are created by hand in the Supabase dashboard.
- AI calls (consultation summaries) go through a createServerFn in `src/lib/*.functions.ts` that dynamically imports a `*.server.ts` helper using Lovable AI Gateway, keeping the API key server-side. It only works where `LOVABLE_API_KEY` exists (Lovable hosting), not on Vercel.
- Medication prescriptions have a single source of truth in each patient's medications; the shared prescription dialog is used by patient, consultation and unified views to avoid duplicate records.
- Medication schedules use explicit prescribed intervals and a local first-dose datetime; never infer dosage from clinical notes or automatically schedule as-needed prescriptions.
