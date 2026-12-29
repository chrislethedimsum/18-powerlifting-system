export type HealthMetricKey = 'sleep' | 'stress' | 'fatigue' | 'soreness';

export interface HealthRubricTier {
  label: string;
  rangeText: string;
  min: number;
  max: number;
  defaultValue: number;
  tone: 'optimal' | 'good' | 'caution' | 'danger';
}

export interface HealthMetricConfig {
  key: HealthMetricKey;
  title: string;
  minScore: number;
  maxScore: number;
  tiers: HealthRubricTier[];
}

export const HEALTH_RUBRIC: HealthMetricConfig[] = [
  {
    key: 'sleep',
    title: '1. Giấc ngủ',
    minScore: 1,
    maxScore: 10,
    tiers: [
      { label: 'Ngủ sâu, đủ 7–8 tiếng', rangeText: '9 → 10', min: 9, max: 10, defaultValue: 9, tone: 'optimal' },
      { label: 'Tương đối sâu, 6–7 tiếng', rangeText: '6 → 8', min: 6, max: 8, defaultValue: 7, tone: 'good' },
      { label: 'Ngủ hay gặp mơ, 4–6 tiếng', rangeText: '3 → 6', min: 3, max: 6, defaultValue: 5, tone: 'caution' },
      { label: 'Khó ngủ, hay mơ, ngủ dưới 4 tiếng', rangeText: '1 → 3', min: 1, max: 3, defaultValue: 2, tone: 'danger' },
    ],
  },
  {
    key: 'stress',
    title: '2. Stress',
    minScore: 1,
    maxScore: 10,
    tiers: [
      { label: 'Không có stress, luôn thư giãn và thoải mái', rangeText: '9 → 10', min: 9, max: 10, defaultValue: 9, tone: 'optimal' },
      { label: 'Có một chút stress, giải quyết nhanh và không ảnh hưởng tập luyện', rangeText: '6 → 8', min: 6, max: 8, defaultValue: 7, tone: 'good' },
      { label: 'Stress tương đối, ảnh hưởng nhỏ đến vừa cả tập lẫn sinh hoạt', rangeText: '3 → 6', min: 3, max: 6, defaultValue: 5, tone: 'caution' },
      { label: 'Stress nhiều, khó giải quyết nhanh, ảnh hưởng nặng', rangeText: '1 → 3', min: 1, max: 3, defaultValue: 2, tone: 'danger' },
    ],
  },
  {
    key: 'fatigue',
    title: '3. Sự mệt mỏi',
    minScore: 0,
    maxScore: 10,
    tiers: [
      { label: 'Tràn đầy năng lượng', rangeText: '9 → 10', min: 9, max: 10, defaultValue: 9, tone: 'optimal' },
      { label: 'Khá khỏe nhưng không hứng thú một số công việc', rangeText: '6 → 8', min: 6, max: 8, defaultValue: 7, tone: 'good' },
      { label: 'Khá mệt, cảm thấy không ổn nhưng vẫn cố làm', rangeText: '3 → 6', min: 3, max: 6, defaultValue: 5, tone: 'caution' },
      { label: 'Mệt mỏi thể chất lẫn tinh thần liên miên, phải đổi giáo án', rangeText: '0 → 3', min: 0, max: 3, defaultValue: 2, tone: 'danger' },
    ],
  },
  {
    key: 'soreness',
    title: '4. Mức độ đau mỏi',
    minScore: 1,
    maxScore: 10,
    tiers: [
      { label: 'Không đau mỏi, vận động thoải mái', rangeText: '9 → 10', min: 9, max: 10, defaultValue: 9, tone: 'optimal' },
      { label: 'Chút đau mỏi, không ảnh hưởng nhiều, chấp nhận được', rangeText: '6 → 8', min: 6, max: 8, defaultValue: 7, tone: 'good' },
      { label: 'Đau mỏi nhiều nơi, giảm sức mạnh & hiệu quả tập', rangeText: '3 → 6', min: 3, max: 6, defaultValue: 5, tone: 'caution' },
      { label: 'Chấn thương, giảm sức mạnh nhiều, cần nghỉ ngơi', rangeText: '1 → 3', min: 1, max: 3, defaultValue: 2, tone: 'danger' },
    ],
  },
];

export interface HealthScoreInput {
  sleep: number;
  stress: number;
  fatigue: number;
  soreness: number;
}

export function calculateHealthScore({ sleep, stress, fatigue, soreness }: HealthScoreInput): number {
  const raw = ((sleep + stress + fatigue + soreness) / 40) * 100;
  return Math.round(raw * 10) / 10;
}

export function getVitStatus(score: number): {
  code: 'OPTIMAL' | 'STABLE' | 'FATIGUE_ALERT';
  label: string;
  colorClass: string;
} {
  if (score >= 75) {
    return {
      code: 'OPTIMAL',
      label: 'Thể trạng tối ưu — Sẵn sàng tăng tiến',
      colorClass: 'text-[#22C55E]',
    };
  }
  if (score >= 55) {
    return {
      code: 'STABLE',
      label: 'Ổn định — Nên giữ tải hoặc tăng nhẹ',
      colorClass: 'text-[#F59E0B]',
    };
  }
  return {
    code: 'FATIGUE_ALERT',
    label: '[FATIGUE ALERT] Nguy cơ quá tải — Cần giảm tải',
    colorClass: 'text-[#EF4444]',
  };
}
