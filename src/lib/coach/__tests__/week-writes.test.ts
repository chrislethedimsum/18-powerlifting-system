import test from 'node:test';
import assert from 'node:assert/strict';
import { getWeekWriteError, SaveWeekSchema, WeekDaysSchema } from '../week-writes.ts';

const weekId = '10000000-0000-4000-8000-000000000001';
const exercise = {
  order_index: 1,
  exercise_name: 'Competition Squat',
  is_main_quest: true,
  metric_type: 'RPE_PCT',
  target_sets: 3,
  target_reps: '5',
};
const day = { day_index: 1, title: 'Squat', exercises: [exercise] };

test('Week validation rejects duplicate days and exercise identities', () => {
  assert.equal(WeekDaysSchema.safeParse([day, day]).success, false);
  const id = '20000000-0000-4000-8000-000000000001';
  assert.equal(WeekDaysSchema.safeParse([
    { ...day, id }, { ...day, id, day_index: 2 },
  ]).success, false);
  assert.equal(WeekDaysSchema.safeParse([
    { ...day, exercises: [{ ...exercise, id }, { ...exercise, id }] },
  ]).success, false);
});

test('Week validation allows empty drafts but rejects empty published programs', () => {
  assert.equal(SaveWeekSchema.safeParse({ weekId, days: [] }).success, true);
  assert.equal(SaveWeekSchema.safeParse({ weekId, days: [], publish: true }).success, false);
  assert.equal(SaveWeekSchema.safeParse({
    weekId, days: [{ ...day, exercises: [] }], publish: true,
  }).success, false);
  assert.equal(SaveWeekSchema.safeParse({ weekId, days: [day], publish: true }).success, true);
});

test('Week validation rejects blank exercises, negative weights and stale malformed IDs', () => {
  for (const changes of [
    { exercise_name: '  ' }, { target_reps: ' ' }, { target_weight: -5 },
    { id: 'stale-id' }, { target_sets: 16 },
  ]) {
    assert.equal(WeekDaysSchema.safeParse([
      { ...day, exercises: [{ ...exercise, ...changes }] },
    ]).success, false);
  }
});

test('Database conflicts and failures never become a success response', () => {
  const conflict = getWeekWriteError({ code: '55000', message: 'Đã có log tập' });
  assert.deepEqual(conflict, { status: 409, message: 'Đã có log tập' });
  assert.equal(getWeekWriteError({ code: '42501', message: 'denied' }).status, 403);
  assert.equal(getWeekWriteError({ code: 'P0002', message: 'missing' }).status, 404);
  assert.equal(getWeekWriteError({ code: '23514', message: 'constraint' }).status, 400);
  const failure = getWeekWriteError({ code: 'XX000', message: 'private database detail' });
  assert.equal(failure.status, 500);
  assert.equal(failure.message.includes('private database detail'), false);
});
