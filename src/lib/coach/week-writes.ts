import { z } from 'zod';

const ExerciseSchema = z.object({
  id: z.string().uuid().optional(),
  order_index: z.number().int().min(1),
  exercise_name: z.string().trim().min(1),
  is_main_quest: z.boolean(),
  metric_type: z.enum(['RIR', 'RPE_PCT']),
  target_sets: z.number().int().min(1).max(15),
  target_reps: z.string().trim().min(1),
  target_intensity: z.string().nullable().default(null),
  target_weight: z.number().nonnegative().nullable().default(null),
  coach_cue: z.string().nullable().default(null),
});

export const WeekDaysSchema = z.array(z.object({
  id: z.string().uuid().optional(),
  day_index: z.number().int().min(1).max(7),
  title: z.string().trim().min(1),
  exercises: z.array(ExerciseSchema),
})).max(7).superRefine((days, ctx) => {
  const dayIndexes = new Set<number>();
  const workoutIds = new Set<string>();
  const exerciseIds = new Set<string>();

  for (const [index, day] of days.entries()) {
    if (dayIndexes.has(day.day_index) || (day.id && workoutIds.has(day.id))) {
      ctx.addIssue({ code: 'custom', path: [index], message: 'Ngày tập bị trùng' });
    }
    dayIndexes.add(day.day_index);
    if (day.id) workoutIds.add(day.id);

    for (const [exerciseIndex, exercise] of day.exercises.entries()) {
      if (exercise.id && exerciseIds.has(exercise.id)) {
        ctx.addIssue({
          code: 'custom',
          path: [index, 'exercises', exerciseIndex, 'id'],
          message: 'Bài tập bị trùng',
        });
      }
      if (exercise.id) exerciseIds.add(exercise.id);
    }
  }
});

export const SaveWeekSchema = z.object({
  weekId: z.string().uuid(),
  coachNote: z.string().nullable().optional(),
  publish: z.boolean().default(false),
  days: WeekDaysSchema,
}).refine(
  ({ publish, days }) => !publish || (days.length > 0 && days.every((day) => day.exercises.length > 0)),
  { message: 'Cần có ngày tập và bài tập trước khi xuất bản', path: ['days'] },
);

export function getWeekWriteError(error: { code?: string; message: string }) {
  if (error.code === '42501') return { status: 403, message: 'Head Coach privilege required' };
  if (error.code === 'P0002') return { status: 404, message: 'Không tìm thấy tuần tập' };
  if (['55000', '23505', '23503'].includes(error.code ?? '')) {
    return { status: 409, message: error.message };
  }
  if (error.code?.startsWith('22') || ['23502', '23514'].includes(error.code ?? '')) {
    return { status: 400, message: 'Dữ liệu tuần không hợp lệ' };
  }
  return { status: 500, message: 'Không thể lưu giáo án. Vui lòng thử lại.' };
}
