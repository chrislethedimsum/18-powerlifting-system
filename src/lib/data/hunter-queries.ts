import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/types/supabase';
import type { ClassType, LeaderboardRow, MacroWeek } from '@/lib/types/domain';
import { calculateE1RM } from '@/lib/engine/progression-engine';

export interface HunterOverviewData {
  activeCycle: Database['public']['Tables']['program_cycles']['Row'] | null;
  macroWeeks: MacroWeek[];
  weeks: Database['public']['Tables']['program_weeks']['Row'][];
  currentWeek: Database['public']['Tables']['program_weeks']['Row'] | null;
  currentWorkouts: Array<
    Database['public']['Tables']['workouts']['Row'] & {
      exercise_count: number;
      main_quest_count: number;
    }
  >;
  checkins: Database['public']['Tables']['weekly_checkins']['Row'][];
  latestCheckin: Database['public']['Tables']['weekly_checkins']['Row'] | null;
  previousCheckin: Database['public']['Tables']['weekly_checkins']['Row'] | null;
  disciplinePct: number;
  weeklyProgPct: number;
  bestE1rm: {
    squat: number;
    bench: number;
    deadlift: number;
  };
  fitnessStats: {
    totalSetsLogged: number;
    totalVolumeKg: number;
    prCount: number;
  };
  unlockedTitles: Array<{
    code: string;
    name: string;
    description: string;
    badge_color: string;
    unlocked_at: string;
  }>;
  recentXp: Database['public']['Tables']['xp_ledger']['Row'][];
  leaderboardPosition: {
    rank: number;
    total: number;
    monthXp: number;
  } | null;
}

export async function fetchHunterOverview(
  supabase: SupabaseClient<Database>,
  hunterId: string
): Promise<HunterOverviewData> {
  const { data: cycles } = await supabase
    .from('program_cycles')
    .select('*')
    .eq('hunter_id', hunterId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  const activeCycle = cycles?.[0] ?? null;
  const macroWeeks = Array.isArray(activeCycle?.macro_structure_json)
    ? (activeCycle.macro_structure_json as unknown as MacroWeek[])
    : [];

  let weeks: Database['public']['Tables']['program_weeks']['Row'][] = [];
  let currentWeek: Database['public']['Tables']['program_weeks']['Row'] | null = null;
  let currentWorkouts: HunterOverviewData['currentWorkouts'] = [];
  let disciplinePct = 0;

  if (activeCycle) {
    const { data: weekRows } = await supabase
      .from('program_weeks')
      .select('*')
      .eq('cycle_id', activeCycle.id)
      .order('week_number', { ascending: true });

    weeks = weekRows ?? [];

    currentWeek =
      weeks.find((w) => w.status === 'published') ??
      weeks.slice().reverse().find((w) => w.status === 'completed') ??
      weeks.find((w) => w.status === 'draft') ??
      null;

    const accessibleWeekIds = weeks
      .filter((w) => w.status === 'published' || w.status === 'completed')
      .map((w) => w.id);

    if (accessibleWeekIds.length > 0) {
      const { data: allWorkouts } = await supabase
        .from('workouts')
        .select('*, workout_exercises(id, is_main_quest)')
        .in('program_week_id', accessibleWeekIds)
        .order('day_index', { ascending: true });

      const list = allWorkouts ?? [];
      const doneCount = list.filter((w) => w.is_completed).length;
      disciplinePct = list.length > 0 ? Math.round((doneCount / list.length) * 100) : 0;

      if (currentWeek) {
        currentWorkouts = list
          .filter((w) => w.program_week_id === currentWeek!.id)
          .map((w) => {
            const exs = Array.isArray(w.workout_exercises) ? w.workout_exercises : [];
            return {
              id: w.id,
              program_week_id: w.program_week_id,
              day_index: w.day_index,
              title: w.title,
              is_completed: w.is_completed,
              completed_at: w.completed_at,
              created_at: w.created_at,
              exercise_count: exs.length,
              main_quest_count: exs.filter((e) => e.is_main_quest).length,
            };
          });
      }
    }
  }

  const [checkinsRes, logsRes, titlesRes, xpRes, lbRes] = await Promise.all([
    activeCycle
      ? supabase
          .from('weekly_checkins')
          .select('*')
          .eq('cycle_id', activeCycle.id)
          .order('week_number', { ascending: false })
      : Promise.resolve({ data: [] as Database['public']['Tables']['weekly_checkins']['Row'][] }),
    supabase
      .from('exercise_logs')
      .select('actual_weight, actual_reps, e1rm, is_pr, created_at, workout_exercises(exercise_name)')
      .eq('hunter_id', hunterId)
      .order('created_at', { ascending: false })
      .limit(400),
    supabase
      .from('hunter_titles')
      .select('unlocked_at, titles(code, name, description, badge_color)')
      .eq('hunter_id', hunterId)
      .order('unlocked_at', { ascending: false }),
    supabase
      .from('xp_ledger')
      .select('*')
      .eq('hunter_id', hunterId)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase.rpc('get_leaderboard'),
  ]);

  const checkins = checkinsRes.data ?? [];
  const latestCheckin = checkins[0] ?? null;
  const previousCheckin = checkins[1] ?? null;

  const logs = logsRes.data ?? [];
  let bestSquat = 0;
  let bestBench = 0;
  let bestDeadlift = 0;
  let totalVolumeKg = 0;
  let prCount = 0;

  for (const row of logs) {
    totalVolumeKg += Number(row.actual_weight) * Number(row.actual_reps);
    if (row.is_pr) prCount += 1;

    const rel = row.workout_exercises as { exercise_name?: string } | null;
    const name = (rel?.exercise_name ?? '').toLowerCase();
    const est = Number(row.e1rm) || calculateE1RM(Number(row.actual_weight), Number(row.actual_reps));

    if (name.includes('squat') && !name.includes('split')) {
      bestSquat = Math.max(bestSquat, est);
    } else if (name.includes('bench')) {
      bestBench = Math.max(bestBench, est);
    } else if (name.includes('deadlift') && !name.includes('romanian')) {
      bestDeadlift = Math.max(bestDeadlift, est);
    }
  }

  // Compute weekly progression score based on PRs and completed workouts in current week
  const completedInCurrent = currentWorkouts.filter((w) => w.is_completed).length;
  const totalInCurrent = currentWorkouts.length;
  const baseProg = totalInCurrent > 0 ? Math.round((completedInCurrent / totalInCurrent) * 100) : 0;
  const weeklyProgPct = Math.min(100, baseProg + Math.min(15, prCount * 3));

  const unlockedTitles = (titlesRes.data ?? [])
    .map((item) => {
      const t = item.titles as {
        code: string;
        name: string;
        description: string;
        badge_color: string;
      } | null;
      if (!t) return null;
      return {
        ...t,
        unlocked_at: item.unlocked_at,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const lbRows = (lbRes.data ?? []) as unknown as LeaderboardRow[];
  const selfLb = lbRows.find((r) => r.is_self);

  return {
    activeCycle,
    macroWeeks,
    weeks,
    currentWeek,
    currentWorkouts,
    checkins,
    latestCheckin,
    previousCheckin,
    disciplinePct,
    weeklyProgPct,
    bestE1rm: {
      squat: Math.round(bestSquat * 10) / 10,
      bench: Math.round(bestBench * 10) / 10,
      deadlift: Math.round(bestDeadlift * 10) / 10,
    },
    fitnessStats: {
      totalSetsLogged: logs.length,
      totalVolumeKg: Math.round(totalVolumeKg),
      prCount,
    },
    unlockedTitles,
    recentXp: xpRes.data ?? [],
    leaderboardPosition: selfLb
      ? {
          rank: Number(selfLb.rank_position),
          total: Number(selfLb.total_hunters),
          monthXp: Number(selfLb.month_xp),
        }
      : null,
  };
}

export function formatClassLabel(classType: ClassType | string | null): string {
  if (classType === 'STRENGTH_POWER') return 'STRENGTH & POWER';
  if (classType === 'HYBRID') return 'HYBRID';
  if (classType === 'FITNESS') return 'FITNESS';
  return 'CHƯA PHÂN HỆ';
}
