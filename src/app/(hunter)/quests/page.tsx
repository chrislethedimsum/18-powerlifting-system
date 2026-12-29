import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Circle, Dumbbell } from 'lucide-react';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { SystemHeaderTag, SystemPanel } from '@/components/system-ui/SystemPrimitives';

export default async function HunterQuestsPage() {
  const { profile } = await requireAuthProfile();
  const supabase = await createClient();

  const { data: cycle } = await supabase
    .from('program_cycles')
    .select('id, class_type')
    .eq('hunter_id', profile.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: weeks } = cycle
    ? await supabase
        .from('program_weeks')
        .select('*, workouts(*, workout_exercises(id, is_main_quest))')
        .eq('cycle_id', cycle.id)
        .in('status', ['published', 'completed'])
        .order('week_number', { ascending: false })
    : { data: [] };

  const visibleWeeks = weeks ?? [];

  return (
    <div className="space-y-4">
      <header>
        <p className="font-hud text-xs font-bold tracking-widest uppercase text-[#00E5FF]">
          TRAINING QUESTS
        </p>
        <h1 className="mt-1 font-hud text-xl font-bold text-white">
          NHIỆM VỤ TẬP LUYỆN
        </h1>
      </header>

      {visibleWeeks.length === 0 ? (
        <SystemPanel>
          <p className="py-6 text-center text-sm text-slate-300">
            Coach chưa Publish tuần tập nào. Hãy đợi `[THÔNG BÁO HỆ THỐNG]` khi Tuần 1 được phát hành!
          </p>
        </SystemPanel>
      ) : (
        visibleWeeks.map((wk) => {
          const workoutsRaw = Array.isArray(wk.workouts) ? wk.workouts : [];
          const workouts = workoutsRaw
            .slice()
            .sort((a, b) => a.day_index - b.day_index);

          return (
            <SystemPanel key={wk.id}>
              <SystemHeaderTag
                label={`TUẦN ${wk.week_number} • ${wk.phase_name}`}
                rightText={wk.status === 'completed' ? 'HOÀN THÀNH' : 'ĐANG MỞ'}
              />
              {wk.coach_note && (
                <p className="mt-2 rounded-lg border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-3 py-2 text-xs text-blue-200">
                  <strong>Coach Note:</strong> {wk.coach_note}
                </p>
              )}

              <ul className="mt-3 space-y-2.5">
                {workouts.map((day) => {
                  const exs = Array.isArray(day.workout_exercises)
                    ? day.workout_exercises
                    : [];
                  const mainCount = exs.filter((e) => e.is_main_quest).length;
                  return (
                    <li key={day.id}>
                      <Link
                        href={`/quests/${day.id}`}
                        className={`flex min-h-14 items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                          day.is_completed
                            ? 'border-[#22C55E]/40 bg-[#22C55E]/10'
                            : 'border-slate-700/80 bg-[#04070F]/75 hover:border-[#00E5FF]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {day.is_completed ? (
                            <CheckCircle2
                              className="h-5 w-5 shrink-0 text-[#22C55E]"
                              aria-hidden="true"
                            />
                          ) : (
                            <Circle
                              className="h-5 w-5 shrink-0 text-[#00E5FF]"
                              aria-hidden="true"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-hud text-sm font-bold text-white">
                              {day.title}
                            </p>
                            <p className="tabular-nums text-xs text-slate-400">
                              <Dumbbell className="mr-1 inline h-3 w-3" aria-hidden="true" />
                              {mainCount} Main Quest • {Math.max(0, exs.length - mainCount)} Side Quest
                            </p>
                          </div>
                        </div>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-slate-400"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </SystemPanel>
          );
        })
      )}
    </div>
  );
}
