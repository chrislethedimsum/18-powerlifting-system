import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const ExerciseSchema = z.object({
  id: z.string().optional(),
  order_index: z.number().int().min(1),
  exercise_name: z.string().min(1),
  is_main_quest: z.boolean(),
  metric_type: z.enum(['RIR', 'RPE_PCT']),
  target_sets: z.number().int().min(1).max(15),
  target_reps: z.string().min(1),
  target_intensity: z.string().nullable().optional(),
  target_weight: z.number().nullable().optional(),
  coach_cue: z.string().nullable().optional(),
});

const DaySchema = z.object({
  id: z.string().optional(),
  day_index: z.number().int().min(1).max(7),
  title: z.string().min(1),
  exercises: z.array(ExerciseSchema),
});

const SaveWeekSchema = z.object({
  weekId: z.string().uuid(),
  coachNote: z.string().nullable().optional(),
  publish: z.boolean().default(false),
  days: z.array(DaySchema),
});

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims?.sub;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: coachProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    if (coachProfile?.role !== 'head_coach') {
      return NextResponse.json({ error: 'Head Coach privilege required' }, { status: 403 });
    }

    const json = await req.json();
    const parsed = SaveWeekSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu tuần không hợp lệ' }, { status: 400 });
    }

    const { weekId, coachNote, publish, days } = parsed.data;

    // Preserve existing workouts & exercises where IDs match so exercise_logs aren't wiped!
    const { data: existingWorkouts } = await supabase
      .from('workouts')
      .select('id, workout_exercises(id)')
      .eq('program_week_id', weekId);

    const existingWorkoutIds = new Set((existingWorkouts ?? []).map((w) => w.id));
    const keptWorkoutIds = new Set<string>();

    for (const day of days) {
      let workoutId = day.id && existingWorkoutIds.has(day.id) ? day.id : null;

      if (workoutId) {
        keptWorkoutIds.add(workoutId);
        await supabase
          .from('workouts')
          .update({ day_index: day.day_index, title: day.title })
          .eq('id', workoutId);
      } else {
        const { data: created } = await supabase
          .from('workouts')
          .insert({
            program_week_id: weekId,
            day_index: day.day_index,
            title: day.title,
          })
          .select('id')
          .single();
        workoutId = created?.id ?? null;
        if (workoutId) keptWorkoutIds.add(workoutId);
      }

      if (!workoutId) continue;

      const existingExIds = new Set(
        (existingWorkouts ?? [])
          .find((w) => w.id === workoutId)
          ?.workout_exercises?.map((e) => e.id) ?? []
      );
      const keptExIds = new Set<string>();

      for (let i = 0; i < day.exercises.length; i++) {
        const ex = day.exercises[i];
        const payload = {
          order_index: i + 1,
          exercise_name: ex.exercise_name.trim(),
          is_main_quest: ex.is_main_quest,
          metric_type: ex.metric_type,
          target_sets: ex.target_sets,
          target_reps: ex.target_reps.trim(),
          target_intensity: ex.target_intensity?.trim() || null,
          target_weight: ex.target_weight ?? null,
          coach_cue: ex.coach_cue?.trim() || null,
        };

        if (ex.id && existingExIds.has(ex.id)) {
          keptExIds.add(ex.id);
          await supabase.from('workout_exercises').update(payload).eq('id', ex.id);
        } else {
          const { data: createdEx } = await supabase
            .from('workout_exercises')
            .insert({ ...payload, workout_id: workoutId })
            .select('id')
            .single();
          if (createdEx?.id) keptExIds.add(createdEx.id);
        }
      }

      const toDeleteEx = [...existingExIds].filter((id) => !keptExIds.has(id));
      if (toDeleteEx.length > 0) {
        await supabase.from('workout_exercises').delete().in('id', toDeleteEx);
      }
    }

    const toDeleteWorkouts = [...existingWorkoutIds].filter((id) => !keptWorkoutIds.has(id));
    if (toDeleteWorkouts.length > 0) {
      await supabase.from('workouts').delete().in('id', toDeleteWorkouts);
    }

    const { data: currentWeek } = await supabase
      .from('program_weeks')
      .select('status')
      .eq('id', weekId)
      .single();

    const nextStatus = publish
      ? currentWeek?.status === 'completed'
        ? 'completed'
        : 'published'
      : currentWeek?.status === 'locked'
        ? 'draft'
        : currentWeek?.status ?? 'draft';

    await supabase
      .from('program_weeks')
      .update({
        coach_note: coachNote?.trim() || null,
        status: nextStatus,
        published_at: publish ? new Date().toISOString() : undefined,
      })
      .eq('id', weekId);

    return NextResponse.json({ ok: true, status: nextStatus });
  } catch (err) {
    console.error('save-week error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
