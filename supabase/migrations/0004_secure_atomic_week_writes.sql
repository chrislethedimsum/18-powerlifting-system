-- Protect system fields and make coach week writes atomic.
begin;

create or replace function private.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- current_user is the function owner inside SECURITY DEFINER functions.
  -- Only a direct admin session without a user JWT may bypass the guard.
  if current_setting('app.trusted_rpc', true) = 'true'
     or ((select auth.uid()) is null and session_user in ('postgres', 'supabase_admin'))
     or private.is_head_coach() then
    new.updated_at := now();
    return new;
  end if;

  if (to_jsonb(new) - array['full_name', 'hunter_alias', 'is_leaderboard_public', 'avatar_url', 'updated_at'])
     is distinct from
     (to_jsonb(old) - array['full_name', 'hunter_alias', 'is_leaderboard_public', 'avatar_url', 'updated_at']) then
    raise exception 'Permission denied: protected system fields cannot be modified directly'
      using errcode = '42501';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

-- Internal writers are callable only by their owning trusted functions.
revoke execute on function private.award_xp(uuid, text, text, integer, text) from public, anon, authenticated;
revoke execute on function private.unlock_title(uuid, text) from public, anon, authenticated;

-- Allow two existing days to exchange positions within one transaction.
alter table public.workouts drop constraint workouts_program_week_id_day_index_key;
alter table public.workouts add constraint workouts_program_week_id_day_index_key
  unique (program_week_id, day_index) deferrable initially immediate;

create or replace function public.coach_save_program_week(
  p_week_id uuid,
  p_days jsonb,
  p_coach_note text default null,
  p_publish boolean default false,
  p_replace boolean default false,
  p_system_suggestion jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_week public.program_weeks%rowtype;
  v_day jsonb;
  v_ex jsonb;
  v_workout_id uuid;
  v_exercise_id uuid;
  v_kept_workouts uuid[] := '{}';
  v_kept_exercises uuid[];
  v_order integer;
  v_days jsonb;
begin
  if not private.is_head_coach() then
    raise exception 'Head Coach privilege required' using errcode = '42501';
  end if;

  -- Serialize coach writes for this week before locking its children.
  perform pg_advisory_xact_lock(hashtextextended(p_week_id::text, 0));
  select * into v_week from public.program_weeks where id = p_week_id;
  if not found then
    raise exception 'Program week not found' using errcode = 'P0002';
  end if;

  if p_days is null or jsonb_typeof(p_days) <> 'array' then
    raise exception 'Days must be an array' using errcode = '22023';
  end if;
  if jsonb_array_length(p_days) > 7 then
    raise exception 'A week cannot have more than seven days' using errcode = '22023';
  end if;
  if (p_publish or p_replace) and jsonb_array_length(p_days) = 0 then
    raise exception 'Không có giáo án để tạo hoặc xuất bản' using errcode = '22023';
  end if;

  for v_day in select value from jsonb_array_elements(p_days) loop
    if jsonb_typeof(v_day) is distinct from 'object'
       or jsonb_typeof(v_day->'exercises') is distinct from 'array'
       or nullif(btrim(v_day->>'title'), '') is null then
      raise exception 'Invalid training day' using errcode = '22023';
    end if;
    if (p_publish or p_replace) and jsonb_array_length(v_day->'exercises') = 0 then
      raise exception 'Ngày tập cần có bài tập trước khi tạo hoặc xuất bản' using errcode = '22023';
    end if;
  end loop;

  if (select count(distinct (d->>'day_index')::integer) from jsonb_array_elements(p_days) d)
     <> jsonb_array_length(p_days) then
    raise exception 'Ngày tập bị trùng hoặc thiếu thứ tự' using errcode = '22023';
  end if;

  -- Lock children before checking history so concurrent log inserts cannot
  -- commit between the history check and a cascading delete.
  perform 1 from public.workouts where program_week_id = p_week_id order by id for update;
  perform 1 from public.workout_exercises we
    join public.workouts wk on wk.id = we.workout_id
    where wk.program_week_id = p_week_id order by we.id for update of we;
  -- Workout completion also locks a workout before its week. Keep that order
  -- to avoid a deadlock when a Hunter finishes while a Coach saves.
  select * into v_week from public.program_weeks where id = p_week_id for update;
  if not found then
    raise exception 'Program week not found' using errcode = 'P0002';
  end if;

  if p_replace then
    if v_week.status not in ('locked', 'draft')
       or exists (
         select 1 from public.workouts wk
         where wk.program_week_id = p_week_id
           and (wk.is_completed or wk.completed_at is not null)
       )
       or exists (
         select 1 from public.exercise_logs el
         join public.workout_exercises we on we.id = el.workout_exercise_id
         join public.workouts wk on wk.id = we.workout_id
         where wk.program_week_id = p_week_id
       ) then
      raise exception 'Chỉ được tạo lại tuần nháp chưa có lịch sử tập. Hãy sửa trực tiếp giáo án hiện tại.'
        using errcode = '55000';
    end if;
    delete from public.workouts where program_week_id = p_week_id;
  end if;

  set constraints public.workouts_program_week_id_day_index_key deferred;

  for v_day in select value from jsonb_array_elements(p_days) loop
    v_workout_id := nullif(v_day->>'id', '')::uuid;
    if v_workout_id = any(v_kept_workouts) then
      raise exception 'Ngày tập bị trùng' using errcode = '22023';
    end if;

    if v_workout_id is not null then
      update public.workouts
      set day_index = (v_day->>'day_index')::integer, title = btrim(v_day->>'title')
      where id = v_workout_id and program_week_id = p_week_id
      returning id into v_workout_id;
      if not found then
        raise exception 'Giáo án đã thay đổi. Hãy tải lại trang trước khi lưu.' using errcode = '55000';
      end if;
    else
      insert into public.workouts (program_week_id, day_index, title)
      values (p_week_id, (v_day->>'day_index')::integer, btrim(v_day->>'title'))
      returning id into v_workout_id;
    end if;
    v_kept_workouts := array_append(v_kept_workouts, v_workout_id);
    v_kept_exercises := '{}';
    v_order := 0;

    for v_ex in select value from jsonb_array_elements(v_day->'exercises') loop
      if jsonb_typeof(v_ex) is distinct from 'object'
         or nullif(btrim(v_ex->>'exercise_name'), '') is null
         or nullif(btrim(v_ex->>'target_reps'), '') is null then
        raise exception 'Invalid exercise' using errcode = '22023';
      end if;
      v_order := v_order + 1;
      v_exercise_id := nullif(v_ex->>'id', '')::uuid;
      if v_exercise_id = any(v_kept_exercises) then
        raise exception 'Bài tập bị trùng' using errcode = '22023';
      end if;

      if v_exercise_id is not null then
        update public.workout_exercises set
          order_index = v_order,
          exercise_name = btrim(v_ex->>'exercise_name'),
          is_main_quest = (v_ex->>'is_main_quest')::boolean,
          metric_type = v_ex->>'metric_type',
          target_sets = (v_ex->>'target_sets')::integer,
          target_reps = btrim(v_ex->>'target_reps'),
          target_intensity = nullif(btrim(v_ex->>'target_intensity'), ''),
          target_weight = (v_ex->>'target_weight')::numeric,
          coach_cue = nullif(btrim(v_ex->>'coach_cue'), '')
        where id = v_exercise_id and workout_id = v_workout_id
        returning id into v_exercise_id;
        if not found then
          raise exception 'Bài tập đã thay đổi. Hãy tải lại trang trước khi lưu.' using errcode = '55000';
        end if;
      else
        insert into public.workout_exercises (
          workout_id, order_index, exercise_name, is_main_quest, metric_type,
          target_sets, target_reps, target_intensity, target_weight, coach_cue
        ) values (
          v_workout_id, v_order, btrim(v_ex->>'exercise_name'),
          (v_ex->>'is_main_quest')::boolean, v_ex->>'metric_type',
          (v_ex->>'target_sets')::integer, btrim(v_ex->>'target_reps'),
          nullif(btrim(v_ex->>'target_intensity'), ''),
          (v_ex->>'target_weight')::numeric, nullif(btrim(v_ex->>'coach_cue'), '')
        ) returning id into v_exercise_id;
      end if;
      v_kept_exercises := array_append(v_kept_exercises, v_exercise_id);
    end loop;

    if exists (
      select 1 from public.workout_exercises we
      join public.exercise_logs el on el.workout_exercise_id = we.id
      where we.workout_id = v_workout_id and not (we.id = any(v_kept_exercises))
    ) then
      raise exception 'Không thể xóa bài tập đã có log tập.' using errcode = '55000';
    end if;
    delete from public.workout_exercises
    where workout_id = v_workout_id and not (id = any(v_kept_exercises));
  end loop;

  if exists (
    select 1 from public.workouts wk
    where wk.program_week_id = p_week_id and not (wk.id = any(v_kept_workouts))
      and (wk.is_completed or wk.completed_at is not null or exists (
        select 1 from public.workout_exercises we
        join public.exercise_logs el on el.workout_exercise_id = we.id
        where we.workout_id = wk.id
      ))
  ) then
    raise exception 'Không thể xóa buổi tập đã hoàn thành hoặc đã có log tập.' using errcode = '55000';
  end if;
  delete from public.workouts
  where program_week_id = p_week_id and not (id = any(v_kept_workouts));

  set constraints public.workouts_program_week_id_day_index_key immediate;

  update public.program_weeks set
    coach_note = nullif(btrim(p_coach_note), ''),
    status = case
      when p_publish and status <> 'completed' then 'published'
      when status = 'locked' then 'draft'
      else status
    end,
    published_at = case when p_publish then coalesce(published_at, now()) else published_at end,
    system_suggestion_json = case when p_replace then p_system_suggestion else system_suggestion_json end
  where id = p_week_id returning * into v_week;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', wk.id, 'day_index', wk.day_index, 'title', wk.title, 'is_completed', wk.is_completed,
    'exercises', (
      select coalesce(jsonb_agg(to_jsonb(we) order by we.order_index), '[]'::jsonb)
      from public.workout_exercises we where we.workout_id = wk.id
    )
  ) order by wk.day_index), '[]'::jsonb) into v_days
  from public.workouts wk where wk.program_week_id = p_week_id;

  return jsonb_build_object(
    'weekId', p_week_id, 'status', v_week.status,
    'suggestion', v_week.system_suggestion_json, 'days', v_days
  );
end;
$$;

revoke execute on function public.coach_save_program_week(uuid, jsonb, text, boolean, boolean, jsonb) from public, anon;
grant execute on function public.coach_save_program_week(uuid, jsonb, text, boolean, boolean, jsonb) to authenticated;

commit;
