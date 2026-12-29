import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const temp = mkdtempSync(join(process.platform === 'darwin' ? '/tmp' : tmpdir(), 'powerlifting-db-'));
const binary = (name) => process.env.PG_BIN ? join(process.env.PG_BIN, name) : name;
const run = (name, args, options = {}) => execFileSync(binary(name), args, {
  encoding: 'utf8', timeout: 30_000, stdio: 'pipe', ...options,
});
const dataDir = join(temp, 'data');
// The unique socket directory isolates this server; TCP is disabled.
const connection = ['-X', '-h', temp, '-p', '55432', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1'];
let started = false;

function queryAsync(sql, onOutput = () => {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(binary('psql'), [...connection, '-At']);
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => child.kill('SIGTERM'), 10_000);
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
      onOutput(stdout);
    });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', (error) => { clearTimeout(timer); reject(error); });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(stdout);
      else reject(new Error(stderr || 'Concurrent database test failed or timed out'));
    });
    child.stdin.end(sql);
  });
}

try {
  run('initdb', ['-D', dataDir, '-U', 'postgres', '--no-locale', '--encoding=UTF8', '--auth=trust']);
  run('pg_ctl', ['-D', dataDir, '-l', join(temp, 'server.log'), '-o', `-F -h '' -k '${temp}' -p 55432`, '-w', 'start']);
  started = true;

  run('psql', connection, { input: readFileSync(join(root, 'supabase/tests/bootstrap.sql'), 'utf8') });
  for (const filename of readdirSync(join(root, 'supabase/migrations')).filter((name) => name.endsWith('.sql')).sort()) {
    run('psql', [...connection, '-f', join(root, 'supabase/migrations', filename)]);
    console.log(`Applied ${filename}`);
  }
  for (const filename of ['week_writes.sql', 'coach_workflows.sql']) {
    const output = run('psql', [...connection, '-q', '-f', join(root, 'supabase/tests', filename)]);
    console.log(output.trim());
  }

  const weekId = '00000000-0000-4000-8000-000000000022';
  const workoutId = '00000000-0000-4000-8000-000000000033';
  const days = run('psql', [...connection, '-At', '-c', `
    select jsonb_agg(to_jsonb(wk) || jsonb_build_object('exercises', (
      select jsonb_agg(to_jsonb(we)) from public.workout_exercises we where we.workout_id = wk.id
    ))) from public.workouts wk where wk.program_week_id = '${weekId}';
  `]).trim();
  let signalLocked;
  const locked = new Promise((resolve) => { signalLocked = resolve; });
  const completing = queryAsync(`
    begin;
    select id from public.workouts where id = '${workoutId}' for update;
    select 'workout-locked';
    select pg_sleep(0.3);
    set local role authenticated;
    set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
    select public.complete_workout_quest('${workoutId}');
    commit;
  `, (stdout) => { if (stdout.includes('workout-locked')) signalLocked(); });
  await Promise.race([locked, completing.then(() => { throw new Error('Workout was not locked'); })]);
  const saving = queryAsync(`
    begin;
    set local role authenticated;
    set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
    select public.coach_save_program_week('${weekId}', '${days.replaceAll(String.fromCharCode(39), String.fromCharCode(39, 39))}'::jsonb);
    commit;
  `);
  await Promise.all([completing, saving]);
  const status = run('psql', [...connection, '-At', '-c',
    `select status from public.program_weeks where id = '${weekId}'`]).trim();
  if (status !== 'completed') throw new Error('Concurrent save lost workout completion');
  console.log('PASS: Concurrent workout completion and coach save preserve completion without deadlock');
} catch (error) {
  if (error.stdout) console.log(error.stdout.toString().trim());
  if (error.code === 'ENOENT') {
    console.error('PostgreSQL binaries not found. Add them to PATH or set PG_BIN.');
  } else {
    console.error(error.stderr?.toString() || error.message);
  }
  process.exitCode = 1;
} finally {
  if (started) run('pg_ctl', ['-D', dataDir, '-m', 'immediate', '-w', 'stop']);
  rmSync(temp, { recursive: true, force: true });
}
