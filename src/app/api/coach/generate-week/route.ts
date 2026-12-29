import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getWeekWriteError, WeekDaysSchema } from '@/lib/coach/week-writes';
import { generateNextWeekDraft, type PreviousExerciseSummary } from '@/lib/engine/progression-engine';
import type { ClassType, MetricType, TemplateDayItem } from '@/lib/types/domain';
import type { Database } from '@/lib/types/supabase';

const BodySchema = z.object({
  cycleId: z.string().uuid(),
  targetWeekNumber: z.number().int().min(1).max(16),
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
      .maybeSingle().throwOnError();

    if (coachProfile?.role !== 'head_coach') {
      return NextResponse.json({ error: 'Head Coach privilege required' }, { status: 403 });
    }

    const json = await req.json().catch(() => null);
    const parsed = BodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const { cycleId, targetWeekNumber } = parsed.data;

    const { data: cycle } = await supabase
      .from('program_cycles')
      .select('*')
      .eq('id', cycleId)
      .maybeSingle().throwOnError();

    if (!cycle) {
      return NextResponse.json({ error: 'Cycle not found' }, { status: 404 });
    }

    const { data: weeks } = await supabase
      .from('program_weeks')
      .select('*')
      .eq('cycle_id', cycleId)
      .order('week_number', { ascending: true }).throwOnError();

    const targetWeek = weeks?.find((w) => w.week_number === targetWeekNumber);
    if (!targetWeek) {
      return NextResponse.json({ error: 'Target week not found' }, { status: 404 });
    }

    if (targetWeek.status !== 'locked' && targetWeek.status !== 'draft') {
      return NextResponse.json(
        { error: 'Chỉ được tạo lại tuần nháp. Hãy sửa trực tiếp giáo án đã xuất bản.' },
        { status: 409 },
      );
    }

    const classType = cycle.class_type as ClassType;

    // Fetch matching phase template
    const { data: tplRows } = await supabase
      .from('program_templates')
      .select('*')
      .eq('class_type', classType)
      .eq('phase_name', targetWeek.phase_name)
      .order('created_at', { ascending: true })
      .limit(1).throwOnError();

    const templateJson = tplRows?.[0]?.template_days_json;
    const parsedTemplate = templateJson == null ? null : WeekDaysSchema.safeParse(templateJson);
    if (parsedTemplate && !parsedTemplate.success) {
      return NextResponse.json({ error: 'Template không hợp lệ. Hãy kiểm tra lại thư viện giáo án.' }, { status: 400 });
    }
    const templateDays = parsedTemplate?.success ? parsedTemplate.data : null;

    let draftDays: TemplateDayItem[] = [];
    let suggestionPayload: Record<string, unknown> | null = null;

    if (targetWeekNumber === 1) {
      draftDays = templateDays ?? [];
      suggestionPayload = {
        status: 'PHASE_TRANSITION',
        headline: `[HỆ THỐNG] Áp dụng Template Tuần 1 (${targetWeek.phase_name})`,
        summary: 'Khởi tạo cấu trúc giáo án Tuần 1 từ Template chuẩn của Class.',
        completion_rate: 100,
        latest_vit: null,
        fatigue_alert: false,
        items: [],
      };
    } else {
      const prevWeek = weeks?.find((w) => w.week_number === targetWeekNumber - 1);
      if (!prevWeek) {
        return NextResponse.json({ error: 'Previous week not found' }, { status: 404 });
      }

      const { data: prevWorkouts } = await supabase
        .from('workouts')
        .select('*, workout_exercises(*, exercise_logs(*))')
        .eq('program_week_id', prevWeek.id)
        .order('day_index', { ascending: true }).throwOnError();

      const { data: checkins } = await supabase
        .from('weekly_checkins')
        .select('*')
        .eq('cycle_id', cycleId)
        .lte('week_number', prevWeek.week_number)
        .order('week_number', { ascending: false })
        .limit(1).throwOnError();

      const latestVit = checkins?.[0]?.overall_health_score
        ? Number(checkins[0].overall_health_score)
        : null;

      const previousDays = (prevWorkouts ?? []).map((wk) => {
        const exercisesRaw = Array.isArray(wk.workout_exercises) ? wk.workout_exercises : [];
        const sortedEx = exercisesRaw
          .slice()
          .sort((a, b) => a.order_index - b.order_index);

        const exercises: PreviousExerciseSummary[] = sortedEx.map((ex) => {
          const logs = Array.isArray(ex.exercise_logs) ? ex.exercise_logs : [];
          const weights = logs.map((l) => Number(l.actual_weight)).filter((w) => w > 0);
          const reps = logs.map((l) => Number(l.actual_reps)).filter((r) => r > 0);
          const avgW =
            weights.length > 0
              ? Math.round((weights.reduce((a, b) => a + b, 0) / weights.length) * 10) / 10
              : null;
          const maxW = weights.length > 0 ? Math.max(...weights) : null;
          const avgR =
            reps.length > 0
              ? Math.round((reps.reduce((a, b) => a + b, 0) / reps.length) * 10) / 10
              : null;

          return {
            workout_day_index: wk.day_index,
            workout_title: wk.title,
            order_index: ex.order_index,
            exercise_name: ex.exercise_name,
            is_main_quest: ex.is_main_quest,
            metric_type: ex.metric_type as MetricType,
            target_sets: ex.target_sets,
            target_reps: ex.target_reps,
            target_intensity: ex.target_intensity,
            target_weight: ex.target_weight ? Number(ex.target_weight) : null,
            coach_cue: ex.coach_cue,
            logged_sets: logs.length,
            avg_logged_weight: avgW,
            max_logged_weight: maxW,
            avg_logged_reps: avgR,
          };
        });

        return {
          day_index: wk.day_index,
          title: wk.title,
          is_completed: wk.is_completed,
          exercises,
        };
      });

      if (previousDays.length === 0 && templateDays) {
        draftDays = templateDays;
      } else {
        const result = generateNextWeekDraft({
          classType,
          targetWeekNumber,
          previousPhaseName: prevWeek.phase_name,
          targetPhaseName: targetWeek.phase_name,
          previousDays,
          latestHealthScore: latestVit,
          phaseTemplateDays: templateDays,
        });
        draftDays = result.days;
        suggestionPayload = result.suggestion as unknown as Record<string, unknown>;
      }
    }

    const parsedDays = WeekDaysSchema.safeParse(draftDays);
    if (!parsedDays.success || parsedDays.data.length === 0 ||
        parsedDays.data.some((day) => day.exercises.length === 0)) {
      return NextResponse.json(
        { error: 'Không có template hoặc giáo án hợp lệ để tạo tuần.' },
        { status: 400 },
      );
    }

    const { data, error } = await supabase.rpc('coach_save_program_week', {
      p_week_id: targetWeek.id,
      p_days: parsedDays.data,
      p_coach_note: targetWeek.coach_note ?? undefined,
      p_replace: true,
      p_system_suggestion: suggestionPayload as Database['public']['Tables']['program_weeks']['Update']['system_suggestion_json'],
    });
    if (error) {
      console.error('generate-week database error:', error);
      const failure = getWeekWriteError(error);
      return NextResponse.json({ error: failure.message }, { status: failure.status });
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Invalid week write result');
    }

    return NextResponse.json({ ok: true, ...data });
  } catch (err) {
    console.error('generate-week error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
