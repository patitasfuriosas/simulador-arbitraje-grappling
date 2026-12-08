-- =====================================================================
--  Migración 3: consentimiento y comparación entre árbitros (Versus)
--  Ejecutar DESPUÉS de la migración 1 (y mejor también de la 2, la de la foto).
--  Idempotente.
--
--  Regla: solo aparecen y solo pueden ver a los demás los usuarios que
--  han aceptado que sus datos de rendimiento sean visibles. Lo que se
--  comparte son agregados (porcentajes y recuentos), nunca el historial
--  pregunta a pregunta.
-- =====================================================================

alter table trainer.profiles
  add column if not exists avatar_path    text check (avatar_path is null or char_length(avatar_path) <= 200),
  add column if not exists consent_at      timestamptz,
  add column if not exists consent_version text check (consent_version is null or char_length(consent_version) <= 20);

-- El alta del usuario registra el consentimiento solo si el cliente lo envía en los
-- metadatos (signInWithOtp options.data.consent_version). No se rechaza el alta sin él
-- para no romper otras aplicaciones que compartan este proyecto de Supabase: sin
-- consentimiento el perfil queda oculto para todos los demás.
create or replace function trainer.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v text := nullif(new.raw_user_meta_data ->> 'consent_version', '');
begin
  insert into trainer.profiles (user_id, display_name, consent_at, consent_version)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''),
                  split_part(new.email, '@', 1), 'Árbitro'), 40),
    case when v is not null then now() end,
    left(v, 20)
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

-- ¿Ha aceptado el usuario actual?
create or replace function trainer.tiene_consentimiento(uid uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$ select exists (select 1 from trainer.profiles where user_id = uid and consent_at is not null) $$;

-- Aceptar (usuarios que ya existían) y retirar el consentimiento.
create or replace function trainer.aceptar_consentimiento(version text)
returns void language sql security definer set search_path = '' as $$
  update trainer.profiles set consent_at = now(), consent_version = left(version, 20)
  where user_id = (select auth.uid())
$$;

create or replace function trainer.retirar_consentimiento()
returns void language sql security definer set search_path = '' as $$
  update trainer.profiles set consent_at = null, consent_version = null
  where user_id = (select auth.uid())
$$;

-- Lista de árbitros visibles con sus agregados. Requiere haber aceptado uno mismo.
create or replace function trainer.ranking()
returns table (user_id uuid, display_name text, avatar_path text,
               preguntas bigint, aciertos bigint, sesiones bigint, seq_total bigint, seq_ok bigint, ultima timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.user_id, p.display_name, p.avatar_path,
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

-- Desglose de un árbitro visible: por tema y por secuencia.
create or replace function trainer.versus_temas(uid uuid)
returns table (topic text, n bigint, ok bigint)
language sql stable security definer set search_path = '' as $$
  select q.topic, count(*), count(*) filter (where q.correct)
  from trainer.quiz_attempts q
  where q.user_id = uid and trainer.tiene_consentimiento(uid)
    and trainer.tiene_consentimiento((select auth.uid()))
  group by q.topic
$$;

create or replace function trainer.versus_secuencias(uid uuid)
returns table (sequence_id text, n bigint, ok bigint)
language sql stable security definer set search_path = '' as $$
  select r.sequence_id, count(*), count(*) filter (where r.status = 'ok')
  from trainer.sim_results r
  where r.user_id = uid and trainer.tiene_consentimiento(uid)
    and trainer.tiene_consentimiento((select auth.uid()))
  group by r.sequence_id
$$;

-- Permisos: solo usuarios autenticados.
revoke all on function trainer.tiene_consentimiento(uuid), trainer.aceptar_consentimiento(text),
  trainer.retirar_consentimiento(), trainer.ranking(), trainer.versus_temas(uuid),
  trainer.versus_secuencias(uuid) from public, anon;
grant execute on function trainer.aceptar_consentimiento(text), trainer.retirar_consentimiento(),
  trainer.ranking(), trainer.versus_temas(uuid), trainer.versus_secuencias(uuid) to authenticated;
-- tiene_consentimiento solo la usan las otras funciones (security definer) y la política de fotos.
grant execute on function trainer.tiene_consentimiento(uuid) to authenticated;

-- Fotos: además de la propia, se pueden ver las de quienes han aceptado, si uno mismo ha aceptado.
drop policy if exists "trainer avatars select visibles" on storage.objects;
create policy "trainer avatars select visibles" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars'
         and trainer.tiene_consentimiento((select auth.uid()))
         and trainer.tiene_consentimiento(((storage.foldername(name))[1])::uuid));
