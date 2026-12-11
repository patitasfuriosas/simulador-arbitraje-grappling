-- =====================================================================
--  Alegaciones: quejas y dudas sobre las soluciones del combate simulado.
--
--  Cada usuario registrado puede enviar las suyas y ver su estado
--  (pendiente / contestada). Los administradores ven las de todos y las
--  contestan. Los administradores se guardan en trainer.admins; esta
--  migración añade como administrador al PRIMER usuario del proyecto
--  (el más antiguo en auth.users) solo si la tabla está vacía.
--
--  Cómo usarlo: Supabase > SQL Editor > New query > pega todo > Run.
--  Es idempotente. Requiere haber ejecutado antes 01_esquema_trainer.sql.
--  Después, comprueba quién es administrador:
--      select u.email from trainer.admins a join auth.users u on u.id = a.user_id;
--  Para cambiarlo:  delete from trainer.admins;
--                   insert into trainer.admins values ('<uuid del usuario>');
-- =====================================================================

create table if not exists trainer.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table trainer.admins enable row level security;   -- sin políticas: la API no puede leerla
revoke all on trainer.admins from public, anon, authenticated;

insert into trainer.admins (user_id)
select id from auth.users order by created_at asc limit 1
on conflict do nothing;

create or replace function trainer.es_admin()
returns boolean language sql stable security definer set search_path = trainer, auth, public as $$
  select exists (select 1 from trainer.admins where user_id = auth.uid())
$$;

create table if not exists trainer.alegaciones (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo         text not null default 'duda' check (tipo in ('queja', 'duda')),
  sequence_id  text check (sequence_id is null or char_length(sequence_id) between 1 and 40),
  situacion    text not null check (char_length(situacion) between 1 and 800),
  solucion     text check (solucion is null or char_length(solucion) <= 800),
  mi_respuesta text check (mi_respuesta is null or char_length(mi_respuesta) <= 800),
  comentario   text not null check (char_length(btrim(comentario)) between 1 and 1000),
  estado       text not null default 'pendiente' check (estado in ('pendiente', 'contestada')),
  respuesta    text check (respuesta is null or char_length(respuesta) <= 2000),
  respondida_en timestamptz,
  respondida_por uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now()
);

create index if not exists alegaciones_user_time_idx on trainer.alegaciones (user_id, created_at desc);
create index if not exists alegaciones_estado_idx    on trainer.alegaciones (estado, created_at desc);

alter table trainer.alegaciones enable row level security;

drop policy if exists alegaciones_select on trainer.alegaciones;
drop policy if exists alegaciones_insert on trainer.alegaciones;
drop policy if exists alegaciones_delete on trainer.alegaciones;

-- Cada uno ve las suyas; el administrador ve todas.
create policy alegaciones_select on trainer.alegaciones
  for select to authenticated
  using (user_id = (select auth.uid()) or trainer.es_admin());

-- Solo se crean a nombre propio y siempre como pendientes y sin respuesta.
create policy alegaciones_insert on trainer.alegaciones
  for insert to authenticated
  with check (user_id = (select auth.uid()) and estado = 'pendiente'
              and respuesta is null and respondida_en is null and respondida_por is null);

-- Se puede retirar una alegación propia mientras no esté contestada.
create policy alegaciones_delete on trainer.alegaciones
  for delete to authenticated
  using (user_id = (select auth.uid()) and estado = 'pendiente');

revoke all on trainer.alegaciones from public, anon, authenticated;
grant select, insert, delete on trainer.alegaciones to authenticated;   -- sin UPDATE: responde el administrador por función

-- Límite anti-abuso: 30 alegaciones por usuario cada 24 h.
create or replace function trainer.limitar_alegaciones() returns trigger
language plpgsql security definer set search_path = trainer, public as $$
begin
  if (select count(*) from trainer.alegaciones
       where user_id = new.user_id and created_at > now() - interval '24 hours') >= 30 then
    raise exception 'Has enviado demasiadas alegaciones hoy. Inténtalo mañana.' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists alegaciones_limite on trainer.alegaciones;
create trigger alegaciones_limite before insert on trainer.alegaciones
  for each row execute function trainer.limitar_alegaciones();

-- Panel del administrador: todas las alegaciones con el nombre de quien las envió.
create or replace function trainer.alegaciones_admin()
returns table (id uuid, user_id uuid, nombre text, tipo text, sequence_id text, situacion text,
               solucion text, mi_respuesta text, comentario text, estado text, respuesta text,
               respondida_en timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = trainer, auth, public as $$
begin
  if not trainer.es_admin() then raise exception 'Solo para administradores.' using errcode = '42501'; end if;
  return query
    select a.id, a.user_id, coalesce(p.display_name, 'Usuario sin nombre'), a.tipo, a.sequence_id, a.situacion,
           a.solucion, a.mi_respuesta, a.comentario, a.estado, a.respuesta, a.respondida_en, a.created_at
    from trainer.alegaciones a left join trainer.profiles p on p.user_id = a.user_id
    order by (a.estado = 'pendiente') desc, a.created_at desc;
end $$;

create or replace function trainer.responder_alegacion(p_id uuid, p_respuesta text)
returns void language plpgsql security definer set search_path = trainer, auth, public as $$
begin
  if not trainer.es_admin() then raise exception 'Solo para administradores.' using errcode = '42501'; end if;
  if p_respuesta is null or char_length(btrim(p_respuesta)) = 0 then raise exception 'La respuesta no puede estar vacía.'; end if;
  update trainer.alegaciones
     set respuesta = left(btrim(p_respuesta), 2000), estado = 'contestada',
         respondida_en = now(), respondida_por = auth.uid()
   where id = p_id;
  if not found then raise exception 'Alegación no encontrada.'; end if;
end $$;

revoke all on function trainer.es_admin(), trainer.alegaciones_admin(), trainer.responder_alegacion(uuid, text)
  from public, anon;
grant execute on function trainer.es_admin(), trainer.alegaciones_admin(), trainer.responder_alegacion(uuid, text)
  to authenticated;
