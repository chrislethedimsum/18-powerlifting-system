create function pg_temp.id(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid;
$$;

create function pg_temp.assert_true(ok boolean, message text) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception 'Assertion failed: %', message; end if;
end;
$$;

create function pg_temp.assert_raises(command text, expected_state text) returns void language plpgsql as $$
declare
  actual_state text;
begin
  begin
    execute command;
  exception when others then actual_state := sqlstate;
  end;
  if actual_state is distinct from expected_state then
    raise exception 'Expected SQLSTATE %, got % for %', expected_state, coalesce(actual_state, 'success'), command;
  end if;
end;
$$;

create function pg_temp.week_days(week_id uuid) returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(to_jsonb(wk) || jsonb_build_object('exercises', (
    select coalesce(jsonb_agg(to_jsonb(we) order by we.order_index), '[]'::jsonb)
    from public.workout_exercises we where we.workout_id = wk.id
  )) order by wk.day_index), '[]'::jsonb)
  from public.workouts wk where wk.program_week_id = week_id;
$$;

create function pg_temp.snapshot_week(week_id uuid) returns jsonb language sql stable as $$
  select jsonb_build_object(
    'week', (select to_jsonb(pw) from public.program_weeks pw where pw.id = week_id),
    'days', pg_temp.week_days(week_id),
    'logs', (
      select coalesce(jsonb_agg(to_jsonb(el) order by el.id), '[]'::jsonb)
      from public.exercise_logs el
      join public.workout_exercises we on we.id = el.workout_exercise_id
      join public.workouts wk on wk.id = we.workout_id
      where wk.program_week_id = week_id
    )
  );
$$;

insert into auth.users (id, email) values
  (pg_temp.id(1), 'coach@example.test'), (pg_temp.id(2), 'hunter@example.test'),
  (pg_temp.id(3), 'assistant@example.test'), (pg_temp.id(4), 'other@example.test');
update public.profiles set role = 'head_coach', onboarding_status = 'approved' where id = pg_temp.id(1);
update public.profiles set role = 'assistant_coach' where id = pg_temp.id(3);
insert into public.program_cycles (id, hunter_id, class_type, macro_structure_json)
values (pg_temp.id(10), pg_temp.id(2), 'FITNESS', '[]');
insert into public.program_weeks (id, cycle_id, week_number, phase_name, status) values
  (pg_temp.id(21), pg_temp.id(10), 1, 'Hypertrophy', 'draft'),
  (pg_temp.id(22), pg_temp.id(10), 2, 'Hypertrophy', 'published'),
  (pg_temp.id(23), pg_temp.id(10), 3, 'Hypertrophy', 'completed'),
  (pg_temp.id(24), pg_temp.id(10), 4, 'Hypertrophy', 'draft'),
  (pg_temp.id(25), pg_temp.id(10), 5, 'Hypertrophy', 'locked'),
  (pg_temp.id(26), pg_temp.id(10), 6, 'Hypertrophy', 'draft');
insert into public.workouts (id, program_week_id, day_index, title, is_completed) values
  (pg_temp.id(31), pg_temp.id(21), 1, 'Draft squat', false),
  (pg_temp.id(32), pg_temp.id(21), 2, 'Draft bench', false),
  (pg_temp.id(33), pg_temp.id(22), 1, 'Published squat', false),
  (pg_temp.id(34), pg_temp.id(23), 1, 'Completed squat', true),
  (pg_temp.id(35), pg_temp.id(24), 1, 'Draft with history', false),
  (pg_temp.id(36), pg_temp.id(26), 1, 'Completed without logs', true);
insert into public.workout_exercises (id, workout_id, exercise_name, metric_type, target_sets) values
  (pg_temp.id(41), pg_temp.id(31), 'Squat', 'RIR', 3),
  (pg_temp.id(42), pg_temp.id(32), 'Bench', 'RIR', 3),
  (pg_temp.id(43), pg_temp.id(33), 'Squat', 'RIR', 3),
  (pg_temp.id(44), pg_temp.id(34), 'Squat', 'RIR', 3),
  (pg_temp.id(45), pg_temp.id(35), 'Squat', 'RIR', 3),
  (pg_temp.id(46), pg_temp.id(36), 'Squat', 'RIR', 3);
insert into public.exercise_logs (id, workout_exercise_id, hunter_id, set_number, actual_weight, actual_reps) values
  (pg_temp.id(51), pg_temp.id(43), pg_temp.id(2), 1, 100, 5),
  (pg_temp.id(52), pg_temp.id(44), pg_temp.id(2), 1, 100, 5),
  (pg_temp.id(53), pg_temp.id(45), pg_temp.id(2), 1, 100, 5);

begin;
set local role authenticated;
do $$
begin
  perform set_config('request.jwt.claim.sub', pg_temp.id(2)::text, true);
  perform pg_temp.assert_raises(
    'update public.profiles set role = ''head_coach'' where id = pg_temp.id(2)', '42501');
  perform pg_temp.assert_raises(
    'update public.profiles set current_xp = 999999 where id = pg_temp.id(2)', '42501');
  perform pg_temp.assert_raises(
    'update public.profiles set onboarding_status = ''approved'' where id = pg_temp.id(2)', '42501');
  perform pg_temp.assert_raises(
    'update public.profiles set active_title = ''Forged title'' where id = pg_temp.id(2)', '42501');
  update public.profiles set full_name = 'Allowed name', hunter_alias = 'Allowed alias', is_leaderboard_public = false
  where id = pg_temp.id(2);
  perform pg_temp.assert_true((select full_name = 'Allowed name' from public.profiles where id = pg_temp.id(2)),
    'Hunters can still edit their display settings');
  perform pg_temp.assert_raises(
    'select private.award_xp(pg_temp.id(2), ''set_log'', ''forged'', 99999, ''forged'')', '42501');
  perform pg_temp.assert_raises(
    'select public.coach_save_program_week(pg_temp.id(21), ''[]''::jsonb)', '42501');
  -- Existing trusted RPCs must still be able to award XP through the guard.
  perform public.record_exercise_set(pg_temp.id(43), 2, 100, 5);
  perform pg_temp.assert_true((select current_xp = 10 from public.profiles where id = pg_temp.id(2)),
    'Trusted XP updates still work');
end;
$$;
rollback;
select 'PASS: Hunter privilege escalation blocked; profile edits and trusted XP still work' as result;

begin;
set local role authenticated;
do $$
begin
  perform set_config('request.jwt.claim.sub', pg_temp.id(3)::text, true);
  perform pg_temp.assert_raises(
    'update public.profiles set role = ''head_coach'' where id = pg_temp.id(3)', '42501');
  perform pg_temp.assert_raises(
    'select public.coach_save_program_week(pg_temp.id(21), ''[]''::jsonb)', '42501');
  perform pg_temp.assert_true(not has_function_privilege('anon',
    'public.coach_save_program_week(uuid,jsonb,text,boolean,boolean,jsonb)', 'execute'),
    'Anonymous users cannot call the writer');
  perform set_config('request.jwt.claim.sub', pg_temp.id(1)::text, true);
  update public.profiles set role = 'assistant_coach' where id = pg_temp.id(4);
  perform pg_temp.assert_true((select role = 'assistant_coach' from public.profiles where id = pg_temp.id(4)),
    'Head Coach can still manage roles');
end;
$$;
rollback;
select 'PASS: Assistant and anonymous writes denied; Head Coach role management preserved' as result;

begin;
set local role authenticated;
do $$
declare
  days jsonb;
  result jsonb;
  again jsonb;
begin
  perform set_config('request.jwt.claim.sub', pg_temp.id(1)::text, true);
  days := pg_temp.week_days(pg_temp.id(21));
  -- Swap existing days, including their identities.
  days := jsonb_set(jsonb_set(days, '{0,day_index}', '2'), '{1,day_index}', '1');
  result := public.coach_save_program_week(pg_temp.id(21), days, 'Updated note');
  perform pg_temp.assert_true((result->'days'->0->>'id')::uuid = pg_temp.id(32), 'Days can swap without unique conflicts');
  perform pg_temp.assert_true((result->'days'->1->'exercises'->0->>'id')::uuid = pg_temp.id(41), 'Existing exercise IDs retained');
  days := jsonb_build_array(((result->'days'->0) - 'id') || jsonb_build_object(
    'exercises', jsonb_build_array((result->'days'->0->'exercises'->0) - 'id')
  ));
  result := public.coach_save_program_week(pg_temp.id(21), days, 'Generated', false, true, '{"status":"STABILIZE"}');
  perform pg_temp.assert_true((result->'days'->0->>'id')::uuid <> pg_temp.id(32), 'Draft replacement creates new IDs');
  perform pg_temp.assert_true(result->'suggestion'->>'status' = 'STABILIZE', 'Generation suggestion saved');
  again := public.coach_save_program_week(pg_temp.id(21), result->'days', 'Saved again', true);
  perform pg_temp.assert_true(again->'days' = result->'days', 'Repeated saves preserve returned IDs');
  perform pg_temp.assert_true(again->>'status' = 'published', 'Complete program can be published');
  perform pg_temp.assert_true((select published_at is not null from public.program_weeks where id = pg_temp.id(21)),
    'Publishing records a timestamp');
  result := public.coach_save_program_week(pg_temp.id(25), days, null, false, true);
  perform pg_temp.assert_true(result->>'status' = 'draft', 'Locked weeks become drafts on generation');
end;
$$;
rollback;
select 'PASS: Draft generation, day swaps, returned IDs, repeat saves and publishing' as result;

begin;
set local role authenticated;
do $$
declare
  before jsonb;
  days jsonb;
begin
  perform set_config('request.jwt.claim.sub', pg_temp.id(1)::text, true);
  before := pg_temp.snapshot_week(pg_temp.id(21));
  days := jsonb_set(pg_temp.week_days(pg_temp.id(21)), '{1,exercises,0,target_sets}', '99');
  days := jsonb_set(days, '{0,title}', '"This change must roll back"');
  perform pg_temp.assert_raises(format(
    'select public.coach_save_program_week(pg_temp.id(21), %L::jsonb, ''failed'', true)', days), '23514');
  perform pg_temp.assert_true(pg_temp.snapshot_week(pg_temp.id(21)) = before, 'Failed save rolls back all changes');
  -- Replacement deletes old children before the bad insert: rollback must restore them.
  days := jsonb_build_array(jsonb_build_object('day_index', 1, 'title', 'Replacement', 'exercises',
    jsonb_build_array((days->0->'exercises'->0) - 'id', (days->1->'exercises'->0) - 'id')));
  perform pg_temp.assert_raises(format(
    'select public.coach_save_program_week(pg_temp.id(21), %L::jsonb, null, false, true)', days), '23514');
  perform pg_temp.assert_true(pg_temp.snapshot_week(pg_temp.id(21)) = before, 'Failed generation restores deleted workouts and exercises');
end;
$$;
rollback;
select 'PASS: Constraint failures roll back both saving and destructive draft replacement' as result;

begin;
set local role authenticated;
do $$
declare
  before jsonb;
  days jsonb;
  n integer;
  result jsonb;
begin
  perform set_config('request.jwt.claim.sub', pg_temp.id(1)::text, true);
  days := jsonb_build_array(jsonb_build_object('day_index', 1, 'title', 'Replacement', 'exercises',
    jsonb_build_array((pg_temp.week_days(pg_temp.id(21))->0->'exercises'->0) - 'id')));
  foreach n in array array[22, 23, 24, 26] loop
    before := pg_temp.snapshot_week(pg_temp.id(n));
    perform pg_temp.assert_raises(format(
      'select public.coach_save_program_week(%L::uuid, %L::jsonb, null, false, true)', pg_temp.id(n), days), '55000');
    perform pg_temp.assert_true(pg_temp.snapshot_week(pg_temp.id(n)) = before, 'Cannot regenerate published, completed or logged weeks');
  end loop;
  before := pg_temp.snapshot_week(pg_temp.id(22));
  perform pg_temp.assert_raises(
    'select public.coach_save_program_week(pg_temp.id(22), ''[]''::jsonb)', '55000');
  days := jsonb_set(pg_temp.week_days(pg_temp.id(22)), '{0,exercises}', '[]');
  perform pg_temp.assert_raises(format(
    'select public.coach_save_program_week(pg_temp.id(22), %L::jsonb)', days), '55000');
  perform pg_temp.assert_true(pg_temp.snapshot_week(pg_temp.id(22)) = before, 'Deleting a logged day or exercise preserves history');
  perform pg_temp.assert_raises(
    'select public.coach_save_program_week(pg_temp.id(26), ''[]''::jsonb)', '55000');
  days := jsonb_set(pg_temp.week_days(pg_temp.id(22)), '{0,exercises,0,coach_cue}', '"Updated cue"');
  result := public.coach_save_program_week(pg_temp.id(22), days);
  perform pg_temp.assert_true(result->'days'->0->'exercises'->0->>'coach_cue' = 'Updated cue', 'Logged programs remain editable');
  perform pg_temp.assert_true(pg_temp.snapshot_week(pg_temp.id(22))->'logs' = before->'logs', 'Editing preserves exact logs');
  result := public.coach_save_program_week(pg_temp.id(23), pg_temp.week_days(pg_temp.id(23)), null, true);
  perform pg_temp.assert_true(result->>'status' = 'completed', 'Saving does not reset completed status');
  perform pg_temp.assert_true((result->'days'->0->>'is_completed')::boolean, 'Workout completion preserved');
end;
$$;
rollback;
select 'PASS: Published/completed history protected; safe edits preserve logs and completion' as result;

begin;
set local role authenticated;
do $$
declare
  before jsonb;
  days jsonb;
begin
  perform set_config('request.jwt.claim.sub', pg_temp.id(1)::text, true);
  before := pg_temp.snapshot_week(pg_temp.id(21));
  perform pg_temp.assert_raises(
    'select public.coach_save_program_week(pg_temp.id(99), ''[]''::jsonb)', 'P0002');
  perform pg_temp.assert_raises(
    'select public.coach_save_program_week(pg_temp.id(21), ''[]''::jsonb, null, true)', '22023');
  perform pg_temp.assert_raises(
    'select public.coach_save_program_week(pg_temp.id(21), ''[]''::jsonb, null, false, true)', '22023');
  perform pg_temp.assert_raises(
    'select public.coach_save_program_week(pg_temp.id(21), ''null''::jsonb)', '22023');
  days := jsonb_set(pg_temp.week_days(pg_temp.id(21)), '{1,day_index}', '1');
  perform pg_temp.assert_raises(format(
    'select public.coach_save_program_week(pg_temp.id(21), %L::jsonb)', days), '22023');
  days := jsonb_set(pg_temp.week_days(pg_temp.id(21)), '{0,id}', to_jsonb(pg_temp.id(33)));
  perform pg_temp.assert_raises(format(
    'select public.coach_save_program_week(pg_temp.id(21), %L::jsonb)', days), '55000');
  days := jsonb_set(pg_temp.week_days(pg_temp.id(21)), '{0,exercises,0,id}', to_jsonb(pg_temp.id(43)));
  perform pg_temp.assert_raises(format(
    'select public.coach_save_program_week(pg_temp.id(21), %L::jsonb)', days), '55000');
  perform pg_temp.assert_true(pg_temp.snapshot_week(pg_temp.id(21)) = before, 'Invalid and stale requests leave the program unchanged');
end;
$$;
rollback;
select 'PASS: Invalid payloads, missing weeks and stale IDs cannot partially write data' as result;
select pg_temp.assert_true(
  has_table_privilege('authenticated', 'public.profiles', 'select')
  and has_table_privilege('authenticated', 'public.profiles', 'update')
  and has_table_privilege('authenticated', 'public.program_weeks', 'select')
  and has_table_privilege('authenticated', 'public.program_templates', 'select')
  and not has_table_privilege('authenticated', 'public.xp_ledger', 'insert')
  and not has_table_privilege('authenticated', 'public.hunter_titles', 'insert'),
  'Data API privileges are explicit, and XP/title writes require trusted RPCs'
);
