import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Camera,
  ClipboardCheck,
  Dumbbell,
  Flame,
  TrendingUp,
} from 'lucide-react';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { fetchHunterOverview, formatClassLabel } from '@/lib/data/hunter-queries';
import { getLevelProgress } from '@/lib/engine/gamification-engine';
import {
  ClassBadge,
  PenaltyZoneBanner,
  RankBadge,
  SystemHeaderTag,
  SystemPanel,
} from '@/components/system-ui/SystemPrimitives';
import { StatusTrendChart } from '@/components/hunter/StatusCharts';
import type { RankCode } from '@/lib/types/domain';

export default async function HunterStatusPage() {
  const { profile } = await requireAuthProfile();
  const supabase = await createClient();
  const overview = await fetchHunterOverview(supabase, profile.id);

  const progress = getLevelProgress(profile.current_xp);
  const displayName = profile.hunter_alias?.trim()
    ? `${profile.full_name} ("${profile.hunter_alias}")`
    : profile.full_name;

  const nextWorkout = overview.currentWorkouts.find((w) => !w.is_completed) ?? null;
  const currentWeekNum = overview.currentWeek?.week_number ?? 1;
  const isEvenWeek = currentWeekNum % 2 === 0;
  const latestVit = overview.latestCheckin?.overall_health_score ?? null;
  const latestBw = overview.latestCheckin?.bodyweight_kg ?? null;
  const prevBw = overview.previousCheckin?.bodyweight_kg ?? null;
  const bwDelta =
    latestBw !== null && prevBw !== null
      ? Math.round((Number(latestBw) - Number(prevBw)) * 10) / 10
      : null;

  const chartData = overview.checkins
    .slice()
    .reverse()
    .map((c) => ({
      week: `W${c.week_number}`,
      vit: Number(c.overall_health_score),
      bw: Number(c.bodyweight_kg),
    }));

  const isStrengthOrHybrid =
    profile.class_type === 'STRENGTH_POWER' || profile.class_type === 'HYBRID';

  return (
    <div className="space-y-4">
      {profile.is_in_penalty_zone && (
        <PenaltyZoneBanner reason={profile.penalty_reason} />
      )}

      {/* Status Identity Window */}
      <SystemPanel>
        <SystemHeaderTag
          label="STATUS WINDOW"
          rightText={
            overview.currentWeek
              ? `TUẦN ${overview.currentWeek.week_number}/16 • ${overview.currentWeek.phase_name.toUpperCase()}`
              : 'CHU KỲ 16 TUẦN'
          }
        />

        <div className="mt-3 flex items-start gap-3">
          <RankBadge rank={(profile.current_rank as RankCode) || 'E'} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-hud text-lg font-bold text-white">
              {displayName}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <ClassBadge classType={profile.class_type} />
              {profile.active_title && (
                <span className="inline-flex items-center gap-1 rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2 py-0.5 font-hud text-[11px] font-semibold text-[#F59E0B]">
                  <Award className="h-3 w-3" aria-hidden="true" />
                  {profile.active_title}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Level & XP Bar */}
        <div className="mt-4 rounded-lg border border-slate-800 bg-[#04070F]/75 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="tabular-nums font-hud font-bold text-[#00E5FF]">
              LV. {progress.level}
            </span>
            <span className="tabular-nums text-slate-300">
              {progress.xpIntoLevel} / {progress.xpRequiredForNext} XP (Tổng: {profile.current_xp})
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#00E5FF] shadow-[0_0_12px_rgba(0,229,255,0.6)]"
              style={{ width: `${progress.progressPct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
              Streak:{' '}
              <strong className="tabular-nums text-white">
                {profile.streak_weeks} tuần
              </strong>
              {profile.is_in_penalty_zone && ' (Đang khóa)'}
            </span>
            {overview.leaderboardPosition && (
              <Link href="/leaderboard" className="tabular-nums text-[#00E5FF] hover:underline">
                Hạng #{overview.leaderboardPosition.rank}/{overview.leaderboardPosition.total}
              </Link>
            )}
          </div>
        </div>
      </SystemPanel>

      {/* Core System Stats */}
      <div className="grid grid-cols-2 gap-2.5">
        <SystemPanel className="p-3">
          <p className="font-hud text-[11px] font-semibold tracking-wider text-slate-400">
            PROG • TIẾN BỘ TUẦN
          </p>
          <p className="tabular-nums mt-1 font-hud text-2xl font-bold text-[#00E5FF]">
            {overview.weeklyProgPct}%
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {overview.fitnessStats.prCount} PRs đã phá
          </p>
        </SystemPanel>

        <SystemPanel className="p-3">
          <p className="font-hud text-[11px] font-semibold tracking-wider text-slate-400">
            DISC • KỶ LUẬT
          </p>
          <p className="tabular-nums mt-1 font-hud text-2xl font-bold text-[#22C55E]">
            {overview.disciplinePct}%
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">Tỷ lệ hoàn thành buổi</p>
        </SystemPanel>

        <SystemPanel className="p-3">
          <p className="font-hud text-[11px] font-semibold tracking-wider text-slate-400">
            VIT • OVERALL HEALTH
          </p>
          <p
            className={`tabular-nums mt-1 font-hud text-2xl font-bold ${
              latestVit === null
                ? 'text-slate-400'
                : Number(latestVit) >= 75
                  ? 'text-[#22C55E]'
                  : Number(latestVit) >= 55
                    ? 'text-[#F59E0B]'
                    : 'text-[#EF4444]'
            }`}
          >
            {latestVit !== null ? `${latestVit}` : '--'}
            <span className="text-sm font-normal text-slate-400">/100</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {overview.latestCheckin ? `Tuần ${overview.latestCheckin.week_number}` : 'Chưa check-in'}
          </p>
        </SystemPanel>

        <SystemPanel className="p-3">
          <p className="font-hud text-[11px] font-semibold tracking-wider text-slate-400">
            BW • CÂN NẶNG
          </p>
          <p className="tabular-nums mt-1 font-hud text-2xl font-bold text-white">
            {latestBw !== null ? `${latestBw}kg` : '--'}
          </p>
          <p className="tabular-nums mt-0.5 text-[11px] text-slate-400">
            {bwDelta !== null
              ? `${bwDelta > 0 ? `+${bwDelta}` : bwDelta}kg so với tuần trước`
              : 'Cập nhật hàng tuần'}
          </p>
        </SystemPanel>
      </div>

      {/* Class Specialized Metrics */}
      <SystemPanel>
        <SystemHeaderTag
          label={`CHỈ SỐ CHUYÊN BIỆT • ${formatClassLabel(profile.class_type)}`}
        />
        {isStrengthOrHybrid ? (
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-slate-800 bg-[#04070F]/75 p-2.5">
              <p className="font-hud text-[10px] text-slate-400">SQUAT e1RM</p>
              <p className="tabular-nums mt-1 font-hud text-lg font-bold text-[#00E5FF]">
                {overview.bestE1rm.squat > 0 ? `${overview.bestE1rm.squat}kg` : '--'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#04070F]/75 p-2.5">
              <p className="font-hud text-[10px] text-slate-400">BENCH e1RM</p>
              <p className="tabular-nums mt-1 font-hud text-lg font-bold text-[#3B82F6]">
                {overview.bestE1rm.bench > 0 ? `${overview.bestE1rm.bench}kg` : '--'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#04070F]/75 p-2.5">
              <p className="font-hud text-[10px] text-slate-400">DEADLIFT e1RM</p>
              <p className="tabular-nums mt-1 font-hud text-lg font-bold text-[#22C55E]">
                {overview.bestE1rm.deadlift > 0 ? `${overview.bestE1rm.deadlift}kg` : '--'}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-slate-800 bg-[#04070F]/75 p-2.5">
              <p className="font-hud text-[10px] text-slate-400">TỔNG VOLUME</p>
              <p className="tabular-nums mt-1 font-hud text-base font-bold text-[#00E5FF]">
                {overview.fitnessStats.totalVolumeKg.toLocaleString('vi-VN')}kg
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#04070F]/75 p-2.5">
              <p className="font-hud text-[10px] text-slate-400">TỔNG SETS</p>
              <p className="tabular-nums mt-1 font-hud text-lg font-bold text-[#3B82F6]">
                {overview.fitnessStats.totalSetsLogged}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#04070F]/75 p-2.5">
              <p className="font-hud text-[10px] text-slate-400">KỶ LỤC PR</p>
              <p className="tabular-nums mt-1 font-hud text-lg font-bold text-[#22C55E]">
                {overview.fitnessStats.prCount}
              </p>
            </div>
          </div>
        )}
      </SystemPanel>

      {/* Active Quest CTA */}
      <SystemPanel>
        <SystemHeaderTag
          label="NHIỆM VỤ HIỆN TẠI"
          rightText={overview.currentWeek ? `Tuần ${overview.currentWeek.week_number}` : undefined}
        />

        {nextWorkout && overview.currentWeek?.status === 'published' ? (
          <div className="mt-3">
            <p className="font-hud text-base font-bold text-white">{nextWorkout.title}</p>
            <p className="tabular-nums mt-1 text-xs text-slate-400">
              {nextWorkout.main_quest_count} Main Quest •{' '}
              {Math.max(0, nextWorkout.exercise_count - nextWorkout.main_quest_count)} Side Quest
            </p>
            <Link
              href={`/quests/${nextWorkout.id}`}
              className="sys-glow-btn mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-4 font-hud text-sm font-bold tracking-wider uppercase text-[#00E5FF]"
            >
              <Dumbbell className="h-4 w-4" aria-hidden="true" />
              BẮT ĐẦU NHIỆM VỤ <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : overview.currentWeek?.status === 'draft' ? (
          <div className="mt-3 text-sm text-slate-300">
            Tuần {overview.currentWeek.week_number} đang được Coach hoàn thiện &amp; Publish. Kiểm tra lại sau hoặc nhắn Zalo Coach.
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            <p className="text-sm text-[#22C55E]">
              [NHIỆM VỤ HOÀN THÀNH] Bạn đã xong toàn bộ buổi tập của tuần hiện tại!
            </p>
            <Link
              href="/quests"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 font-hud text-xs font-bold uppercase text-slate-200 hover:border-[#00E5FF]"
            >
              Xem lại nhật ký bài tập
            </Link>
          </div>
        )}

        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-800 pt-3">
          <Link
            href="/checkin"
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#04070F]/70 px-3 text-xs font-medium text-slate-200 hover:border-[#00E5FF]"
          >
            <ClipboardCheck className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
            Check-in tuần
          </Link>
          <Link
            href="/checkin#photos"
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
              isEvenWeek
                ? 'border-[#F59E0B]/60 bg-[#F59E0B]/10 text-[#F59E0B]'
                : 'border-slate-700/80 bg-[#04070F]/70 text-slate-300'
            }`}
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            {isEvenWeek ? 'Side Quest: Ảnh W' + currentWeekNum : 'Ảnh 2 tuần'}
          </Link>
        </div>
      </SystemPanel>

      {/* Trend Chart */}
      <SystemPanel>
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-hud text-xs font-bold tracking-wider uppercase text-[#00E5FF]">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
            BIỂU ĐỒ VIT &amp; CÂN NẶNG
          </span>
          <span className="text-[11px] text-slate-400">16-Week Telemetry</span>
        </div>
        <StatusTrendChart data={chartData} />
      </SystemPanel>
    </div>
  );
}
