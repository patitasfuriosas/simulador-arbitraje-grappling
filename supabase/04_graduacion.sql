-- =====================================================================
--  Migración 4: graduación del árbitro (cinturón y grados)
--  Ejecutar DESPUÉS de las migraciones 1 y 3. Idempotente.
-- =====================================================================

alter table trainer.profiles
  add column if not exists belt    text     check (belt is null or belt in ('white','blue','purple','brown','black')),
  add column if not exists stripes smallint not null default 0 check (stripes between 0 and 4);

-- El ranking devuelve ahora también la graduación (cambia el tipo de retorno: hay que recrearla).
drop function if exists trainer.ranking();
create function trainer.ranking()
returns table (user_id uuid, display_name text, avatar_path text, belt text, stripes smallint,
               preguntas bigint, aciertos bigint, sesiones bigint, seq_total bigint, seq_ok bigint, ultima timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.user_id, p.display_name, p.avatar_path, p.belt, p.stripes,
         coalesce(a.n, 0), coalesce(a.ok, 0), coalesce(s.n, 0), coalesce(r.n, 0), coalesce(r.ok, 0),
         greatest(a.last_at, s.last_at)
  from trainer.profiles p
  left join (select user_id, count(*) n, count(*) filter (where correct) ok, max(created_at) last_at
             from trainer.quiz_attempts group by user_id) a on a.user_id = p.user_id
  left join (select user_id, count(*) n, max(created_at) last_at
             from trainer.sim_sessions group by user_id) s on s.user_id = p.user_id
  left join (select user_id, count(*) n, count(*) filter (where status = 'ok') ok
             from trainer.sim_results group by user_id) r on r.user_id = p.user_id
  where p.consent_at is not null
    and trainer.tiene_consentimiento((select auth.uid()))
$$;

revoke all on function trainer.ranking() from public, anon;
grant execute on function trainer.ranking() to authenticated;
