'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Award, Check, CheckCircle2, Flame, Minus, Plus, Trophy } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import { SystemPanel } from '@/components/system-ui/SystemPrimitives';

export interface QuestSetLog {
  set_number: number;
  actual_weight: number;
  actual_reps: number;
  actual_rir_rpe: number | null;
  e1rm: number | null;
  is_pr: boolean;
}

export interface PreviousSetRef {
  set_number: number;
  actual_weight: number;
  actual_reps: number;
  actual_rir_rpe: number | null;
}

export interface QuestExerciseItem {
  id: string;
  order_index: number;
  exercise_name: string;
  is_main_quest: boolean;
  metric_type: 'RIR' | 'RPE_PCT';
  target_sets: number;
  target_reps: string;
  target_intensity: string | null;
  target_weight: number | null;
  coach_cue: string | null;
  logs: QuestSetLog[];
  previousLogs: PreviousSetRef[];
}

interface SetInputState {
  weight: string;
  reps: string;
  rirRpe: string;
  saved: boolean;
  isPr: boolean;
  e1rm: number | null;
  saving: boolean;
}

function defaultRepsPlaceholder(targetReps: string, prev?: PreviousSetRef): string {
  if (prev) return String(prev.actual_reps);
  const firstNum = targetReps.match(/^\d+/);
  return firstNum ? firstNum[0] : '8';
}

function defaultIntensityPlaceholder(
  intensity: string | null,
  prev?: PreviousSetRef
): string {
  if (prev && prev.actual_rir_rpe !== null) return String(prev.actual_rir_rpe);
  const m = intensity?.match(/(?:RIR|RPE)\s*(\d+(?:\.\d+)?)/i);
  return m ? m[1] : '';
}

export function QuestLoggerClient({
  workoutId,
  workoutTitle,
  weekNumber,
  phaseName,
  isCompleted: initialCompleted,
  exercises,
}: {
  workoutId: string;
  workoutTitle: string;
  weekNumber: number;
  phaseName: string;
  isCompleted: boolean;
  exercises: QuestExerciseItem[];
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();

  const [isCompleted, setIsCompleted] = useState(initialCompleted);
  const [completingWorkout, setCompletingWorkout] = useState(false);

  const [inputs, setInputs] = useState<Record<string, SetInputState>>(() => {
    const initial: Record<string, SetInputState> = {};
    for (const ex of exercises) {
      for (let s = 1; s <= ex.target_sets; s++) {
        const key = `${ex.id}:${s}`;
        const existing = ex.logs.find((l) => l.set_number === s);
        initial[key] = {
          weight: existing ? String(existing.actual_weight) : '',
          reps: existing ? String(existing.actual_reps) : '',
          rirRpe:
            existing && existing.actual_rir_rpe !== null
              ? String(existing.actual_rir_rpe)
              : '',
          saved: Boolean(existing),
          isPr: existing?.is_pr ?? false,
          e1rm: existing?.e1rm ?? null,
          saving: false,
        };
      }
    }
    return initial;
  });

  const mainQuests = exercises.filter((e) => e.is_main_quest);
  const sideQuests = exercises.filter((e) => !e.is_main_quest);

  const totalSets = exercises.reduce((sum, ex) => sum + ex.target_sets, 0);
  const completedSets = Object.values(inputs).filter((v) => v.saved).length;

  function updateField(
    key: string,
    field: 'weight' | 'reps' | 'rirRpe',
    value: string
  ) {
    setInputs((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: value },
    }));
  }

  function nudgeWeight(key: string, delta: number, fallbackWeight: string) {
    const curr = inputs[key]?.weight || fallbackWeight || '0';
    const next = Math.max(0, Math.round((parseFloat(curr) + delta) * 10) / 10);
    updateField(key, 'weight', String(next));
  }

  async function saveSet(ex: QuestExerciseItem, setNumber: number) {
    const key = `${ex.id}:${setNumber}`;
    const prevLog =
      ex.previousLogs.find((l) => l.set_number === setNumber) ??
      ex.previousLogs[0];

    const fallbackWeight =
      ex.target_weight !== null
        ? String(ex.target_weight)
        : prevLog
          ? String(prevLog.actual_weight)
          : '';
    const fallbackReps = defaultRepsPlaceholder(ex.target_reps, prevLog);
    const fallbackRir = defaultIntensityPlaceholder(ex.target_intensity, prevLog);

    const rawState = inputs[key];
    const weightVal = parseFloat(rawState.weight || fallbackWeight);
    const repsVal = parseInt(rawState.reps || fallbackReps, 10);
    const rirStr = rawState.rirRpe || fallbackRir;
    const rirVal = rirStr ? parseFloat(rirStr) : null;

    if (Number.isNaN(weightVal) || weightVal < 0 || Number.isNaN(repsVal) || repsVal <= 0) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: 'Vui lòng nhập mức tạ (kg) và số reps hợp lệ.',
        tone: 'warning',
      });
      return;
    }

    setInputs((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        weight: String(weightVal),
        reps: String(repsVal),
        rirRpe: rirVal !== null ? String(rirVal) : '',
        saving: true,
      },
    }));

    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc('record_exercise_set', {
        p_workout_exercise_id: ex.id,
        p_set_number: setNumber,
        p_weight: weightVal,
        p_reps: repsVal,
        p_rir_rpe: rirVal ?? undefined,
      });

      if (error) throw error;
      const result = data as { e1rm?: number; is_pr?: boolean; xp_gained?: number } | null;

      setInputs((prev) => ({
        ...prev,
        [key]: {
          ...prev[key],
          saved: true,
          saving: false,
          isPr: Boolean(result?.is_pr),
          e1rm: result?.e1rm ?? null,
        },
      }));

      pushToast({
        title: result?.is_pr ? '[PHÁ KỶ LỤC PR!]' : '[NHIỆM VỤ HOÀN THÀNH]',
        message: result?.is_pr
          ? `${ex.exercise_name}: ${weightVal}kg × ${repsVal} (e1RM ${result.e1rm}kg)`
          : `${ex.exercise_name} — Set ${setNumber}: ${weightVal}kg × ${repsVal}`,
        xpDelta: result?.xp_gained ?? 0,
        tone: 'quest',
      });
    } catch (err: unknown) {
      setInputs((prev) => ({
        ...prev,
        [key]: { ...prev[key], saving: false },
      }));
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Không thể lưu set tập',
        tone: 'warning',
      });
    }
  }

  async function handleCompleteWorkout() {
    setCompletingWorkout(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc('complete_workout_quest', {
        p_workout_id: workoutId,
      });
      if (error) throw error;
      const result = data as { week_completed?: boolean; xp_gained?: number } | null;
      setIsCompleted(true);
      pushToast({
        title: result?.week_completed
          ? '[HOÀN TẤT TUẦN TẬP!]'
          : '[NHIỆM VỤ HOÀN THÀNH]',
        message: result?.week_completed
          ? `Bạn đã hoàn thành toàn bộ Tuần ${weekNumber}! Chuỗi Streak được ghi nhận.`
          : `Hoàn tất buổi tập ${workoutTitle}!`,
        xpDelta: result?.xp_gained ?? 0,
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Lỗi hoàn thành buổi tập',
        tone: 'warning',
      });
    } finally {
      setCompletingWorkout(false);
    }
  }

  function renderExerciseCard(ex: QuestExerciseItem) {
    const isRpe = ex.metric_type === 'RPE_PCT';
    return (
      <SystemPanel
        key={ex.id}
        className={ex.is_main_quest ? 'border-[#00E5FF]/45' : 'border-[#3B82F6]/30'}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span
              className={`inline-block rounded px-1.5 py-0.5 font-hud text-[10px] font-bold uppercase ${
                ex.is_main_quest
                  ? 'bg-[#00E5FF]/15 text-[#00E5FF]'
                  : 'bg-[#3B82F6]/15 text-blue-300'
              }`}
            >
              {ex.is_main_quest ? 'MAIN QUEST' : 'SIDE QUEST'}
            </span>
            <h2 className="mt-1 font-hud text-base font-bold text-white">
              {ex.exercise_name}
            </h2>
            <p className="tabular-nums text-xs text-slate-300">
              {ex.target_sets} sets × {ex.target_reps} reps
              {ex.target_intensity ? ` • ${ex.target_intensity}` : ''}
              {ex.target_weight ? ` • Mục tiêu ${ex.target_weight}kg` : ''}
            </p>
          </div>
        </div>

        {ex.coach_cue && (
          <p className="mt-2 rounded border border-slate-800 bg-[#04070F]/70 px-2.5 py-1.5 text-xs text-slate-300">
            <strong className="text-[#00E5FF]">Cue:</strong> {ex.coach_cue}
          </p>
        )}

        {ex.previousLogs.length > 0 && (
          <p className="tabular-nums mt-2 text-[11px] text-slate-400">
            Tuần trước:{' '}
            {ex.previousLogs
              .map(
                (l) =>
                  `${l.actual_weight}kg×${l.actual_reps}${
                    l.actual_rir_rpe !== null ? ` @${l.actual_rir_rpe}` : ''
                  }`
              )
              .join(' | ')}
          </p>
        )}

        <div className="mt-3 space-y-2">
          <div className="grid grid-cols-12 gap-1.5 px-1 font-hud text-[10px] uppercase text-slate-400">
            <div className="col-span-1">Set</div>
            <div className="col-span-4">Tạ (kg)</div>
            <div className="col-span-3">Reps</div>
            <div className="col-span-2">{isRpe ? 'RPE' : 'RIR'}</div>
            <div className="col-span-2 text-center">Lưu</div>
          </div>

          {Array.from({ length: ex.target_sets }, (_, i) => i + 1).map((setNum) => {
            const key = `${ex.id}:${setNum}`;
            const st = inputs[key];
            const prevLog =
              ex.previousLogs.find((l) => l.set_number === setNum) ??
              ex.previousLogs[0];

            const phWeight =
              ex.target_weight !== null
                ? String(ex.target_weight)
                : prevLog
                  ? String(prevLog.actual_weight)
                  : '0';
            const phReps = defaultRepsPlaceholder(ex.target_reps, prevLog);
            const phRir = defaultIntensityPlaceholder(ex.target_intensity, prevLog);

            return (
              <div
                key={key}
                className={`rounded-lg border p-1.5 transition ${
                  st.saved
                    ? 'border-[#22C55E]/50 bg-[#22C55E]/10'
                    : 'border-slate-800 bg-[#04070F]/80'
                }`}
              >
                <div className="grid grid-cols-12 items-center gap-1.5">
                  <div className="tabular-nums col-span-1 text-center font-hud text-xs font-bold text-slate-300">
                    {setNum}
                  </div>

                  <div className="col-span-4">
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`${ex.exercise_name} Set ${setNum} Tạ kg`}
                      placeholder={phWeight}
                      value={st.weight}
                      onChange={(e) => updateField(key, 'weight', e.target.value)}
                      className="tabular-nums min-h-11 w-full rounded-md border border-slate-700 bg-[#091122] px-2 text-center font-semibold text-white placeholder:text-slate-500 focus:border-[#00E5FF]"
                    />
                  </div>

                  <div className="col-span-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label={`${ex.exercise_name} Set ${setNum} Reps`}
                      placeholder={phReps}
                      value={st.reps}
                      onChange={(e) => updateField(key, 'reps', e.target.value)}
                      className="tabular-nums min-h-11 w-full rounded-md border border-slate-700 bg-[#091122] px-2 text-center font-semibold text-white placeholder:text-slate-500 focus:border-[#00E5FF]"
                    />
                  </div>

                  <div className="col-span-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`${ex.exercise_name} Set ${setNum} ${isRpe ? 'RPE' : 'RIR'}`}
                      placeholder={phRir || (isRpe ? '8' : '2')}
                      value={st.rirRpe}
                      onChange={(e) => updateField(key, 'rirRpe', e.target.value)}
                      className="tabular-nums min-h-11 w-full rounded-md border border-slate-700 bg-[#091122] px-1 text-center text-sm text-slate-200 placeholder:text-slate-500 focus:border-[#00E5FF]"
                    />
                  </div>

                  <div className="col-span-2 flex justify-center">
                    <button
                      type="button"
                      disabled={st.saving}
                      onClick={() => saveSet(ex, setNum)}
                      aria-label={`Hoàn thành Set ${setNum} ${ex.exercise_name}`}
                      className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border transition ${
                        st.saved
                          ? 'border-[#22C55E] bg-[#22C55E] text-[#04070F]'
                          : 'border-[#00E5FF]/60 bg-[#00E5FF]/15 text-[#00E5FF] active:scale-95'
                      }`}
                    >
                      <Check className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* 1-hand quick weight steppers + PR badge */}
                <div className="mt-1 flex items-center justify-between px-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => nudgeWeight(key, -2.5, phWeight)}
                      className="inline-flex h-8 items-center gap-0.5 rounded border border-slate-800 bg-[#091122] px-2 text-[11px] text-slate-400 hover:text-white"
                    >
                      <Minus className="h-3 w-3" /> 2.5kg
                    </button>
                    <button
                      type="button"
                      onClick={() => nudgeWeight(key, 2.5, phWeight)}
                      className="inline-flex h-8 items-center gap-0.5 rounded border border-slate-800 bg-[#091122] px-2 text-[11px] text-[#00E5FF] hover:border-[#00E5FF]/50"
                    >
                      <Plus className="h-3 w-3" /> 2.5kg
                    </button>
                  </div>

                  <div className="tabular-nums flex items-center gap-1.5 text-[11px]">
                    {st.e1rm && st.e1rm > 0 ? (
                      <span className="text-slate-400">e1RM: {st.e1rm}kg</span>
                    ) : null}
                    {st.isPr && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-[#F59E0B]/20 px-1.5 py-0.5 font-hud text-[10px] font-bold text-[#F59E0B]">
                        <Trophy className="h-3 w-3" /> PR
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </SystemPanel>
    );
  }

  return (
    <div className="space-y-4">
      <SystemPanel>
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-hud text-[11px] font-bold tracking-widest uppercase text-[#00E5FF]">
              TUẦN {weekNumber} • {phaseName}
            </p>
            <h1 className="font-hud text-xl font-bold text-white">{workoutTitle}</h1>
          </div>
          <div className="text-right">
            <span className="tabular-nums rounded-lg border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-2.5 py-1 font-hud text-xs font-bold text-[#00E5FF]">
              {completedSets}/{totalSets} SETS
            </span>
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          Mẹo 1 tay: Chạm thẳng nút <strong className="text-[#00E5FF]">✓</strong> để tự áp dụng số tạ/reps mờ từ tuần trước hoặc mục tiêu.
        </p>
      </SystemPanel>

      {mainQuests.length > 0 && (
        <div className="space-y-3">
          <p className="flex items-center gap-1.5 px-1 font-hud text-xs font-bold tracking-widest uppercase text-[#00E5FF]">
            <Flame className="h-4 w-4" aria-hidden="true" />
            MAIN QUESTS
          </p>
          {mainQuests.map(renderExerciseCard)}
        </div>
      )}

      {sideQuests.length > 0 && (
        <div className="space-y-3">
          <p className="flex items-center gap-1.5 px-1 font-hud text-xs font-bold tracking-widest uppercase text-blue-300">
            <Award className="h-4 w-4" aria-hidden="true" />
            SIDE QUESTS
          </p>
          {sideQuests.map(renderExerciseCard)}
        </div>
      )}

      <div className="pt-2">
        <button
          type="button"
          disabled={completingWorkout}
          onClick={handleCompleteWorkout}
          className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 font-hud text-sm font-bold tracking-wider uppercase transition ${
            isCompleted
              ? 'border border-[#22C55E] bg-[#22C55E]/20 text-[#22C55E]'
              : 'sys-glow-btn text-[#00E5FF]'
          }`}
        >
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          {completingWorkout
            ? 'ĐANG XÁC NHẬN...'
            : isCompleted
              ? 'ĐÃ HOÀN THÀNH BUỔI TẬP (CẬP NHẬT LẠI)'
              : 'HOÀN THÀNH BUỔI TẬP (+40 XP)'}
        </button>
      </div>
    </div>
  );
}
