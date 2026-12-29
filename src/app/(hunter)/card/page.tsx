import React from 'react';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { fetchHunterOverview } from '@/lib/data/hunter-queries';
import {
  AchievementCardClient,
  type AchievementCardData,
} from '@/components/hunter/AchievementCardClient';
import type { RankCode } from '@/lib/types/domain';

export default async function HunterCardPage() {
  const { profile } = await requireAuthProfile();
  const supabase = await createClient();
  const overview = await fetchHunterOverview(supabase, profile.id);

  const now = new Date();
  const monthLabel = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  // Count workouts across accessible weeks
  let workoutsDone = 0;
  let workoutsTotal = 0;
  if (overview.activeCycle) {
    const accessibleIds = overview.weeks
      .filter((w) => w.status === 'published' || w.status === 'completed')
      .map((w) => w.id);
    if (accessibleIds.length > 0) {
      const { data: wks } = await supabase
        .from('workouts')
        .select('is_completed')
        .in('program_week_id', accessibleIds);
      workoutsTotal = wks?.length ?? 0;
      workoutsDone = (wks ?? []).filter((w) => w.is_completed).length;
    }
  }

  const checkinsAsc = overview.checkins.slice().reverse();
  const startBw = checkinsAsc[0] ? Number(checkinsAsc[0].bodyweight_kg) : null;
  const currentBw = overview.latestCheckin
    ? Number(overview.latestCheckin.bodyweight_kg)
    : null;
  const avgVit =
    overview.checkins.length > 0
      ? Math.round(
          (overview.checkins.reduce(
            (sum, c) => sum + Number(c.overall_health_score),
            0
          ) /
            overview.checkins.length) *
            10
        ) / 10
      : null;

  const isStrength =
    profile.class_type === 'STRENGTH_POWER' || profile.class_type === 'HYBRID';
  const highlightText = isStrength
    ? `e1RM tốt nhất — Squat ${overview.bestE1rm.squat || '--'}kg • Bench ${
        overview.bestE1rm.bench || '--'
      }kg • Deadlift ${overview.bestE1rm.deadlift || '--'}kg`
    : `Tổng Volume tích lũy ${overview.fitnessStats.totalVolumeKg.toLocaleString('vi-VN')}kg (${overview.fitnessStats.totalSetsLogged} sets)`;

  const cardData: AchievementCardData = {
    monthLabel,
    hunterName: profile.hunter_alias?.trim() || profile.full_name || 'Hunter',
    classType: profile.class_type || 'FITNESS',
    level: profile.current_level,
    rank: (profile.current_rank as RankCode) || 'E',
    activeTitle: profile.active_title,
    rankPosition: overview.leaderboardPosition?.rank ?? 1,
    totalHunters: overview.leaderboardPosition?.total ?? 1,
    workoutsDone,
    workoutsTotal,
    disciplinePct: overview.disciplinePct,
    startBw,
    currentBw,
    avgVit,
    prCount: overview.fitnessStats.prCount,
    streakWeeks: profile.streak_weeks,
    highlightText,
  };

  return (
    <div className="space-y-4">
      <header>
        <p className="font-hud text-xs font-bold tracking-widest uppercase text-[#00E5FF]">
          ACHIEVEMENT EXPORT
        </p>
        <h1 className="mt-1 font-hud text-xl font-bold text-white">
          XUẤT CARD THÀNH TÍCH THÁNG
        </h1>
      </header>
      <AchievementCardClient data={cardData} />
    </div>
  );
}
