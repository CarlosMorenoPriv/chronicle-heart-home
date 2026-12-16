-- Esquema inicial de Salud Compartida.
--
-- Refleja los tipos de src/lib/store.ts: una tabla por entidad, con los mismos campos,
-- para que los datos guardados en el navegador (localStorage) se puedan importar sin perder nada.
--
-- Decisiones:
-- * Los ids son text: la app los genera en el cliente (uid()) y los datos importados traen los suyos.
-- * Las fechas se guardan como text, tal como las escribe la app ("2026-10-22" o "2026-10-22T09:30",
--   hora local sin zona). Convertirlas a date/timestamptz podría correr horas o rechazar valores viejos.
-- * position conserva el orden de las listas que ve el usuario.
-- * Los campos anidados (autor, tareas, horario y tomas de medicamentos) van como jsonb.
-- * Es un espacio compartido: cualquier usuario autenticado lee y edita todo. Solo entran
--   usuarios invitados, porque el registro público está deshabilitado (supabase/config.toml).

-- Mantiene updated_at al día en cada cambio.
create function public.set_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Quién está usando la app (antes "user" en el estado local): uno por cuenta.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'paciente' check (role in ('paciente', 'especialista')),
  name text not null default '',
  specialty text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.families (
  id text primary key,
  position integer not null default 0,
  name text not null,
  father_conditions text not null default '',
  mother_conditions text not null default '',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.specialists (
  id text primary key,
  position integer not null default 0,
  name text not null,
  specialty text not null default '',
  phone text,
  email text,
  place text,
  schedule text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.patients (
  id text primary key,
  position integer not null default 0,
  name text not null,
  birth_date text not null default '',
  sex text not null check (sex in ('F', 'M')),
  photo text, -- imagen reducida como data URL
  blood_type text,
  allergies text,
  document_type text,
  document_id text,
  phone text,
  emergency_contact text,
  emergency_phone text,
  conditions text,
  family_id text references public.families (id) on delete set null,
  relationship text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index patients_family_id_idx on public.patients (family_id);

create table public.appointments (
  id text primary key,
  patient_id text not null references public.patients (id) on delete cascade,
  position integer not null default 0,
  date text not null,
  specialist text not null default '',
  specialty text not null default '',
  reason text not null default '',
  notes text,
  done boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index appointments_patient_id_idx on public.appointments (patient_id);

create table public.medications (
  id text primary key,
  patient_id text not null references public.patients (id) on delete cascade,
  position integer not null default 0,
  name text not null,
  dose text not null default '',
  frequency text not null default '',
  prescribed_by text not null default '',
  specialty text not null default '',
  start text not null default '',
  "end" text,
  active boolean not null default true,
  -- Sin llave foránea: la receta sigue existiendo aunque se borre la consulta de origen.
  consultation_id text,
  instructions text,
  schedule jsonb, -- { mode: "interval" | "needed", firstDose, intervalHours }
  taken jsonb,    -- { [hora programada]: hora en que se tomó }
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index medications_patient_id_idx on public.medications (patient_id);

create table public.recommendations (
  id text primary key,
  patient_id text not null references public.patients (id) on delete cascade,
  position integer not null default 0,
  date text not null,
  text text not null default '',
  author jsonb not null, -- { role, name, specialty? }
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index recommendations_patient_id_idx on public.recommendations (patient_id);

create table public.diets (
  id text primary key,
  patient_id text not null references public.patients (id) on delete cascade,
  position integer not null default 0,
  date text not null,
  title text not null default '',
  details text not null default '',
  author jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index diets_patient_id_idx on public.diets (patient_id);

create table public.measurements (
  id text primary key,
  patient_id text not null references public.patients (id) on delete cascade,
  position integer not null default 0,
  date text not null,
  weight double precision not null,
  height double precision not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index measurements_patient_id_idx on public.measurements (patient_id);

create table public.controls (
  id text primary key,
  patient_id text not null references public.patients (id) on delete cascade,
  position integer not null default 0,
  date text not null,
  type text not null default '',
  specialist text not null default '',
  specialty text not null default '',
  findings text not null default '',
  next_date text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index controls_patient_id_idx on public.controls (patient_id);

create table public.therapies (
  id text primary key,
  patient_id text not null references public.patients (id) on delete cascade,
  position integer not null default 0,
  name text not null,
  therapist text not null default '',
  specialty text not null default '',
  frequency text not null default '',
  sessions_planned integer not null default 0,
  sessions_done integer not null default 0,
  start text not null default '',
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index therapies_patient_id_idx on public.therapies (patient_id);

create table public.consultations (
  id text primary key,
  patient_id text not null references public.patients (id) on delete cascade,
  position integer not null default 0,
  date text not null,
  author jsonb not null,
  specialty text not null default '',
  notes text not null default '',
  reason text not null default '',
  findings text not null default '',
  diagnosis text not null default '',
  plan text not null default '',
  tasks jsonb not null default '[]'::jsonb, -- [{ id, text, owner, due, done }]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index consultations_patient_id_idx on public.consultations (patient_id);

-- updated_at automático y seguridad por filas en todas las tablas.
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'families', 'specialists', 'patients', 'appointments', 'medications',
    'recommendations', 'diets', 'measurements', 'controls', 'therapies', 'consultations'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;

  -- Datos clínicos: espacio compartido entre usuarios autenticados (solo invitados).
  foreach t in array array[
    'families', 'specialists', 'patients', 'appointments', 'medications',
    'recommendations', 'diets', 'measurements', 'controls', 'therapies', 'consultations'
  ] loop
    execute format(
      'create policy "Usuarios autenticados gestionan %1$s" on public.%1$I for all to authenticated using (true) with check (true)', t);
  end loop;
end;
$$;

-- Cada usuario ve y edita solo su propio perfil.
create policy "Cada usuario lee su perfil" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Cada usuario crea su perfil" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "Cada usuario edita su perfil" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Nadie anónimo accede a nada.
revoke all on all tables in schema public from anon;
