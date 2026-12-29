import type {
  ClassType,
  MetricType,
  ProgressionSuggestionItem,
  TemplateDayItem,
  WeekSystemSuggestion,
} from '@/lib/types/domain';

export function calculateE1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 100) / 100;
  return Math.round(weightKg * (1 + reps / 30) * 100) / 100;
}

export function roundToNearest25(weightKg: number): number {
  return Math.round(weightKg / 2.5) * 2.5;
}

export interface PreviousExerciseSummary {
  workout_day_index: number;
  workout_title: string;
  order_index: number;
  exercise_name: string;
  is_main_quest: boolean;
  metric_type: MetricType;
  target_sets: number;
  target_reps: string;
  target_intensity: string | null;
  target_weight: number | null;
  coach_cue: string | null;
  logged_sets: number;
  avg_logged_weight: number | null;
  max_logged_weight: number | null;
  avg_logged_reps: number | null;
}

export interface GenerateWeekInput {
  classType: ClassType;
  targetWeekNumber: number;
  previousPhaseName: string;
  targetPhaseName: string;
  previousDays: Array<{
    day_index: number;
    title: string;
    is_completed: boolean;
    exercises: PreviousExerciseSummary[];
  }>;
  latestHealthScore: number | null;
  phaseTemplateDays?: TemplateDayItem[] | null;
}

function adjustRirLabel(intensity: string | null, delta: number): string | null {
  if (!intensity) return null;
  const match = intensity.match(/RIR\s*(\d+(?:\.\d+)?)/i);
  if (!match) return intensity;
  const current = parseFloat(match[1]);
  const next = Math.max(0, Math.min(5, current + delta));
  return intensity.replace(/RIR\s*\d+(?:\.\d+)?/i, `RIR ${next}`);
}

function bumpRepRange(reps: string, delta: number): string {
  const rangeMatch = reps.match(/^(\d+)\s*-\s*(\d+)$/);
  if (rangeMatch) {
    const low = Math.max(1, parseInt(rangeMatch[1], 10) + delta);
    const high = Math.max(low, parseInt(rangeMatch[2], 10) + delta);
    return `${low}-${high}`;
  }
  const singleMatch = reps.match(/^(\d+)$/);
  if (singleMatch) {
    return String(Math.max(1, parseInt(singleMatch[1], 10) + delta));
  }
  return reps;
}

function isBarbellMainLift(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.includes('squat') ||
    lower.includes('bench') ||
    lower.includes('deadlift') ||
    lower.includes('overhead press') ||
    lower.includes('barbell') ||
    lower.includes('leg press') ||
    lower.includes('hack squat')
  );
}

export function generateNextWeekDraft(input: GenerateWeekInput): {
  days: TemplateDayItem[];
  suggestion: WeekSystemSuggestion;
} {
  const totalDays = input.previousDays.length || 1;
  const completedDays = input.previousDays.filter((d) => d.is_completed).length;

  const allExercises = input.previousDays.flatMap((d) => d.exercises);
  const totalTargetSets = allExercises.reduce((acc, ex) => acc + ex.target_sets, 0);
  const totalLoggedSets = allExercises.reduce((acc, ex) => acc + Math.min(ex.logged_sets, ex.target_sets), 0);
  const setCompletionRate = totalTargetSets > 0 ? totalLoggedSets / totalTargetSets : completedDays / totalDays;
  const completionRate = Math.round(setCompletionRate * 100);

  const missedSessions = totalDays - completedDays;
  const vit = input.latestHealthScore;
  const isPhaseTransition = input.previousPhaseName !== input.targetPhaseName;

  // Determine overall rule engine directive
  const fatigueAlert = (vit !== null && vit < 55) || missedSessions >= 2 || completionRate < 70;
  const canProgress = !fatigueAlert && completionRate >= 85 && (vit === null || vit >= 75);

  const suggestionItems: ProgressionSuggestionItem[] = [];

  // If entering a new phase and a matching template exists, hydrate structure from phase template
  if (isPhaseTransition && input.phaseTemplateDays && input.phaseTemplateDays.length > 0) {
    const previousBestByName = new Map<string, number>();
    for (const ex of allExercises) {
      const refWeight = ex.max_logged_weight ?? ex.target_weight;
      if (refWeight && refWeight > 0) {
        previousBestByName.set(ex.exercise_name.toLowerCase(), refWeight);
      }
    }

    const days: TemplateDayItem[] = input.phaseTemplateDays.map((day) => ({
      day_index: day.day_index,
      title: day.title,
      exercises: day.exercises.map((ex) => {
        const prevW = previousBestByName.get(ex.exercise_name.toLowerCase()) ?? ex.target_weight ?? null;
        let nextW = prevW;
        if (prevW && input.targetPhaseName === 'Deload') {
          nextW = roundToNearest25(prevW * 0.8);
        } else if (prevW && fatigueAlert) {
          nextW = roundToNearest25(prevW * 0.925);
        }

        suggestionItems.push({
          exercise_name: ex.exercise_name,
          previous_weight: prevW,
          suggested_weight: nextW,
          previous_reps: ex.target_reps,
          suggested_reps: ex.target_reps,
          previous_intensity: ex.target_intensity,
          suggested_intensity: ex.target_intensity,
          set_delta: 0,
          rationale:
            input.targetPhaseName === 'Deload'
              ? 'Chuyển sang tuần Deload — giảm tải ~20% để hồi phục CNS.'
              : `Áp dụng template Phase mới: ${input.targetPhaseName}.`,
        });

        return {
          ...ex,
          target_weight: nextW,
        };
      }),
    }));

    return {
      days,
      suggestion: {
        status: fatigueAlert ? 'FATIGUE_ALERT' : 'PHASE_TRANSITION',
        headline: fatigueAlert
          ? `[FATIGUE ALERT] Chuyển Phase ${input.targetPhaseName} kèm cảnh báo mỏi (VIT ${vit ?? 'N/A'})`
          : `[CHUYỂN PHASE] Khởi tạo ${input.targetPhaseName} từ Template chuẩn`,
        summary: `Bước từ ${input.previousPhaseName} → ${input.targetPhaseName}. Tỷ lệ hoàn thành tuần trước: ${completionRate}%, VIT: ${vit ?? 'Chưa check-in'}.`,
        completion_rate: completionRate,
        latest_vit: vit,
        fatigue_alert: fatigueAlert,
        items: suggestionItems,
      },
    };
  }

  // Otherwise clone previous week and apply deterministic progression rules
  const days: TemplateDayItem[] = input.previousDays.map((day) => ({
    day_index: day.day_index,
    title: day.title,
    exercises: day.exercises.map((ex) => {
      const baseWeight = ex.avg_logged_weight ?? ex.target_weight ?? null;
      let nextWeight = baseWeight;
      let nextReps = ex.target_reps;
      let nextIntensity = ex.target_intensity;
      let nextSets = ex.target_sets;
      let rationale = 'Giữ nguyên mức tạ để ổn định kỹ thuật.';

      if (fatigueAlert) {
        if (baseWeight && baseWeight > 0) {
          nextWeight = Math.max(2.5, roundToNearest25(baseWeight * 0.925));
        }
        if (!ex.is_main_quest && ex.target_sets > 2) {
          nextSets = ex.target_sets - 1;
        }
        rationale = '[FATIGUE ALERT] Giảm ~7.5% tạ / cắt 1 set bổ trợ do VIT thấp hoặc thiếu buổi.';
      } else if (canProgress) {
        if (baseWeight && baseWeight > 0 && (ex.is_main_quest || isBarbellMainLift(ex.exercise_name))) {
          const bumped = roundToNearest25(baseWeight * 1.025);
          nextWeight = bumped > baseWeight ? bumped : baseWeight + 2.5;
          rationale = 'Hoàn thành tốt & VIT ≥ 75 → Đề xuất tăng +2.5kg (+2.5%).';
        } else if (ex.metric_type === 'RIR') {
          const adjustedRir = adjustRirLabel(ex.target_intensity, -1);
          if (adjustedRir && adjustedRir !== ex.target_intensity) {
            nextIntensity = adjustedRir;
            rationale = 'Đủ chỉ tiêu & VIT ≥ 75 → Siết thêm 1 RIR.';
          } else {
            nextReps = bumpRepRange(ex.target_reps, 1);
            rationale = 'Đủ chỉ tiêu & VIT ≥ 75 → Tăng +1 rep mỗi set.';
          }
        } else {
          nextReps = bumpRepRange(ex.target_reps, 1);
          rationale = 'Đủ chỉ tiêu & VIT ≥ 75 → Tăng +1 rep hoặc giữ chắc kỹ thuật.';
        }
      } else {
        rationale =
          vit !== null && vit >= 55 && vit < 75
            ? 'VIT 55–74: Giữ nguyên tạ để ổn định thích nghi.'
            : 'Chưa hoàn thành đủ khối lượng tuần trước: giữ nguyên tải.';
      }

      suggestionItems.push({
        exercise_name: ex.exercise_name,
        previous_weight: baseWeight,
        suggested_weight: nextWeight,
        previous_reps: ex.target_reps,
        suggested_reps: nextReps,
        previous_intensity: ex.target_intensity,
        suggested_intensity: nextIntensity,
        set_delta: nextSets - ex.target_sets,
        rationale,
      });

      return {
        order_index: ex.order_index,
        exercise_name: ex.exercise_name,
        is_main_quest: ex.is_main_quest,
        metric_type: ex.metric_type,
        target_sets: nextSets,
        target_reps: nextReps,
        target_intensity: nextIntensity,
        target_weight: nextWeight,
        coach_cue: ex.coach_cue,
      };
    }),
  }));

  let status: WeekSystemSuggestion['status'] = 'STABILIZE';
  let headline = '[HỆ THỐNG] Duy trì tải ổn định';
  if (fatigueAlert) {
    status = 'FATIGUE_ALERT';
    headline = '[FATIGUE ALERT] Cảnh báo quá tải — Đề xuất giảm tải & volume';
  } else if (canProgress) {
    status = 'PROGRESSIVE_OVERLOAD';
    headline = '[GỢI Ý TĂNG TIẾN] Sẵn sàng nâng tải +2.5% / +2.5kg';
  }

  return {
    days,
    suggestion: {
      status,
      headline,
      summary: `Hoàn thành tuần trước: ${completionRate}% (${completedDays}/${totalDays} buổi) • Overall Health (VIT): ${vit ?? 'Chưa nộp'}.`,
      completion_rate: completionRate,
      latest_vit: vit,
      fatigue_alert: fatigueAlert,
      items: suggestionItems,
    },
  };
}
