export type UserRole = 'head_coach' | 'assistant_coach' | 'hunter';

export type ClassType = 'FITNESS' | 'STRENGTH_POWER' | 'HYBRID';

export type RankCode = 'E' | 'D' | 'C' | 'B' | 'A' | 'S';

export type WeekStatus = 'locked' | 'draft' | 'published' | 'completed';

export type MetricType = 'RIR' | 'RPE_PCT';

export type OnboardingStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface MacroWeek {
  week_number: number;
  phase_name: string;
}

export interface TemplateExerciseItem {
  order_index: number;
  exercise_name: string;
  is_main_quest: boolean;
  metric_type: MetricType;
  target_sets: number;
  target_reps: string;
  target_intensity: string | null;
  target_weight?: number | null;
  coach_cue?: string | null;
}

export interface TemplateDayItem {
  day_index: number;
  title: string;
  exercises: TemplateExerciseItem[];
}

export interface ProgressionSuggestionItem {
  exercise_name: string;
  previous_weight: number | null;
  suggested_weight: number | null;
  previous_reps: string;
  suggested_reps: string;
  previous_intensity: string | null;
  suggested_intensity: string | null;
  set_delta: number;
  rationale: string;
}

export interface WeekSystemSuggestion {
  status: 'PROGRESSIVE_OVERLOAD' | 'STABILIZE' | 'FATIGUE_ALERT' | 'PHASE_TRANSITION';
  headline: string;
  summary: string;
  completion_rate: number;
  latest_vit: number | null;
  fatigue_alert: boolean;
  items: ProgressionSuggestionItem[];
}

export interface LeaderboardRow {
  rank_position: number;
  is_self: boolean;
  display_name: string;
  class_type: ClassType | null;
  current_level: number;
  current_rank: RankCode;
  month_xp: number;
  total_xp: number;
  streak_weeks: number;
  active_title: string | null;
  total_hunters: number;
}
