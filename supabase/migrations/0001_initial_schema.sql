-- 18 Powerlifting - "THE SYSTEM" Coaching Platform
-- Migration 0001: Core tables, constraints, indexes, and reference seed data

create extension if not exists pgcrypto;

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'hunter' check (role in ('head_coach', 'assistant_coach', 'hunter')),
  full_name text not null default '',
  hunter_alias text,
  is_leaderboard_public boolean not null default true,
  class_type text check (class_type in ('FITNESS', 'STRENGTH_POWER', 'HYBRID')),
  current_level integer not null default 1 check (current_level >= 1),
  current_xp integer not null default 0 check (current_xp >= 0),
  season_xp integer not null default 0 check (season_xp >= 0),
  current_rank text not null default 'E' check (current_rank in ('E', 'D', 'C', 'B', 'A', 'S')),
  streak_weeks integer not null default 0 check (streak_weeks >= 0),
  is_in_penalty_zone boolean not null default false,
  penalty_reason text,
  active_title text,
  onboarding_status text not null default 'none' check (onboarding_status in ('none', 'pending', 'approved', 'rejected')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_onboarding_status_idx on public.profiles (onboarding_status);
create index if not exists profiles_leaderboard_idx on public.profiles (role, season_xp desc, current_xp desc);

-- 2. Onboarding Submissions (/awakening)
create table if not exists public.onboarding_submissions (
  id uuid primary key default gen_random_uuid(),
  hunter_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null,
  hunter_alias text,
  email text not null,
  phone_zalo text,
  age integer check (age is null or (age between 13 and 90)),
  gender text check (gender is null or gender in ('male', 'female', 'other')),
  height_cm numeric(5,1),
  bodyweight_kg numeric(5,2) not null check (bodyweight_kg > 20 and bodyweight_kg < 350),
  desired_class text not null check (desired_class in ('FITNESS', 'STRENGTH_POWER', 'HYBRID')),
  training_days_per_week integer not null default 4 check (training_days_per_week between 2 and 6),
  squat_1rm_kg numeric(6,2),
  bench_1rm_kg numeric(6,2),
  deadlift_1rm_kg numeric(6,2),
  experience_level text default 'beginner' check (experience_level in ('beginner', 'intermediate', 'advanced')),
  goals_note text,
  injury_history text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  coach_decision_note text,
  created_at timestamptz not null default now()
);

create index if not exists onboarding_submissions_hunter_id_idx on public.onboarding_submissions (hunter_id);
create index if not exists onboarding_submissions_status_idx on public.onboarding_submissions (status, created_at desc);
create index if not exists onboarding_submissions_reviewed_by_idx on public.onboarding_submissions (reviewed_by);

-- 3. Program Cycles (16-week macro skeletons)
create table if not exists public.program_cycles (
  id uuid primary key default gen_random_uuid(),
  hunter_id uuid not null references public.profiles(id) on delete cascade,
  class_type text not null check (class_type in ('FITNESS', 'STRENGTH_POWER', 'HYBRID')),
  start_date date not null default current_date,
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  macro_structure_json jsonb not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists program_cycles_hunter_status_idx on public.program_cycles (hunter_id, status);
create index if not exists program_cycles_created_by_idx on public.program_cycles (created_by);

-- 4. Program Templates Library (Coach templates per Class & Phase)
create table if not exists public.program_templates (
  id uuid primary key default gen_random_uuid(),
  class_type text not null check (class_type in ('FITNESS', 'STRENGTH_POWER', 'HYBRID')),
  phase_name text not null,
  title text not null,
  description text,
  days_per_week integer not null default 4 check (days_per_week between 2 and 6),
  template_days_json jsonb not null default '[]'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (class_type, phase_name, title)
);

create index if not exists program_templates_lookup_idx on public.program_templates (class_type, phase_name, days_per_week);
create index if not exists program_templates_created_by_idx on public.program_templates (created_by);

-- 5. Program Weeks (Weeks 1..16 per cycle)
create table if not exists public.program_weeks (
  id uuid primary key default gen_random_uuid(),
  cycle_id uuid not null references public.program_cycles(id) on delete cascade,
  week_number integer not null check (week_number between 1 and 16),
  phase_name text not null,
  status text not null default 'locked' check (status in ('locked', 'draft', 'published', 'completed')),
  coach_note text,
  system_suggestion_json jsonb,
  published_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (cycle_id, week_number)
);

create index if not exists program_weeks_cycle_status_idx on public.program_weeks (cycle_id, status, week_number);

-- 6. Workouts (Training days inside a week)
create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  program_week_id uuid not null references public.program_weeks(id) on delete cascade,
  day_index integer not null check (day_index between 1 and 7),
  title text not null,
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (program_week_id, day_index)
);

create index if not exists workouts_week_idx on public.workouts (program_week_id, day_index);

-- 7. Workout Exercises (Main Quest vs Side Quest)
create table if not exists public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts(id) on delete cascade,
  order_index integer not null default 1,
  exercise_name text not null,
  is_main_quest boolean not null default false,
  metric_type text not null check (metric_type in ('RIR', 'RPE_PCT')),
  target_sets integer not null default 3 check (target_sets between 1 and 15),
  target_reps text not null default '8-10',
  target_intensity text,
  target_weight numeric(6,2),
  coach_cue text,
  created_at timestamptz not null default now()
);

create index if not exists workout_exercises_workout_idx on public.workout_exercises (workout_id, order_index);

-- 8. Exercise Logs (Per-set actual performance)
create table if not exists public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  workout_exercise_id uuid not null references public.workout_exercises(id) on delete cascade,
  hunter_id uuid not null references public.profiles(id) on delete cascade,
  set_number integer not null check (set_number between 1 and 15),
  actual_weight numeric(6,2) not null check (actual_weight >= 0),
  actual_reps integer not null check (actual_reps >= 0),
  actual_rir_rpe numeric(3,1),
  e1rm numeric(6,2),
  is_pr boolean not null default false,
  created_at timestamptz not null default now(),
  unique (workout_exercise_id, hunter_id, set_number)
);

create index if not exists exercise_logs_hunter_created_idx on public.exercise_logs (hunter_id, created_at desc);
create index if not exists exercise_logs_exercise_idx on public.exercise_logs (workout_exercise_id, set_number);

-- 9. Weekly Check-ins (Overall Health Rubric -> VIT + Bodyweight)
create table if not exists public.weekly_checkins (
  id uuid primary key default gen_random_uuid(),
  hunter_id uuid not null references public.profiles(id) on delete cascade,
  cycle_id uuid not null references public.program_cycles(id) on delete cascade,
  week_number integer not null check (week_number between 1 and 16),
  sleep_score integer not null check (sleep_score between 1 and 10),
  stress_score integer not null check (stress_score between 1 and 10),
  fatigue_score integer not null check (fatigue_score between 0 and 10),
  soreness_score integer not null check (soreness_score between 1 and 10),
  overall_health_score numeric(5,1) not null check (overall_health_score between 0 and 100),
  bodyweight_kg numeric(5,2) not null check (bodyweight_kg > 20 and bodyweight_kg < 350),
  notes text,
  is_late boolean not null default false,
  submitted_at timestamptz not null default now(),
  unique (cycle_id, week_number)
);

create index if not exists weekly_checkins_hunter_week_idx on public.weekly_checkins (hunter_id, week_number desc);

-- 10. Bi-weekly Progress Photos (Even weeks 2, 4, ..., 16)
create table if not exists public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  hunter_id uuid not null references public.profiles(id) on delete cascade,
  cycle_id uuid not null references public.program_cycles(id) on delete cascade,
  week_number integer not null check (week_number in (2, 4, 6, 8, 10, 12, 14, 16)),
  front_path text,
  side_path text,
  back_path text,
  uploaded_at timestamptz not null default now(),
  unique (cycle_id, week_number)
);

create index if not exists progress_photos_hunter_idx on public.progress_photos (hunter_id, week_number desc);

-- 11. XP Ledger
create table if not exists public.xp_ledger (
  id uuid primary key default gen_random_uuid(),
  hunter_id uuid not null references public.profiles(id) on delete cascade,
  source_type text not null check (
    source_type in (
      'awakening_bonus',
      'set_log',
      'workout_complete',
      'weekly_checkin',
      'progress_photos',
      'pr_bonus',
      'streak_bonus',
      'penalty_deduction',
      'penalty_recovery'
    )
  ),
  source_ref_id text,
  xp_delta integer not null,
  description text not null,
  season_month text not null default to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM'),
  created_at timestamptz not null default now()
);

create unique index if not exists xp_ledger_idempotent_ref_idx
  on public.xp_ledger (hunter_id, source_type, source_ref_id)
  where source_ref_id is not null;
create index if not exists xp_ledger_hunter_month_idx on public.xp_ledger (hunter_id, season_month, created_at desc);

-- 12. Titles & Hunter Titles
create table if not exists public.titles (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  description text not null,
  badge_color text not null default '#00E5FF',
  sort_order integer not null default 0
);

create table if not exists public.hunter_titles (
  id uuid primary key default gen_random_uuid(),
  hunter_id uuid not null references public.profiles(id) on delete cascade,
  title_id uuid not null references public.titles(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique (hunter_id, title_id)
);

create index if not exists hunter_titles_hunter_idx on public.hunter_titles (hunter_id, unlocked_at desc);
create index if not exists hunter_titles_title_idx on public.hunter_titles (title_id);

-- 13. Coach Internal Notes & Zalo Check-form Tracking
create table if not exists public.coach_internal_notes (
  id uuid primary key default gen_random_uuid(),
  hunter_id uuid not null references public.profiles(id) on delete cascade,
  program_week_id uuid references public.program_weeks(id) on delete set null,
  author_id uuid not null references public.profiles(id) on delete cascade,
  zalo_form_check_reminded boolean not null default false,
  zalo_reminded_at timestamptz,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists coach_internal_notes_hunter_idx on public.coach_internal_notes (hunter_id, created_at desc);
create index if not exists coach_internal_notes_week_idx on public.coach_internal_notes (program_week_id);
create index if not exists coach_internal_notes_author_idx on public.coach_internal_notes (author_id);

-- Seed system Titles
insert into public.titles (code, name, description, badge_color, sort_order)
values
  ('AWAKENED', 'Kẻ Thức Tỉnh', 'Hoàn thành nghi thức Thức Tỉnh và bước vào Hệ Thống 18 Powerlifting.', '#00E5FF', 1),
  ('DISCIPLINE_WARRIOR', 'Chiến Binh Kỷ Luật', 'Duy trì Streak hoàn thành nhiệm vụ 4 tuần liên tiếp.', '#22C55E', 2),
  ('LIMIT_BREAKER', 'Kẻ Phá Giới Hạn', 'Phá vỡ 3 kỷ lục cá nhân (PR) trong chu kỳ tập luyện.', '#F59E0B', 3),
  ('IRON_WILL', 'Sắt Đá', 'Hoàn thành trọn vẹn 1 chu kỳ giáo án 16 tuần.', '#3B82F6', 4),
  ('PENALTY_SURVIVOR', 'Kẻ Sống Sót Khu Vực Phạt', 'Thoát khỏi Khu Vực Phạt và khôi phục kỷ luật tập luyện.', '#EF4444', 5)
on conflict (code) do update
set name = excluded.name,
    description = excluded.description,
    badge_color = excluded.badge_color,
    sort_order = excluded.sort_order;
