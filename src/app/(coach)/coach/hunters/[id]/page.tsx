import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { requireCoachProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import {
  HunterWorkspaceClient,
  type WorkspaceWeek,
} from '@/components/coach/HunterWorkspaceClient';
import type { MetricType, WeekSystemSuggestion } from '@/lib/types/domain';

export default async function CoachHunterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { profile: coachProfile } = await requireCoachProfile();
  const { id: hunterId } = await params;
  const supabase = await createClient();

  const { data: hunter } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', hunterId)
    .maybeSingle();

  if (!hunter) {
    notFound();
  }

  const { data: cycle } = await supabase
    .from('program_cycles')
    .select('*')
    .eq('hunter_id', hunterId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  let workspaceWeeks: WorkspaceWeek[] = [];

  if (cycle) {
    const { data: weekRows } = await supabase
      .from('program_weeks')
      .select('*, workouts(*, workout_exercises(*, exercise_logs(*)))')
      .eq('cycle_id', cycle.id)
      .order('week_number', { ascending: true });

    workspaceWeeks = (weekRows ?? []).map((w) => {
      const workoutsRaw = Array.isArray(w.workouts) ? w.workouts : [];
      const workouts = workoutsRaw
        .slice()
        .sort((a, b) => a.day_index - b.day_index)
        .map((wk) => {
          const exRaw = Array.isArray(wk.workout_exercises) ? wk.workout_exercises : [];
          const exercises = exRaw
            .slice()
            .sort((a, b) => a.order_index - b.order_index)
            .map((ex) => {
              const logs = Array.isArray(ex.exercise_logs) ? ex.exercise_logs : [];
              const sortedLogs = logs.slice().sort((a, b) => a.set_number - b.set_number);
              const logsSummary =
                sortedLogs.length > 0
                  ? sortedLogs
                      .map(
                        (l) =>
                          `${l.actual_weight}×${l.actual_reps}${
                            l.actual_rir_rpe !== null ? ` @${l.actual_rir_rpe}` : ''
                          }`
                      )
                      .join(', ')
                  : null;
              return {
                id: ex.id,
                order_index: ex.order_index,
                exercise_name: ex.exercise_name,
                is_main_quest: ex.is_main_quest,
                metric_type: ex.metric_type as MetricType,
                target_sets: ex.target_sets,
                target_reps: ex.target_reps,
                target_intensity: ex.target_intensity,
                target_weight: ex.target_weight ? Number(ex.target_weight) : null,
                coach_cue: ex.coach_cue,
                logs_summary: logsSummary,
              };
            });

          return {
            id: wk.id,
            day_index: wk.day_index,
            title: wk.title,
            is_completed: wk.is_completed,
            exercises,
          };
        });

      return {
        id: w.id,
        week_number: w.week_number,
        phase_name: w.phase_name,
        status: w.status,
        coach_note: w.coach_note,
        system_suggestion_json: w.system_suggestion_json as unknown as WeekSystemSuggestion | null,
        workouts,
      };
    });
  }

  const [checkinsRes, photosRes, notesRes] = await Promise.all([
    cycle
      ? supabase
          .from('weekly_checkins')
          .select('*')
          .eq('cycle_id', cycle.id)
          .order('week_number', { ascending: false })
      : Promise.resolve({ data: [] }),
    cycle
      ? supabase
          .from('progress_photos')
          .select('*')
          .eq('cycle_id', cycle.id)
          .order('week_number', { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase
      .from('coach_internal_notes')
      .select('*, profiles!coach_internal_notes_author_id_fkey(full_name)')
      .eq('hunter_id', hunterId)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  const internalNotes = (notesRes.data ?? []).map((n) => {
    const author = n.profiles as { full_name?: string } | null;
    return {
      ...n,
      author_name: author?.full_name ?? 'Coach',
    };
  });

  return (
    <div className="space-y-4">
      <Link
        href="/coach"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-[#00E5FF]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Quay lại Command Center
      </Link>

      <HunterWorkspaceClient
        hunter={hunter}
        cycle={cycle ?? null}
        weeks={workspaceWeeks}
        checkins={checkinsRes.data ?? []}
        photos={photosRes.data ?? []}
        internalNotes={internalNotes}
        coachId={coachProfile.id}
        isHeadCoach={coachProfile.role === 'head_coach'}
      />
    </div>
  );
}
