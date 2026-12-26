-- =====================================================================
-- GeoReporte: configuración completa de la base de datos (Supabase)
--
-- Sirve para un proyecto NUEVO y también para uno que ya tenga datos:
-- se puede ejecutar varias veces sin dar errores de "ya existe".
-- Ejecutar completo, en una sola consulta del SQL Editor.
-- Reemplaza a schema.sql, fase2.sql, fase2b.sql, fase2c.sql y reparar.sql.
-- =====================================================================

-- 1. TABLAS ------------------------------------------------------------

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  role text not null default 'vecino' check (role in ('vecino', 'municipio')),
  pw_salt text,                       -- sal de BCrypt de cada usuario (no es secreta)
  created_at timestamptz not null default now()
);

create table if not exists reports (
  id uuid primary key,
  title text not null,
  description text not null,
  category text not null,
  priority text not null,
  status text not null,
  photo_url text,
  latitude float8,
  longitude float8,
  accuracy float8,
  address text,
  temperature float8,
  weather_code int,
  created_at timestamptz not null
);

-- Columnas agregadas en versiones posteriores (no hacen nada si ya existen)
alter table profiles add column if not exists first_name text not null default '';
alter table profiles add column if not exists last_name text not null default '';
alter table profiles add column if not exists pw_salt text;
alter table reports add column if not exists category_detail text;   -- categoría "Otros" especificada
alter table reports add column if not exists status_note text;       -- nota del municipio
alter table reports add column if not exists user_id uuid references auth.users(id) default auth.uid();

alter table reports drop constraint if exists reports_status_chk;
alter table reports add constraint reports_status_chk
  check (status in ('pendiente', 'en_revision', 'resuelto', 'no_corresponde'));

alter table profiles enable row level security;
alter table reports enable row level security;

-- 2. FUNCIONES ---------------------------------------------------------

-- ¿El usuario actual es del municipio?
create or replace function is_admin() returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'municipio')
$$;

-- Crea el perfil al registrarse, con nombre, apellido y la sal que envía la app
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, first_name, last_name, pw_salt)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'first_name', ''),
          coalesce(new.raw_user_meta_data->>'last_name', ''),
          new.raw_user_meta_data->>'pw_salt');
  return new;
end $$;

-- Entrega la sal de un correo al iniciar sesión. Si el correo no existe devuelve una sal falsa
-- pero estable, para no revelar qué correos están registrados.
create or replace function get_login_salt(p_email text) returns text language sql security definer stable set search_path = public, auth as $$
  select coalesce(
    (select p.pw_salt from profiles p join auth.users u on u.id = p.id where lower(u.email) = lower(p_email)),
    '$2a$10$' || translate(substr(encode(sha256(convert_to(lower(p_email) || 'georeporte', 'utf8')), 'base64'), 1, 22), '+', '.')
  )
$$;
revoke all on function get_login_salt(text) from public;
grant execute on function get_login_salt(text) to anon;

-- RLS no restringe por columna: el municipio solo cambia estado y nota; el vecino no toca el estado.
create or replace function guard_reports() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;  -- consultas desde el SQL Editor
  new.user_id := old.user_id;
  if is_admin() then
    new.title := old.title; new.description := old.description; new.category := old.category;
    new.category_detail := old.category_detail;
    new.priority := old.priority; new.photo_url := old.photo_url; new.latitude := old.latitude;
    new.longitude := old.longitude; new.accuracy := old.accuracy; new.address := old.address;
    new.temperature := old.temperature; new.weather_code := old.weather_code; new.created_at := old.created_at;
    if new.status = 'no_corresponde' and length(trim(coalesce(new.status_note, ''))) < 5 then
      raise exception 'El estado No corresponde exige una nota';
    end if;
  else
    new.status := old.status; new.status_note := old.status_note;
  end if;
  return new;
end $$;

-- 3. TRIGGERS ----------------------------------------------------------

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

drop trigger if exists reports_guard on reports;
create trigger reports_guard before update on reports
  for each row execute function guard_reports();

-- 4. PERMISOS Y POLÍTICAS ----------------------------------------------

-- Sin sesión no se accede a nada
revoke all on reports from anon;
revoke all on profiles from anon;
grant select, insert, update, delete on reports to authenticated;
grant select on profiles to authenticated;

drop policy if exists demo_all on reports;   -- política abierta de la versión de demostración

drop policy if exists profiles_select on profiles;
create policy profiles_select on profiles for select to authenticated
  using (id = auth.uid() or is_admin());

-- Vecino: ve y crea los suyos; edita y elimina solo mientras estén pendientes.
-- Municipio: ve todos, cambia el estado y elimina solo los resueltos; no crea reportes.
drop policy if exists reports_select on reports;
create policy reports_select on reports for select to authenticated
  using (user_id = auth.uid() or is_admin());

drop policy if exists reports_insert on reports;
create policy reports_insert on reports for insert to authenticated
  with check (user_id = auth.uid() and not is_admin() and status = 'pendiente');

drop policy if exists reports_update on reports;
create policy reports_update on reports for update to authenticated
  using (is_admin() or (user_id = auth.uid() and status = 'pendiente'))
  with check (is_admin() or (user_id = auth.uid() and status = 'pendiente'));

drop policy if exists reports_delete on reports;
create policy reports_delete on reports for delete to authenticated
  using ((user_id = auth.uid() and status = 'pendiente') or (is_admin() and status = 'resuelto'));

-- 5. FOTOS (Storage) ---------------------------------------------------

insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
  on conflict (id) do update set public = true;   -- la lectura es pública por el enlace

drop policy if exists demo_upload on storage.objects;
drop policy if exists demo_read on storage.objects;
drop policy if exists demo_delete on storage.objects;

drop policy if exists photos_insert on storage.objects;
create policy photos_insert on storage.objects for insert to authenticated with check (bucket_id = 'photos');
drop policy if exists photos_select on storage.objects;
create policy photos_select on storage.objects for select to authenticated using (bucket_id = 'photos');
drop policy if exists photos_delete on storage.objects;
create policy photos_delete on storage.objects for delete to authenticated using (bucket_id = 'photos');

-- 6. API ---------------------------------------------------------------

notify pgrst, 'reload schema';   -- la API de Supabase detecta las columnas nuevas

-- =====================================================================
-- COMPROBACIÓN: deben aparecer 15 filas
--   2 tablas, 8 políticas, 4 funciones y 1 bucket
-- =====================================================================
select 'tabla.' || tablename as existe from pg_tables
  where schemaname = 'public' and tablename in ('reports', 'profiles')
union all
select 'politica.' || policyname from pg_policies
  where policyname in ('profiles_select', 'reports_select', 'reports_insert', 'reports_update', 'reports_delete',
                       'photos_insert', 'photos_select', 'photos_delete')
union all
select 'funcion.' || proname from pg_proc
  where proname in ('is_admin', 'handle_new_user', 'get_login_salt', 'guard_reports')
union all
select 'bucket.' || id from storage.buckets where id = 'photos';

-- =====================================================================
-- DESPUÉS DE REGISTRAR CUENTAS DESDE LA APP
-- Para convertir una cuenta en municipio (cambiar el correo):
--
--   update profiles set role = 'municipio'
--   where id = (select id from auth.users where email = 'correo@ejemplo.cl');
--
-- Antes, en Authentication > Sign In / Providers > Email, desactivar "Confirm email"
-- (solo para la demostración; en producción debe ir activada).
-- =====================================================================
