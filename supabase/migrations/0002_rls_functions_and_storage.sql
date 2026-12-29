-- 18 Powerlifting - "THE SYSTEM" Coaching Platform
-- Migration 0002: Private Helpers, RLS Policies, Storage Bucket, Triggers & Trusted RPCs

-- ==========================================
-- 1. PRIVATE SCHEMA & ROLE HELPERS
-- ==========================================
create schema if not exists private;

grant usage on schema private to authenticated;
revoke all on schema private from anon, public;

create or replace function private.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

create or replace function private.is_head_coach()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select role = 'head_coach' from public.profiles where id = (select auth.uid())),
    false
  );
$$;

create or replace function private.is_coach()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select role in ('head_coach', 'assistant_coach') from public.profiles where id = (select auth.uid())),
    false
  );
$$;

revoke execute on function private.current_user_role() from public, anon;
revoke execute on function private.is_head_coach() from public, anon;
revoke execute on function private.is_coach() from public, anon;
grant execute on function private.current_user_role() to authenticated;
grant execute on function private.is_head_coach() to authenticated;
grant execute on function private.is_coach() to authenticated;

-- ==========================================
-- 2. GAMIFICATION & SKELETON INTERNAL HELPERS
-- ==========================================
create or replace function private.calculate_level_and_rank(p_total_xp integer)
returns table (lvl integer, rank_code text)
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_xp integer := greatest(coalesce(p_total_xp, 0), 0);
  v_lvl integer;
  v_rank text;
begin
  -- Level curve: 100 XP per level early, smoothly scaling (level = floor(sqrt(xp / 45)) + 1)
  v_lvl := greatest(1, floor(sqrt(v_xp::numeric / 45.0))::integer + 1);
  if v_lvl >= 31 then
    v_rank := 'S';
  elsif v_lvl >= 23 then
    v_rank := 'A';
  elsif v_lvl >= 16 then
    v_rank := 'B';
  elsif v_lvl >= 10 then
    v_rank := 'C';
  elsif v_lvl >= 5 then
    v_rank := 'D';
  else
    v_rank := 'E';
  end if;
  return query select v_lvl, v_rank;
end;
$$;

create or replace function private.award_xp(
  p_hunter_id uuid,
  p_source_type text,
  p_source_ref_id text,
  p_xp_delta integer,
  p_description text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inserted_id uuid;
  v_total_xp integer;
  v_season_xp integer;
  v_lvl integer;
  v_rank text;
  v_month text := to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM');
begin
  if p_source_ref_id is not null then
    insert into public.xp_ledger (hunter_id, source_type, source_ref_id, xp_delta, description, season_month)
    values (p_hunter_id, p_source_type, p_source_ref_id, p_xp_delta, p_description, v_month)
    on conflict (hunter_id, source_type, source_ref_id) where source_ref_id is not null
    do nothing
    returning id into v_inserted_id;

    if v_inserted_id is null then
      return 0;
    end if;
  else
    insert into public.xp_ledger (hunter_id, source_type, source_ref_id, xp_delta, description, season_month)
    values (p_hunter_id, p_source_type, null, p_xp_delta, p_description, v_month);
  end if;

  select
    greatest(0, coalesce(sum(xp_delta), 0))::integer,
    greatest(0, coalesce(sum(xp_delta) filter (where season_month = v_month), 0))::integer
  into v_total_xp, v_season_xp
  from public.xp_ledger
  where hunter_id = p_hunter_id;

  select lvl, rank_code into v_lvl, v_rank from private.calculate_level_and_rank(v_total_xp);

  perform set_config('app.trusted_rpc', 'true', true);
  update public.profiles
  set
    current_xp = v_total_xp,
    season_xp = v_season_xp,
    current_level = v_lvl,
    current_rank = v_rank,
    updated_at = now()
  where id = p_hunter_id;

  return p_xp_delta;
end;
$$;

create or replace function private.unlock_title(p_hunter_id uuid, p_title_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title_id uuid;
  v_title_name text;
begin
  select id, name into v_title_id, v_title_name
  from public.titles
  where code = p_title_code;

  if v_title_id is null then
    return;
  end if;

  insert into public.hunter_titles (hunter_id, title_id)
  values (p_hunter_id, v_title_id)
  on conflict (hunter_id, title_id) do nothing;

  perform set_config('app.trusted_rpc', 'true', true);
  update public.profiles
  set active_title = coalesce(active_title, v_title_name),
      updated_at = now()
  where id = p_hunter_id;
end;
$$;

create or replace function private.build_macro_skeleton(p_class_type text)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_class_type = 'FITNESS' then
    return '[
      {"week_number":1,"phase_name":"Hypertrophy"},
      {"week_number":2,"phase_name":"Hypertrophy"},
      {"week_number":3,"phase_name":"Hypertrophy"},
      {"week_number":4,"phase_name":"Hypertrophy"},
      {"week_number":5,"phase_name":"Hypertrophy"},
      {"week_number":6,"phase_name":"Deload"},
      {"week_number":7,"phase_name":"Higher Volume Hypertrophy"},
      {"week_number":8,"phase_name":"Higher Volume Hypertrophy"},
      {"week_number":9,"phase_name":"Higher Volume Hypertrophy"},
      {"week_number":10,"phase_name":"Higher Volume Hypertrophy"},
      {"week_number":11,"phase_name":"Higher Volume Hypertrophy"},
      {"week_number":12,"phase_name":"Deload"},
      {"week_number":13,"phase_name":"Super Pump"},
      {"week_number":14,"phase_name":"Super Pump"},
      {"week_number":15,"phase_name":"Super Pump"},
      {"week_number":16,"phase_name":"Super Pump"}
    ]'::jsonb;
  elsif p_class_type = 'STRENGTH_POWER' then
    return '[
      {"week_number":1,"phase_name":"Hypertrophy"},
      {"week_number":2,"phase_name":"Hypertrophy"},
      {"week_number":3,"phase_name":"Hypertrophy"},
      {"week_number":4,"phase_name":"Hypertrophy"},
      {"week_number":5,"phase_name":"Hypertrophy"},
      {"week_number":6,"phase_name":"Deload"},
      {"week_number":7,"phase_name":"Strength"},
      {"week_number":8,"phase_name":"Strength"},
      {"week_number":9,"phase_name":"Strength"},
      {"week_number":10,"phase_name":"Strength"},
      {"week_number":11,"phase_name":"Deload"},
      {"week_number":12,"phase_name":"Power"},
      {"week_number":13,"phase_name":"Power"},
      {"week_number":14,"phase_name":"Power"},
      {"week_number":15,"phase_name":"Power"},
      {"week_number":16,"phase_name":"Taper"}
    ]'::jsonb;
  else
    return '[
      {"week_number":1,"phase_name":"Base"},
      {"week_number":2,"phase_name":"Base"},
      {"week_number":3,"phase_name":"Base"},
      {"week_number":4,"phase_name":"Base"},
      {"week_number":5,"phase_name":"Base"},
      {"week_number":6,"phase_name":"Deload"},
      {"week_number":7,"phase_name":"Hybrid"},
      {"week_number":8,"phase_name":"Hybrid"},
      {"week_number":9,"phase_name":"Hybrid"},
      {"week_number":10,"phase_name":"Hybrid"},
      {"week_number":11,"phase_name":"Hybrid"},
      {"week_number":12,"phase_name":"Deload"},
      {"week_number":13,"phase_name":"Peak"},
      {"week_number":14,"phase_name":"Peak"},
      {"week_number":15,"phase_name":"Peak"},
      {"week_number":16,"phase_name":"Peak"}
    ]'::jsonb;
  end if;
end;
$$;

-- ==========================================
-- 3. PROFILE GUARD & AUTH SIGNUP TRIGGERS
-- ==========================================
create or replace function private.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_setting('app.trusted_rpc', true) = 'true'
     or current_user in ('postgres', 'supabase_admin')
     or private.is_head_coach() then
    new.updated_at := now();
    return new;
  end if;

  if new.role is distinct from old.role
     or new.class_type is distinct from old.class_type
     or new.current_level is distinct from old.current_level
     or new.current_xp is distinct from old.current_xp
     or new.season_xp is distinct from old.season_xp
     or new.current_rank is distinct from old.current_rank
     or new.streak_weeks is distinct from old.streak_weeks
     or new.is_in_penalty_zone is distinct from old.is_in_penalty_zone
     or new.penalty_reason is distinct from old.penalty_reason
     or new.onboarding_status is distinct from old.onboarding_status then
    raise exception 'Permission denied: protected system fields cannot be modified directly'
      using errcode = '42501';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_update on public.profiles;
create trigger trg_guard_profile_update
  before update on public.profiles
  for each row execute function private.guard_profile_update();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_awakening jsonb;
  v_full_name text;
  v_alias text;
  v_class text;
begin
  v_awakening := new.raw_user_meta_data->'awakening';
  v_full_name := coalesce(
    nullif(trim(v_awakening->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    split_part(coalesce(new.email, 'hunter'), '@', 1)
  );
  v_alias := nullif(trim(v_awakening->>'hunter_alias'), '');
  v_class := v_awakening->>'desired_class';
  if v_class not in ('FITNESS', 'STRENGTH_POWER', 'HYBRID') then
    v_class := null;
  end if;

  insert into public.profiles (
    id,
    role,
    full_name,
    hunter_alias,
    class_type,
    onboarding_status
  )
  values (
    new.id,
    'hunter', -- NEVER read role from client metadata
    v_full_name,
    v_alias,
    v_class,
    case when v_awakening is not null then 'pending' else 'none' end
  )
  on conflict (id) do nothing;

  if v_awakening is not null and v_class is not null then
    insert into public.onboarding_submissions (
      hunter_id,
      full_name,
      hunter_alias,
      email,
      phone_zalo,
      age,
      gender,
      height_cm,
      bodyweight_kg,
      desired_class,
      training_days_per_week,
      squat_1rm_kg,
      bench_1rm_kg,
      deadlift_1rm_kg,
      experience_level,
      goals_note,
      injury_history,
      status
    )
    values (
      new.id,
      v_full_name,
      v_alias,
      coalesce(new.email, v_awakening->>'email', ''),
      nullif(trim(v_awakening->>'phone_zalo'), ''),
      nullif(v_awakening->>'age', '')::integer,
      nullif(v_awakening->>'gender', ''),
      nullif(v_awakening->>'height_cm', '')::numeric,
      coalesce(nullif(v_awakening->>'bodyweight_kg', '')::numeric, 65),
      v_class,
      coalesce(nullif(v_awakening->>'training_days_per_week', '')::integer, 4),
      nullif(v_awakening->>'squat_1rm_kg', '')::numeric,
      nullif(v_awakening->>'bench_1rm_kg', '')::numeric,
      nullif(v_awakening->>'deadlift_1rm_kg', '')::numeric,
      coalesce(nullif(v_awakening->>'experience_level', ''), 'beginner'),
      nullif(trim(v_awakening->>'goals_note'), ''),
      nullif(trim(v_awakening->>'injury_history'), ''),
      'pending'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ==========================================
-- 4. ENABLE RLS & DEFINE POLICIES (ALL 14 TABLES)
-- ==========================================
alter table public.profiles enable row level security;
alter table public.onboarding_submissions enable row level security;
alter table public.program_cycles enable row level security;
alter table public.program_templates enable row level security;
alter table public.program_weeks enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.exercise_logs enable row level security;
alter table public.weekly_checkins enable row level security;
alter table public.progress_photos enable row level security;
alter table public.xp_ledger enable row level security;
alter table public.titles enable row level security;
alter table public.hunter_titles enable row level security;
alter table public.coach_internal_notes enable row level security;

-- profiles
create policy "profiles_select_self_or_coach" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_coach()));

create policy "profiles_update_self_or_head_coach" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select private.is_head_coach()))
  with check (id = (select auth.uid()) or (select private.is_head_coach()));

-- onboarding_submissions
create policy "onboarding_select_self_or_coach" on public.onboarding_submissions
  for select to authenticated
  using (hunter_id = (select auth.uid()) or (select private.is_coach()));

create policy "onboarding_insert_self" on public.onboarding_submissions
  for insert to authenticated
  with check (hunter_id = (select auth.uid()));

create policy "onboarding_update_head_coach" on public.onboarding_submissions
  for update to authenticated
  using ((select private.is_head_coach()))
  with check ((select private.is_head_coach()));

-- program_cycles
create policy "cycles_select_self_or_coach" on public.program_cycles
  for select to authenticated
  using (hunter_id = (select auth.uid()) or (select private.is_coach()));

create policy "cycles_insert_head_coach" on public.program_cycles
  for insert to authenticated
  with check ((select private.is_head_coach()));

create policy "cycles_update_head_coach" on public.program_cycles
  for update to authenticated
  using ((select private.is_head_coach()))
  with check ((select private.is_head_coach()));

create policy "cycles_delete_head_coach" on public.program_cycles
  for delete to authenticated
  using ((select private.is_head_coach()));

-- program_templates
create policy "templates_select_coach" on public.program_templates
  for select to authenticated
  using ((select private.is_coach()));

create policy "templates_insert_head_coach" on public.program_templates
  for insert to authenticated
  with check ((select private.is_head_coach()));

create policy "templates_update_head_coach" on public.program_templates
  for update to authenticated
  using ((select private.is_head_coach()))
  with check ((select private.is_head_coach()));

create policy "templates_delete_head_coach" on public.program_templates
  for delete to authenticated
  using ((select private.is_head_coach()));

-- program_weeks (Hunter sees published/completed; Coach sees all)
create policy "weeks_select_published_or_coach" on public.program_weeks
  for select to authenticated
  using (
    (select private.is_coach())
    or (
      status in ('published', 'completed')
      and exists (
        select 1 from public.program_cycles c
        where c.id = cycle_id and c.hunter_id = (select auth.uid())
      )
    )
  );

create policy "weeks_insert_head_coach" on public.program_weeks
  for insert to authenticated
  with check ((select private.is_head_coach()));

create policy "weeks_update_head_coach" on public.program_weeks
  for update to authenticated
  using ((select private.is_head_coach()))
  with check ((select private.is_head_coach()));

create policy "weeks_delete_head_coach" on public.program_weeks
  for delete to authenticated
  using ((select private.is_head_coach()));

-- workouts
create policy "workouts_select_published_or_coach" on public.workouts
  for select to authenticated
  using (
    (select private.is_coach())
    or exists (
      select 1
      from public.program_weeks w
      join public.program_cycles c on c.id = w.cycle_id
      where w.id = program_week_id
        and c.hunter_id = (select auth.uid())
        and w.status in ('published', 'completed')
    )
  );

create policy "workouts_insert_head_coach" on public.workouts
  for insert to authenticated
  with check ((select private.is_head_coach()));

create policy "workouts_update_head_coach" on public.workouts
  for update to authenticated
  using ((select private.is_head_coach()))
  with check ((select private.is_head_coach()));

create policy "workouts_delete_head_coach" on public.workouts
  for delete to authenticated
  using ((select private.is_head_coach()));

-- workout_exercises
create policy "exercises_select_published_or_coach" on public.workout_exercises
  for select to authenticated
  using (
    (select private.is_coach())
    or exists (
      select 1
      from public.workouts wk
      join public.program_weeks w on w.id = wk.program_week_id
      join public.program_cycles c on c.id = w.cycle_id
      where wk.id = workout_id
        and c.hunter_id = (select auth.uid())
        and w.status in ('published', 'completed')
    )
  );

create policy "exercises_insert_head_coach" on public.workout_exercises
  for insert to authenticated
  with check ((select private.is_head_coach()));

create policy "exercises_update_head_coach" on public.workout_exercises
  for update to authenticated
  using ((select private.is_head_coach()))
  with check ((select private.is_head_coach()));

create policy "exercises_delete_head_coach" on public.workout_exercises
  for delete to authenticated
  using ((select private.is_head_coach()));

-- exercise_logs
create policy "logs_select_self_or_coach" on public.exercise_logs
  for select to authenticated
  using (hunter_id = (select auth.uid()) or (select private.is_coach()));

create policy "logs_insert_self" on public.exercise_logs
  for insert to authenticated
  with check (
    hunter_id = (select auth.uid())
    and exists (
      select 1
      from public.workout_exercises we
      join public.workouts wk on wk.id = we.workout_id
      join public.program_weeks w on w.id = wk.program_week_id
      join public.program_cycles c on c.id = w.cycle_id
      where we.id = workout_exercise_id
        and c.hunter_id = (select auth.uid())
        and w.status in ('published', 'completed')
    )
  );

create policy "logs_update_self" on public.exercise_logs
  for update to authenticated
  using (hunter_id = (select auth.uid()))
  with check (hunter_id = (select auth.uid()));

create policy "logs_delete_self_or_head_coach" on public.exercise_logs
  for delete to authenticated
  using (hunter_id = (select auth.uid()) or (select private.is_head_coach()));

-- weekly_checkins
create policy "checkins_select_self_or_coach" on public.weekly_checkins
  for select to authenticated
  using (hunter_id = (select auth.uid()) or (select private.is_coach()));

create policy "checkins_insert_self" on public.weekly_checkins
  for insert to authenticated
  with check (
    hunter_id = (select auth.uid())
    and exists (
      select 1 from public.program_cycles c
      where c.id = cycle_id and c.hunter_id = (select auth.uid())
    )
  );

create policy "checkins_update_self" on public.weekly_checkins
  for update to authenticated
  using (hunter_id = (select auth.uid()))
  with check (hunter_id = (select auth.uid()));

-- progress_photos
create policy "photos_select_self_or_coach" on public.progress_photos
  for select to authenticated
  using (hunter_id = (select auth.uid()) or (select private.is_coach()));

create policy "photos_insert_self" on public.progress_photos
  for insert to authenticated
  with check (
    hunter_id = (select auth.uid())
    and exists (
      select 1 from public.program_cycles c
      where c.id = cycle_id and c.hunter_id = (select auth.uid())
    )
  );

create policy "photos_update_self" on public.progress_photos
  for update to authenticated
  using (hunter_id = (select auth.uid()))
  with check (hunter_id = (select auth.uid()));

-- xp_ledger (read-only for owner & coach; written via trusted RPCs)
create policy "xp_ledger_select_self_or_coach" on public.xp_ledger
  for select to authenticated
  using (hunter_id = (select auth.uid()) or (select private.is_coach()));

-- titles
create policy "titles_select_authenticated" on public.titles
  for select to authenticated
  using (true);

create policy "titles_insert_head_coach" on public.titles
  for insert to authenticated
  with check ((select private.is_head_coach()));

create policy "titles_update_head_coach" on public.titles
  for update to authenticated
  using ((select private.is_head_coach()))
  with check ((select private.is_head_coach()));

create policy "titles_delete_head_coach" on public.titles
  for delete to authenticated
  using ((select private.is_head_coach()));

-- hunter_titles
create policy "hunter_titles_select_self_or_coach" on public.hunter_titles
  for select to authenticated
  using (hunter_id = (select auth.uid()) or (select private.is_coach()));

-- coach_internal_notes (head_coach + assistant_coach)
create policy "notes_select_coach" on public.coach_internal_notes
  for select to authenticated
  using ((select private.is_coach()));

create policy "notes_insert_coach" on public.coach_internal_notes
  for insert to authenticated
  with check ((select private.is_coach()) and author_id = (select auth.uid()));

create policy "notes_update_author_or_head_coach" on public.coach_internal_notes
  for update to authenticated
  using ((select private.is_head_coach()) or author_id = (select auth.uid()))
  with check ((select private.is_head_coach()) or author_id = (select auth.uid()));

create policy "notes_delete_head_coach" on public.coach_internal_notes
  for delete to authenticated
  using ((select private.is_head_coach()));

-- ==========================================
-- 5. STORAGE BUCKET (PRIVATE progress-photos)
-- ==========================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'progress-photos',
  'progress-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

create policy "progress_photos_select_owner_or_coach"
on storage.objects for select to authenticated
using (
  bucket_id = 'progress-photos'
  and (
    (storage.foldername(name))[1] = (select auth.uid()::text)
    or (select private.is_coach())
  )
);

create policy "progress_photos_insert_owner"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'progress-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy "progress_photos_update_owner"
on storage.objects for update to authenticated
using (
  bucket_id = 'progress-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
)
with check (
  bucket_id = 'progress-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy "progress_photos_delete_owner"
on storage.objects for delete to authenticated
using (
  bucket_id = 'progress-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

-- ==========================================
-- 6. TRUSTED PUBLIC RPCs (GAMIFICATION, CHECKIN, LEADERBOARD, COACH APPROVAL)
-- ==========================================

-- A. Safe Seasonal Leaderboard (never exposes private full_name when is_leaderboard_public = false)
create or replace function public.get_leaderboard(p_month text default null)
returns table (
  rank_position bigint,
  is_self boolean,
  display_name text,
  class_type text,
  current_level integer,
  current_rank text,
  month_xp integer,
  total_xp integer,
  streak_weeks integer,
  active_title text,
  total_hunters bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_month text := coalesce(nullif(p_month, ''), to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM'));
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  return query
  with month_scores as (
    select
      l.hunter_id,
      greatest(0, coalesce(sum(l.xp_delta), 0))::integer as m_xp
    from public.xp_ledger l
    where l.season_month = v_month
    group by l.hunter_id
  ),
  ranked as (
    select
      p.id,
      (p.id = v_uid) as is_self,
      case
        when p.is_leaderboard_public then coalesce(nullif(trim(p.hunter_alias), ''), nullif(trim(p.full_name), ''), 'Hunter')
        else 'Hunter #' || upper(substr(replace(p.id::text, '-', ''), 1, 4))
      end as display_name,
      p.class_type,
      p.current_level,
      p.current_rank,
      coalesce(ms.m_xp, 0) as month_xp,
      p.current_xp as total_xp,
      p.streak_weeks,
      p.active_title
    from public.profiles p
    left join month_scores ms on ms.hunter_id = p.id
    where p.role = 'hunter' and p.onboarding_status = 'approved'
  )
  select
    row_number() over (order by r.month_xp desc, r.total_xp desc, r.current_level desc, r.id) as rank_position,
    r.is_self,
    r.display_name,
    r.class_type,
    r.current_level,
    r.current_rank,
    r.month_xp,
    r.total_xp,
    r.streak_weeks,
    r.active_title,
    count(*) over () as total_hunters
  from ranked r
  order by rank_position;
end;
$$;

revoke execute on function public.get_leaderboard(text) from public, anon;
grant execute on function public.get_leaderboard(text) to authenticated;

-- B. Record Exercise Set + e1RM + PR detection + Idempotent XP
create or replace function public.record_exercise_set(
  p_workout_exercise_id uuid,
  p_set_number integer,
  p_weight numeric,
  p_reps integer,
  p_rir_rpe numeric default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_exercise_name text;
  v_e1rm numeric(6,2);
  v_prev_best numeric(6,2);
  v_is_pr boolean := false;
  v_xp_gained integer := 0;
  v_pr_count integer := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select we.exercise_name
  into v_exercise_name
  from public.workout_exercises we
  join public.workouts wk on wk.id = we.workout_id
  join public.program_weeks pw on pw.id = wk.program_week_id
  join public.program_cycles pc on pc.id = pw.cycle_id
  where we.id = p_workout_exercise_id
    and pc.hunter_id = v_uid
    and pw.status in ('published', 'completed');

  if v_exercise_name is null then
    raise exception 'Quest exercise not accessible' using errcode = '42501';
  end if;

  if p_reps <= 0 or p_weight <= 0 then
    v_e1rm := 0;
  elsif p_reps = 1 then
    v_e1rm := round(p_weight, 2);
  else
    v_e1rm := round(p_weight * (1.0 + p_reps::numeric / 30.0), 2);
  end if;

  select coalesce(max(el.e1rm), 0)
  into v_prev_best
  from public.exercise_logs el
  join public.workout_exercises we on we.id = el.workout_exercise_id
  where el.hunter_id = v_uid
    and lower(we.exercise_name) = lower(v_exercise_name)
    and not (el.workout_exercise_id = p_workout_exercise_id and el.set_number = p_set_number);

  if v_e1rm > 0 and v_prev_best > 0 and v_e1rm > v_prev_best then
    v_is_pr := true;
  end if;

  insert into public.exercise_logs (
    workout_exercise_id, hunter_id, set_number, actual_weight, actual_reps, actual_rir_rpe, e1rm, is_pr
  )
  values (
    p_workout_exercise_id, v_uid, p_set_number, p_weight, p_reps, p_rir_rpe, v_e1rm, v_is_pr
  )
  on conflict (workout_exercise_id, hunter_id, set_number) do update
  set actual_weight = excluded.actual_weight,
      actual_reps = excluded.actual_reps,
      actual_rir_rpe = excluded.actual_rir_rpe,
      e1rm = excluded.e1rm,
      is_pr = excluded.is_pr,
      created_at = now();

  v_xp_gained := v_xp_gained + private.award_xp(
    v_uid,
    'set_log',
    p_workout_exercise_id::text || ':s' || p_set_number::text,
    10,
    'Hoàn thành Set ' || p_set_number || ' - ' || v_exercise_name
  );

  if v_is_pr then
    v_xp_gained := v_xp_gained + private.award_xp(
      v_uid,
      'pr_bonus',
      p_workout_exercise_id::text || ':s' || p_set_number::text,
      25,
      'Phá kỷ lục cá nhân (PR): ' || v_exercise_name || ' (' || v_e1rm || 'kg e1RM)'
    );

    select count(*) into v_pr_count
    from public.exercise_logs
    where hunter_id = v_uid and is_pr = true;

    if v_pr_count >= 3 then
      perform private.unlock_title(v_uid, 'LIMIT_BREAKER');
    end if;
  end if;

  return jsonb_build_object(
    'e1rm', v_e1rm,
    'is_pr', v_is_pr,
    'xp_gained', v_xp_gained
  );
end;
$$;

revoke execute on function public.record_exercise_set(uuid, integer, numeric, integer, numeric) from public, anon;
grant execute on function public.record_exercise_set(uuid, integer, numeric, integer, numeric) to authenticated;

-- C. Complete Workout Quest
create or replace function public.complete_workout_quest(p_workout_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_week_id uuid;
  v_cycle_id uuid;
  v_week_num integer;
  v_title text;
  v_incomplete integer;
  v_xp_gained integer := 0;
  v_new_streak integer;
  v_completed_weeks integer;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select wk.program_week_id, pw.cycle_id, pw.week_number, wk.title
  into v_week_id, v_cycle_id, v_week_num, v_title
  from public.workouts wk
  join public.program_weeks pw on pw.id = wk.program_week_id
  join public.program_cycles pc on pc.id = pw.cycle_id
  where wk.id = p_workout_id
    and pc.hunter_id = v_uid
    and pw.status in ('published', 'completed');

  if v_week_id is null then
    raise exception 'Workout not found or locked' using errcode = '42501';
  end if;

  update public.workouts
  set is_completed = true,
      completed_at = coalesce(completed_at, now())
  where id = p_workout_id;

  v_xp_gained := private.award_xp(
    v_uid,
    'workout_complete',
    p_workout_id::text,
    40,
    'Hoàn thành Nhiệm Vụ: ' || v_title
  );

  select count(*) into v_incomplete
  from public.workouts
  where program_week_id = v_week_id and is_completed = false;

  if v_incomplete = 0 then
    update public.program_weeks
    set status = 'completed',
        completed_at = coalesce(completed_at, now())
    where id = v_week_id and status = 'published';

    if found then
      perform set_config('app.trusted_rpc', 'true', true);
      update public.profiles
      set streak_weeks = case when is_in_penalty_zone then streak_weeks else streak_weeks + 1 end,
          updated_at = now()
      where id = v_uid
      returning streak_weeks into v_new_streak;

      v_xp_gained := v_xp_gained + private.award_xp(
        v_uid,
        'streak_bonus',
        v_week_id::text,
        50,
        'Hoàn tất toàn bộ Tuần ' || v_week_num
      );

      if v_new_streak >= 4 then
        perform private.unlock_title(v_uid, 'DISCIPLINE_WARRIOR');
      end if;

      select count(*) into v_completed_weeks
      from public.program_weeks
      where cycle_id = v_cycle_id and status = 'completed';

      if v_completed_weeks >= 16 then
        perform private.unlock_title(v_uid, 'IRON_WILL');
      end if;
    end if;
  end if;

  return jsonb_build_object(
    'workout_completed', true,
    'week_completed', v_incomplete = 0,
    'xp_gained', v_xp_gained
  );
end;
$$;

revoke execute on function public.complete_workout_quest(uuid) from public, anon;
grant execute on function public.complete_workout_quest(uuid) to authenticated;

-- D. Submit Weekly Check-in (Overall Health -> VIT + Penalty recovery)
create or replace function public.submit_weekly_checkin(
  p_cycle_id uuid,
  p_week_number integer,
  p_sleep integer,
  p_stress integer,
  p_fatigue integer,
  p_soreness integer,
  p_bodyweight numeric,
  p_notes text default null,
  p_is_late boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_owner uuid;
  v_health numeric(5,1);
  v_checkin_id uuid;
  v_xp_gained integer := 0;
  v_was_penalty boolean := false;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select hunter_id into v_owner
  from public.program_cycles
  where id = p_cycle_id;

  if v_owner is distinct from v_uid then
    raise exception 'Forbidden cycle check-in' using errcode = '42501';
  end if;

  v_health := round(((p_sleep + p_stress + p_fatigue + p_soreness)::numeric / 40.0) * 100.0, 1);

  insert into public.weekly_checkins (
    hunter_id, cycle_id, week_number,
    sleep_score, stress_score, fatigue_score, soreness_score,
    overall_health_score, bodyweight_kg, notes, is_late
  )
  values (
    v_uid, p_cycle_id, p_week_number,
    p_sleep, p_stress, p_fatigue, p_soreness,
    v_health, p_bodyweight, nullif(trim(p_notes), ''), p_is_late
  )
  on conflict (cycle_id, week_number) do update
  set sleep_score = excluded.sleep_score,
      stress_score = excluded.stress_score,
      fatigue_score = excluded.fatigue_score,
      soreness_score = excluded.soreness_score,
      overall_health_score = excluded.overall_health_score,
      bodyweight_kg = excluded.bodyweight_kg,
      notes = excluded.notes,
      is_late = excluded.is_late,
      submitted_at = now()
  returning id into v_checkin_id;

  v_xp_gained := private.award_xp(
    v_uid,
    'weekly_checkin',
    v_checkin_id::text,
    case when p_is_late then 20 else 40 end,
    'Check-in Tuần ' || p_week_number || ' (VIT ' || v_health || ')'
  );

  select is_in_penalty_zone into v_was_penalty from public.profiles where id = v_uid;

  if p_is_late then
    perform set_config('app.trusted_rpc', 'true', true);
    update public.profiles
    set is_in_penalty_zone = true,
        penalty_reason = 'Check-in Tuần ' || p_week_number || ' trễ hạn — chờ Coach xác nhận khôi phục.',
        updated_at = now()
    where id = v_uid;
  elsif v_was_penalty then
    perform set_config('app.trusted_rpc', 'true', true);
    update public.profiles
    set is_in_penalty_zone = false,
        penalty_reason = null,
        updated_at = now()
    where id = v_uid;

    v_xp_gained := v_xp_gained + private.award_xp(
      v_uid,
      'penalty_recovery',
      v_checkin_id::text,
      20,
      'Khôi phục trạng thái sau Khu Vực Phạt (Tuần ' || p_week_number || ')'
    );
    perform private.unlock_title(v_uid, 'PENALTY_SURVIVOR');
  end if;

  return jsonb_build_object(
    'checkin_id', v_checkin_id,
    'overall_health_score', v_health,
    'xp_gained', v_xp_gained
  );
end;
$$;

revoke execute on function public.submit_weekly_checkin(uuid, integer, integer, integer, integer, integer, numeric, text, boolean) from public, anon;
grant execute on function public.submit_weekly_checkin(uuid, integer, integer, integer, integer, integer, numeric, text, boolean) to authenticated;

-- E. Record Bi-weekly Progress Photos (even weeks)
create or replace function public.record_progress_photos(
  p_cycle_id uuid,
  p_week_number integer,
  p_front_path text default null,
  p_side_path text default null,
  p_back_path text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_owner uuid;
  v_photo_id uuid;
  v_xp_gained integer := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select hunter_id into v_owner from public.program_cycles where id = p_cycle_id;
  if v_owner is distinct from v_uid then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  insert into public.progress_photos (hunter_id, cycle_id, week_number, front_path, side_path, back_path)
  values (v_uid, p_cycle_id, p_week_number, p_front_path, p_side_path, p_back_path)
  on conflict (cycle_id, week_number) do update
  set front_path = coalesce(excluded.front_path, public.progress_photos.front_path),
      side_path = coalesce(excluded.side_path, public.progress_photos.side_path),
      back_path = coalesce(excluded.back_path, public.progress_photos.back_path),
      uploaded_at = now()
  returning id into v_photo_id;

  v_xp_gained := private.award_xp(
    v_uid,
    'progress_photos',
    v_photo_id::text,
    50,
    'Side Quest: Ảnh tiến độ Tuần ' || p_week_number
  );

  return jsonb_build_object('photo_id', v_photo_id, 'xp_gained', v_xp_gained);
end;
$$;

revoke execute on function public.record_progress_photos(uuid, integer, text, text, text) from public, anon;
grant execute on function public.record_progress_photos(uuid, integer, text, text, text) to authenticated;

-- F. Head Coach Approves Awakening & Generates 16-Week Macro Skeleton + Week 1 Draft
create or replace function public.coach_approve_awakening(
  p_submission_id uuid,
  p_class_type text default null,
  p_start_date date default current_date
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_coach_id uuid := (select auth.uid());
  v_sub public.onboarding_submissions%rowtype;
  v_final_class text;
  v_skeleton jsonb;
  v_cycle_id uuid;
  v_week1_id uuid;
  v_phase1 text;
  v_tpl public.program_templates%rowtype;
  v_day jsonb;
  v_ex jsonb;
  v_workout_id uuid;
  v_item jsonb;
begin
  if not private.is_head_coach() then
    raise exception 'Head Coach privilege required' using errcode = '42501';
  end if;

  select * into v_sub from public.onboarding_submissions where id = p_submission_id;
  if not found then
    raise exception 'Onboarding submission not found';
  end if;

  v_final_class := coalesce(nullif(p_class_type, ''), v_sub.desired_class);
  v_skeleton := private.build_macro_skeleton(v_final_class);
  v_phase1 := v_skeleton->0->>'phase_name';

  update public.onboarding_submissions
  set status = 'approved',
      reviewed_by = v_coach_id,
      reviewed_at = now()
  where id = p_submission_id;

  -- Archive any prior active cycles for this hunter
  update public.program_cycles
  set status = 'archived'
  where hunter_id = v_sub.hunter_id and status = 'active';

  insert into public.program_cycles (hunter_id, class_type, start_date, status, macro_structure_json, created_by)
  values (v_sub.hunter_id, v_final_class, p_start_date, 'active', v_skeleton, v_coach_id)
  returning id into v_cycle_id;

  for v_item in select * from jsonb_array_elements(v_skeleton) loop
    insert into public.program_weeks (cycle_id, week_number, phase_name, status)
    values (
      v_cycle_id,
      (v_item->>'week_number')::integer,
      v_item->>'phase_name',
      case when (v_item->>'week_number')::integer = 1 then 'draft' else 'locked' end
    );
  end loop;

  select id into v_week1_id
  from public.program_weeks
  where cycle_id = v_cycle_id and week_number = 1;

  -- Clone matching template for Week 1 draft if available
  select * into v_tpl
  from public.program_templates
  where class_type = v_final_class
    and phase_name = v_phase1
  order by abs(days_per_week - v_sub.training_days_per_week) asc, created_at asc
  limit 1;

  if found and jsonb_array_length(v_tpl.template_days_json) > 0 then
    for v_day in select * from jsonb_array_elements(v_tpl.template_days_json) loop
      insert into public.workouts (program_week_id, day_index, title)
      values (
        v_week1_id,
        coalesce((v_day->>'day_index')::integer, 1),
        coalesce(v_day->>'title', 'Day ' || coalesce(v_day->>'day_index', '1'))
      )
      returning id into v_workout_id;

      for v_ex in select * from jsonb_array_elements(coalesce(v_day->'exercises', '[]'::jsonb)) loop
        insert into public.workout_exercises (
          workout_id, order_index, exercise_name, is_main_quest, metric_type,
          target_sets, target_reps, target_intensity, target_weight, coach_cue
        )
        values (
          v_workout_id,
          coalesce((v_ex->>'order_index')::integer, 1),
          coalesce(v_ex->>'exercise_name', 'Main Lift'),
          coalesce((v_ex->>'is_main_quest')::boolean, false),
          coalesce(v_ex->>'metric_type', case when v_final_class = 'STRENGTH_POWER' then 'RPE_PCT' else 'RIR' end),
          coalesce((v_ex->>'target_sets')::integer, 3),
          coalesce(v_ex->>'target_reps', '8-10'),
          v_ex->>'target_intensity',
          nullif(v_ex->>'target_weight', '')::numeric,
          v_ex->>'coach_cue'
        );
      end loop;
    end loop;
  end if;

  perform set_config('app.trusted_rpc', 'true', true);
  update public.profiles
  set onboarding_status = 'approved',
      class_type = v_final_class,
      full_name = v_sub.full_name,
      hunter_alias = coalesce(v_sub.hunter_alias, hunter_alias),
      updated_at = now()
  where id = v_sub.hunter_id;

  perform private.unlock_title(v_sub.hunter_id, 'AWAKENED');
  perform private.award_xp(
    v_sub.hunter_id,
    'awakening_bonus',
    p_submission_id::text,
    50,
    'Nghi thức Thức Tỉnh thành công — Class ' || v_final_class
  );

  return jsonb_build_object(
    'cycle_id', v_cycle_id,
    'week1_id', v_week1_id,
    'class_type', v_final_class
  );
end;
$$;

revoke execute on function public.coach_approve_awakening(uuid, text, date) from public, anon;
grant execute on function public.coach_approve_awakening(uuid, text, date) to authenticated;

-- G. Coach Penalty Zone toggle (trigger or clear)
create or replace function public.coach_set_penalty_zone(
  p_hunter_id uuid,
  p_enable boolean,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_head_coach() then
    raise exception 'Head Coach privilege required' using errcode = '42501';
  end if;

  perform set_config('app.trusted_rpc', 'true', true);
  update public.profiles
  set is_in_penalty_zone = p_enable,
      penalty_reason = case when p_enable then coalesce(nullif(trim(p_reason), ''), 'Bỏ tập hoặc trễ check-in tuần chưa báo Coach.') else null end,
      updated_at = now()
  where id = p_hunter_id;

  if not p_enable then
    perform private.unlock_title(p_hunter_id, 'PENALTY_SURVIVOR');
  end if;

  return jsonb_build_object('hunter_id', p_hunter_id, 'is_in_penalty_zone', p_enable);
end;
$$;

revoke execute on function public.coach_set_penalty_zone(uuid, boolean, text) from public, anon;
grant execute on function public.coach_set_penalty_zone(uuid, boolean, text) to authenticated;
