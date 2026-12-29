import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMacroSkeleton } from '../macro-skeleton.ts';
import { calculateHealthScore, getVitStatus } from '../health-rubric.ts';
import {
  calculateLevelFromXp,
  evaluatePenaltyRisk,
  getLevelProgress,
  getRankFromLevel,
} from '../gamification-engine.ts';
import { calculateE1RM, generateNextWeekDraft } from '../progression-engine.ts';

test('Macro skeleton matches 16-week phases for all 3 classes', () => {
  const fitness = buildMacroSkeleton('FITNESS');
  assert.equal(fitness.length, 16);
  assert.equal(fitness[0].phase_name, 'Hypertrophy');
  assert.equal(fitness[5].phase_name, 'Deload');
  assert.equal(fitness[6].phase_name, 'Higher Volume Hypertrophy');
  assert.equal(fitness[11].phase_name, 'Deload');
  assert.equal(fitness[15].phase_name, 'Super Pump');

  const sp = buildMacroSkeleton('STRENGTH_POWER');
  assert.equal(sp.length, 16);
  assert.equal(sp[5].phase_name, 'Deload');
  assert.equal(sp[6].phase_name, 'Strength');
  assert.equal(sp[10].phase_name, 'Deload');
  assert.equal(sp[11].phase_name, 'Power');
  assert.equal(sp[15].phase_name, 'Taper');

  const hybrid = buildMacroSkeleton('HYBRID');
  assert.equal(hybrid.length, 16);
  assert.equal(hybrid[0].phase_name, 'Base');
  assert.equal(hybrid[5].phase_name, 'Deload');
  assert.equal(hybrid[6].phase_name, 'Hybrid');
  assert.equal(hybrid[11].phase_name, 'Deload');
  assert.equal(hybrid[12].phase_name, 'Peak');
});

test('Overall Health rubric formula rounds to 1 decimal place', () => {
  assert.equal(calculateHealthScore({ sleep: 10, stress: 10, fatigue: 10, soreness: 10 }), 100);
  assert.equal(calculateHealthScore({ sleep: 8, stress: 7, fatigue: 8, soreness: 8 }), 77.5);
  assert.equal(calculateHealthScore({ sleep: 5, stress: 5, fatigue: 6, soreness: 6 }), 55);
  assert.equal(calculateHealthScore({ sleep: 2, stress: 2, fatigue: 0, soreness: 2 }), 15);
  assert.equal(getVitStatus(77.5).code, 'OPTIMAL');
  assert.equal(getVitStatus(60).code, 'STABLE');
  assert.equal(getVitStatus(48).code, 'FATIGUE_ALERT');
});

test('Gamification level, rank curve, and penalty evaluation', () => {
  assert.equal(calculateLevelFromXp(0), 1);
  assert.equal(getRankFromLevel(1), 'E');
  assert.equal(getRankFromLevel(5), 'D');
  assert.equal(getRankFromLevel(10), 'C');
  assert.equal(getRankFromLevel(16), 'B');
  assert.equal(getRankFromLevel(23), 'A');
  assert.equal(getRankFromLevel(31), 'S');

  const prog = getLevelProgress(200);
  assert.equal(prog.level >= 2, true);
  assert.equal(prog.progressPct >= 0 && prog.progressPct <= 100, true);

  assert.equal(evaluatePenaltyRisk({ missedWorkoutsThisWeek: 2, checkinOverdue: false }).shouldTrigger, true);
  assert.equal(evaluatePenaltyRisk({ missedWorkoutsThisWeek: 1, checkinOverdue: false }).shouldTrigger, false);
});

test('Progression engine handles overload, stabilize, and fatigue alert', () => {
  assert.equal(calculateE1RM(100, 5), 116.67);
  assert.equal(calculateE1RM(140, 1), 140);

  const baseDays = [
    {
      day_index: 1,
      title: 'Day 1: Squat',
      is_completed: true,
      exercises: [
        {
          workout_day_index: 1,
          workout_title: 'Day 1: Squat',
          order_index: 1,
          exercise_name: 'Competition Squat',
          is_main_quest: true,
          metric_type: 'RPE_PCT' as const,
          target_sets: 4,
          target_reps: '5',
          target_intensity: '75% 1RM / RPE 8',
          target_weight: 120,
          coach_cue: 'Depth check',
          logged_sets: 4,
          avg_logged_weight: 120,
          max_logged_weight: 120,
          avg_logged_reps: 5,
        },
      ],
    },
  ];

  // Optimal VIT >= 75 -> +2.5kg
  const overload = generateNextWeekDraft({
    classType: 'STRENGTH_POWER',
    targetWeekNumber: 2,
    previousPhaseName: 'Hypertrophy',
    targetPhaseName: 'Hypertrophy',
    previousDays: baseDays,
    latestHealthScore: 82.5,
  });
  assert.equal(overload.suggestion.status, 'PROGRESSIVE_OVERLOAD');
  assert.equal(overload.days[0].exercises[0].target_weight, 122.5);

  // Mid VIT 62 -> stabilize
  const stable = generateNextWeekDraft({
    classType: 'STRENGTH_POWER',
    targetWeekNumber: 2,
    previousPhaseName: 'Hypertrophy',
    targetPhaseName: 'Hypertrophy',
    previousDays: baseDays,
    latestHealthScore: 62,
  });
  assert.equal(stable.suggestion.status, 'STABILIZE');
  assert.equal(stable.days[0].exercises[0].target_weight, 120);

  // Low VIT < 55 -> Fatigue Alert & deloaded target weight
  const fatigue = generateNextWeekDraft({
    classType: 'STRENGTH_POWER',
    targetWeekNumber: 2,
    previousPhaseName: 'Hypertrophy',
    targetPhaseName: 'Hypertrophy',
    previousDays: baseDays,
    latestHealthScore: 48,
  });
  assert.equal(fatigue.suggestion.status, 'FATIGUE_ALERT');
  assert.equal(fatigue.suggestion.fatigue_alert, true);
  assert.equal((fatigue.days[0].exercises[0].target_weight ?? 0) < 120, true);
});
