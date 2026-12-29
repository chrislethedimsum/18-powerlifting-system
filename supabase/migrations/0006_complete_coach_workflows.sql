-- Complete the RPCs called by the Coach UI and keep calculated data behind RPCs.
begin;

create or replace function public.coach_set_member_role(p_user_id uuid, p_role text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  if not private.is_head_coach() then
    raise exception 'Head Coach privilege required' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('assistant_coach', 'hunter') then
    raise exception 'Invalid member role' using errcode = '22023';
  end if;

  select role into v_role from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'Member not found' using errcode = 'P0002';
  end if;
  if v_role = 'head_coach' then
    raise exception 'Cannot change a Head Coach role through this action' using errcode = '42501';
  end if;

  update public.profiles set role = p_role where id = p_user_id;
  return jsonb_build_object('user_id', p_user_id, 'role', p_role);
end;
$$;

revoke execute on function public.coach_set_member_role(uuid, text) from public, anon;
grant execute on function public.coach_set_member_role(uuid, text) to authenticated;

create or replace function public.coach_reject_awakening(p_submission_id uuid, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sub public.onboarding_submissions%rowtype;
begin
  if not private.is_head_coach() then
    raise exception 'Head Coach privilege required' using errcode = '42501';
  end if;

  -- Use the same lock order as approval, including separate submissions for one Hunter.
  perform 1 from public.profiles where id = (
    select hunter_id from public.onboarding_submissions where id = p_submission_id
  ) for update;
  select * into v_sub from public.onboarding_submissions where id = p_submission_id for update;
  if not found then
    raise exception 'Onboarding submission not found' using errcode = 'P0002';
  end if;
  if v_sub.status <> 'pending' then
    raise exception 'Hồ sơ này đã được xử lý. Hãy tải lại trang.' using errcode = '55000';
  end if;

  update public.onboarding_submissions
  set status = 'rejected', reviewed_by = (select auth.uid()), reviewed_at = now(),
      coach_decision_note = nullif(btrim(p_note), '')
  where id = p_submission_id;
  update public.profiles set onboarding_status = 'rejected' where id = v_sub.hunter_id;
  return jsonb_build_object('submission_id', p_submission_id, 'status', 'rejected');
end;
$$;

revoke execute on function public.coach_reject_awakening(uuid, text) from public, anon;
grant execute on function public.coach_reject_awakening(uuid, text) to authenticated;

-- Direct writes could forge PRs/health scores or move a row to another Hunter's cycle.
-- The app writes these tables through SECURITY DEFINER RPCs or the signup trigger.
revoke insert, update, delete on public.onboarding_submissions, public.exercise_logs,
  public.weekly_checkins, public.progress_photos from public, anon, authenticated;

-- A repeated approval must not archive a working cycle and create another one.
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

  -- Serialize decisions for a Hunter before locking the individual submission.
  perform 1 from public.profiles where id = (
    select hunter_id from public.onboarding_submissions where id = p_submission_id
  ) for update;
  select * into v_sub from public.onboarding_submissions where id = p_submission_id for update;
  if not found then
    raise exception 'Onboarding submission not found' using errcode = 'P0002';
  end if;
  if v_sub.status <> 'pending' then
    raise exception 'Hồ sơ này đã được xử lý. Hãy tải lại trang.' using errcode = '55000';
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

commit;
