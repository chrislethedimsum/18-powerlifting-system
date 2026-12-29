create function pg_temp.id(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid;
$$;
create function pg_temp.assert_true(ok boolean, message text) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception 'Assertion failed: %', message; end if;
end;
$$;
create function pg_temp.assert_raises(command text, expected_state text) returns void language plpgsql as $$
declare actual_state text;
begin
  begin execute command; exception when others then actual_state := sqlstate; end;
  if actual_state is distinct from expected_state then
    raise exception 'Expected SQLSTATE %, got % for %', expected_state, coalesce(actual_state, 'success'), command;
  end if;
end;
$$;

insert into auth.users (id, email, raw_user_meta_data) values
  (pg_temp.id(101), 'new-hunter@example.test', '{"awakening":{"full_name":"New Hunter","desired_class":"FITNESS","bodyweight_kg":70}}'),
  (pg_temp.id(102), 'rejected-hunter@example.test', '{"awakening":{"full_name":"Rejected Hunter","desired_class":"FITNESS","bodyweight_kg":70}}');

begin;
set local role authenticated;
do $$
declare t text; p text;
begin
  perform set_config('request.jwt.claim.sub', pg_temp.id(2)::text, true);
  foreach t in array array['onboarding_submissions', 'exercise_logs', 'weekly_checkins', 'progress_photos'] loop
    foreach p in array array['insert', 'update', 'delete'] loop
      perform pg_temp.assert_true(not has_table_privilege('authenticated', 'public.' || t, p),
        'Direct ' || p || ' on ' || t || ' must be denied');
    end loop;
  end loop;
  perform pg_temp.assert_raises('update public.exercise_logs set is_pr = true', '42501');
  perform pg_temp.assert_raises('update public.weekly_checkins set overall_health_score = 100', '42501');
  perform pg_temp.assert_raises('select public.coach_set_member_role(pg_temp.id(2), ''assistant_coach'')', '42501');
  perform pg_temp.assert_raises('select public.coach_reject_awakening(pg_temp.id(99))', '42501');
  perform set_config('request.jwt.claim.sub', pg_temp.id(3)::text, true);
  perform pg_temp.assert_raises('select public.coach_set_member_role(pg_temp.id(2), ''assistant_coach'')', '42501');
  perform pg_temp.assert_raises('select public.coach_reject_awakening(pg_temp.id(99))', '42501');
  perform pg_temp.assert_true(not has_function_privilege('anon', 'public.coach_set_member_role(uuid,text)', 'execute'),
    'Anonymous role changes denied');
  perform pg_temp.assert_true(not has_function_privilege('anon', 'public.coach_reject_awakening(uuid,text)', 'execute'),
    'Anonymous rejection denied');
end;
$$;
rollback;
select 'PASS: Calculated records require RPCs; Hunters, Assistants and anonymous users cannot administer members' as result;

begin;
set local role authenticated;
do $$
begin
  perform set_config('request.jwt.claim.sub', pg_temp.id(1)::text, true);
  perform public.coach_set_member_role(pg_temp.id(101), 'assistant_coach');
  perform pg_temp.assert_true((select role = 'assistant_coach' from public.profiles where id = pg_temp.id(101)),
    'Head Coach can grant Assistant');
  perform public.coach_set_member_role(pg_temp.id(101), 'hunter');
  perform pg_temp.assert_true((select role = 'hunter' from public.profiles where id = pg_temp.id(101)),
    'Head Coach can revoke Assistant');
  perform pg_temp.assert_raises('select public.coach_set_member_role(pg_temp.id(101), ''head_coach'')', '22023');
  perform pg_temp.assert_raises('select public.coach_set_member_role(pg_temp.id(101), null)', '22023');
  perform pg_temp.assert_raises('select public.coach_set_member_role(pg_temp.id(1), ''hunter'')', '42501');
  perform pg_temp.assert_raises('select public.coach_set_member_role(pg_temp.id(999), ''hunter'')', 'P0002');
end;
$$;
rollback;
select 'PASS: Head Coach can grant/revoke Assistant without demoting a Head Coach or accepting invalid roles' as result;

begin;
set local role authenticated;
do $$
declare submission uuid; result jsonb; cycle uuid;
begin
  perform set_config('request.jwt.claim.sub', pg_temp.id(1)::text, true);
  select id into submission from public.onboarding_submissions where hunter_id = pg_temp.id(102);
  perform public.coach_reject_awakening(submission, '  Please update your details  ');
  perform pg_temp.assert_true((select status = 'rejected' and reviewed_by = pg_temp.id(1)
    and reviewed_at is not null and coach_decision_note = 'Please update your details'
    from public.onboarding_submissions where id = submission), 'Rejection records reviewer, time and note');
  perform pg_temp.assert_true((select onboarding_status = 'rejected' from public.profiles where id = pg_temp.id(102)),
    'Rejection updates profile');
  perform pg_temp.assert_raises(format('select public.coach_reject_awakening(%L)', submission), '55000');
  perform pg_temp.assert_raises(format('select public.coach_approve_awakening(%L)', submission), '55000');
  perform pg_temp.assert_raises('select public.coach_reject_awakening(pg_temp.id(999))', 'P0002');

  select id into submission from public.onboarding_submissions where hunter_id = pg_temp.id(101);
  result := public.coach_approve_awakening(submission);
  cycle := (result->>'cycle_id')::uuid;
  perform pg_temp.assert_true((select count(*) = 16 from public.program_weeks where cycle_id = cycle),
    'Approval generates sixteen weeks');
  perform pg_temp.assert_true((select count(*) > 0 from public.workouts where program_week_id = (result->>'week1_id')::uuid),
    'Approval clones Week 1 from a seeded template');
  perform pg_temp.assert_raises(format('select public.coach_approve_awakening(%L)', submission), '55000');
  perform pg_temp.assert_raises(format('select public.coach_reject_awakening(%L)', submission), '55000');
  perform pg_temp.assert_true((select count(*) = 1 and bool_and(status = 'active') from public.program_cycles
    where hunter_id = pg_temp.id(101)), 'Repeated decisions cannot replace the approved cycle');
end;
$$;
rollback;
select 'PASS: Signup, rejection and approval work; repeated decisions preserve the active sixteen-week program' as result;

begin;
set local role authenticated;
do $$
declare first_result jsonb; again jsonb;
begin
  perform set_config('request.jwt.claim.sub', pg_temp.id(2)::text, true);
  perform public.record_exercise_set(pg_temp.id(43), 3, 100, 5);
  first_result := public.submit_weekly_checkin(pg_temp.id(10), 2, 8, 8, 8, 8, 70);
  again := public.submit_weekly_checkin(pg_temp.id(10), 2, 7, 7, 7, 7, 71);
  perform pg_temp.assert_true((first_result->>'xp_gained')::int = 40 and (again->>'xp_gained')::int = 0,
    'Check-in RPC works and repeat edits cannot farm XP');
  first_result := public.record_progress_photos(pg_temp.id(10), 2, pg_temp.id(2)::text || '/front.jpg');
  again := public.record_progress_photos(pg_temp.id(10), 2, null, pg_temp.id(2)::text || '/side.jpg');
  perform pg_temp.assert_true((first_result->>'xp_gained')::int = 50 and (again->>'xp_gained')::int = 0,
    'Photo RPC works and repeat uploads cannot farm XP');
end;
$$;
rollback;
select 'PASS: Set logging, check-ins and photo recording still work through trusted RPCs with idempotent XP' as result;
