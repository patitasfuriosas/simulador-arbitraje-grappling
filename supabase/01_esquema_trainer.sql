-- =====================================================================
--  Esquema "trainer": perfil de entrenador, estadísticas y resultados
--  del simulador de arbitraje Grappling.
--
--  Cómo usarlo: Supabase > SQL Editor > New query > pega todo > Run.
--  Es idempotente: puedes volver a ejecutarlo sin duplicar nada.
--  Después: Settings > API > "Exposed schemas": añade "trainer".
-- =====================================================================

create schema if not exists trainer;

-- ---------------------------------------------------------------------
-- Perfil (uno por usuario autenticado)
-- ---------------------------------------------------------------------
create table if not exists trainer.profiles (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null check (char_length(display_name) between 1 and 40),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Respuestas del entrenador de decisiones
-- question_key: identificador estable de la pregunta (hash de su texto,
-- calculado en el cliente) para no depender del orden del JSON.
-- ---------------------------------------------------------------------
create table if not exists trainer.quiz_attempts (
  id            bigint generated always as identity primary key,
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_key  text not null check (char_length(question_key) between 1 and 64),
  topic         text not null check (char_length(topic) between 1 and 60),
  correct       boolean not null,
  chosen        smallint check (chosen between 0 and 9),
  mode          text not null default 'practice' check (mode in ('practice', 'exam', 'review')),
  created_at    timestamptz not null default now()
);

create index if not exists quiz_attempts_user_time_idx  on trainer.quiz_attempts (user_id, created_at desc);
create index if not exists quiz_attempts_user_topic_idx on trainer.quiz_attempts (user_id, topic);
create index if not exists quiz_attempts_user_q_idx     on trainer.quiz_attempts (user_id, question_key);

-- ---------------------------------------------------------------------
-- Sesiones del combate simulado (una por combate comprobado)
-- ---------------------------------------------------------------------
create table if not exists trainer.sim_sessions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  scenario      text not null default 'random' check (char_length(scenario) between 1 and 40),
  early_stop    boolean not null default false,
  n_ok          smallint not null default 0 check (n_ok >= 0),
  n_part        smallint not null default 0 check (n_part >= 0),
  n_bad         smallint not null default 0 check (n_bad >= 0),
  created_at    timestamptz not null default now()
);

create index if not exists sim_sessions_user_time_idx on trainer.sim_sessions (user_id, created_at desc);

-- Resultado de cada secuencia dentro de una sesión
create table if not exists trainer.sim_results (
  id            bigint generated always as identity primary key,
  session_id    uuid not null references trainer.sim_sessions (id) on delete cascade,
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sequence_id   text not null check (char_length(sequence_id) between 1 and 40),
  status        text not null check (status in ('ok', 'part', 'bad')),
  created_at    timestamptz not null default now()
);

create index if not exists sim_results_user_seq_idx on trainer.sim_results (user_id, sequence_id);
create index if not exists sim_results_session_idx  on trainer.sim_results (session_id);

-- ---------------------------------------------------------------------
-- Vistas de estadísticas. security_invoker: se aplican las reglas de
-- acceso del usuario que consulta (cada uno ve solo lo suyo).
-- ---------------------------------------------------------------------
create or replace view trainer.v_topic_stats with (security_invoker = true) as
select user_id,
       topic,
       count(*)                                       as attempts,
       count(*) filter (where correct)                as correct,
       round(100.0 * count(*) filter (where correct) / count(*), 1) as pct,
       max(created_at)                                as last_at
from trainer.quiz_attempts
group by user_id, topic;

create or replace view trainer.v_question_stats with (security_invoker = true) as
select user_id,
       question_key,
       topic,
       count(*)                         as attempts,
       count(*) filter (where correct)  as correct,
       max(created_at)                  as last_at
from trainer.quiz_attempts
group by user_id, question_key, topic;

create or replace view trainer.v_sequence_stats with (security_invoker = true) as
select user_id,
       sequence_id,
       count(*)                                  as total,
       count(*) filter (where status = 'ok')     as ok,
       count(*) filter (where status = 'part')   as part,
       count(*) filter (where status = 'bad')    as bad,
       max(created_at)                           as last_at
from trainer.sim_results
group by user_id, sequence_id;

-- ---------------------------------------------------------------------
-- Seguridad por fila: cada usuario solo ve y modifica sus datos
-- ---------------------------------------------------------------------
alter table trainer.profiles      enable row level security;
alter table trainer.quiz_attempts enable row level security;
alter table trainer.sim_sessions  enable row level security;
alter table trainer.sim_results   enable row level security;

drop policy if exists profiles_own      on trainer.profiles;
drop policy if exists quiz_attempts_own on trainer.quiz_attempts;
drop policy if exists sim_sessions_own  on trainer.sim_sessions;
drop policy if exists sim_results_own   on trainer.sim_results;

create policy profiles_own on trainer.profiles
  for all to authenticated
  using      ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy quiz_attempts_own on trainer.quiz_attempts
  for all to authenticated
  using      ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy sim_sessions_own on trainer.sim_sessions
  for all to authenticated
  using      ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Un resultado solo puede colgar de una sesión del mismo usuario
create policy sim_results_own on trainer.sim_results
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from trainer.sim_sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------
-- Permisos: solo usuarios con sesión iniciada. El rol anónimo no puede
-- leer ni escribir nada en este esquema.
-- ---------------------------------------------------------------------
grant usage on schema trainer to authenticated;
revoke all on schema trainer from anon;

grant select, insert, update, delete on all tables in schema trainer to authenticated;
grant usage, select on all sequences in schema trainer to authenticated;
revoke all on all tables    in schema trainer from anon;
revoke all on all sequences in schema trainer from anon;

alter default privileges in schema trainer
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema trainer
  grant usage, select on sequences to authenticated;

-- ---------------------------------------------------------------------
-- Perfil automático al registrarse (nombre = parte local del correo,
-- o display_name si se envía en los metadatos del registro)
-- ---------------------------------------------------------------------
create or replace function trainer.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into trainer.profiles (user_id, display_name)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''),
                  split_part(new.email, '@', 1), 'Árbitro'), 40)
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function trainer.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_trainer on auth.users;
create trigger on_auth_user_created_trainer
  after insert on auth.users
  for each row execute function trainer.handle_new_user();

-- ---------------------------------------------------------------------
-- Mantener updated_at
-- ---------------------------------------------------------------------
create or replace function trainer.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch on trainer.profiles;
create trigger profiles_touch
  before update on trainer.profiles
  for each row execute function trainer.touch_updated_at();

-- ---------------------------------------------------------------------
-- Comprobación rápida (opcional): debe listar 4 tablas y 3 vistas
-- ---------------------------------------------------------------------
-- select table_name, table_type from information_schema.tables
--  where table_schema = 'trainer' order by 2, 1;
