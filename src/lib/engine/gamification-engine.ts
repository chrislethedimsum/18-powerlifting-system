import type { RankCode } from '@/lib/types/domain';

export const RANK_META: Record<
  RankCode,
  { label: string; color: string; glow: string; minLevel: number }
> = {
  E: { label: 'E-Rank Hunter', color: '#94A3B8', glow: 'rgba(148, 163, 184, 0.35)', minLevel: 1 },
  D: { label: 'D-Rank Hunter', color: '#22C55E', glow: 'rgba(34, 197, 94, 0.35)', minLevel: 5 },
  C: { label: 'C-Rank Hunter', color: '#3B82F6', glow: 'rgba(59, 130, 246, 0.45)', minLevel: 10 },
  B: { label: 'B-Rank Hunter', color: '#00E5FF', glow: 'rgba(0, 229, 255, 0.5)', minLevel: 16 },
  A: { label: 'A-Rank Hunter', color: '#F59E0B', glow: 'rgba(245, 158, 11, 0.5)', minLevel: 23 },
  S: { label: 'S-Rank Monarch', color: '#EF4444', glow: 'rgba(239, 68, 68, 0.55)', minLevel: 31 },
};

export function calculateLevelFromXp(totalXp: number): number {
  const safeXp = Math.max(0, totalXp);
  return Math.max(1, Math.floor(Math.sqrt(safeXp / 45)) + 1);
}

export function getXpFloorForLevel(level: number): number {
  if (level <= 1) return 0;
  return (level - 1) * (level - 1) * 45;
}

export function getRankFromLevel(level: number): RankCode {
  if (level >= 31) return 'S';
  if (level >= 23) return 'A';
  if (level >= 16) return 'B';
  if (level >= 10) return 'C';
  if (level >= 5) return 'D';
  return 'E';
}

export function getLevelProgress(totalXp: number): {
  level: number;
  rank: RankCode;
  currentLevelFloorXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpRequiredForNext: number;
  progressPct: number;
} {
  const safeXp = Math.max(0, totalXp);
  const level = calculateLevelFromXp(safeXp);
  const rank = getRankFromLevel(level);
  const currentLevelFloorXp = getXpFloorForLevel(level);
  const nextLevelXp = getXpFloorForLevel(level + 1);
  const xpIntoLevel = safeXp - currentLevelFloorXp;
  const xpRequiredForNext = Math.max(1, nextLevelXp - currentLevelFloorXp);
  const progressPct = Math.min(100, Math.max(0, Math.round((xpIntoLevel / xpRequiredForNext) * 100)));

  return {
    level,
    rank,
    currentLevelFloorXp,
    nextLevelXp,
    xpIntoLevel,
    xpRequiredForNext,
    progressPct,
  };
}

export function evaluatePenaltyRisk(params: {
  missedWorkoutsThisWeek: number;
  checkinOverdue: boolean;
}): { shouldTrigger: boolean; reason: string | null } {
  if (params.missedWorkoutsThisWeek >= 2 && params.checkinOverdue) {
    return {
      shouldTrigger: true,
      reason: 'Bỏ >= 2 buổi tập và trễ hạn Check-in tuần.',
    };
  }
  if (params.missedWorkoutsThisWeek >= 2) {
    return {
      shouldTrigger: true,
      reason: `Bỏ ${params.missedWorkoutsThisWeek} buổi tập trong tuần chưa báo Coach.`,
    };
  }
  if (params.checkinOverdue) {
    return {
      shouldTrigger: true,
      reason: 'Trễ deadline nộp Check-in Overall Health tuần.',
    };
  }
  return { shouldTrigger: false, reason: null };
}
