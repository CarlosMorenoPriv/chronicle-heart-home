-- Consulta mínima para que el proyecto gratis de Supabase no se pause por inactividad.
-- La llama a diario .github/workflows/supabase-keepalive.yml (en main) con la llave pública.
-- Solo devuelve la hora del servidor: no lee ninguna tabla ni expone datos.
create function public.keepalive() returns timestamptz
language sql
stable
security invoker
set search_path = ''
as $$
  select now();
$$;

revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;
