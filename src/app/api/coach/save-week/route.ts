import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getWeekWriteError, SaveWeekSchema } from '@/lib/coach/week-writes';

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims?.sub;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: coachProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle()
      .throwOnError();

    if (coachProfile?.role !== 'head_coach') {
      return NextResponse.json({ error: 'Head Coach privilege required' }, { status: 403 });
    }

    const parsed = SaveWeekSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu tuần không hợp lệ' }, { status: 400 });
    }

    const { weekId, coachNote, publish, days } = parsed.data;
    const { data, error } = await supabase.rpc('coach_save_program_week', {
      p_week_id: weekId,
      p_days: days,
      p_coach_note: coachNote ?? undefined,
      p_publish: publish,
    });

    if (error) {
      console.error('save-week database error:', error);
      const failure = getWeekWriteError(error);
      return NextResponse.json({ error: failure.message }, { status: failure.status });
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Invalid week write result');
    }

    return NextResponse.json({ ok: true, ...data });
  } catch (err) {
    console.error('save-week error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
