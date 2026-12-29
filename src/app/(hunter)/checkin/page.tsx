import React from 'react';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { CheckinClient } from '@/components/hunter/CheckinClient';
import { SystemPanel } from '@/components/system-ui/SystemPrimitives';

export default async function HunterCheckinPage() {
  const { profile } = await requireAuthProfile();
  const supabase = await createClient();

  const { data: cycle } = await supabase
    .from('program_cycles')
    .select('id')
    .eq('hunter_id', profile.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!cycle) {
    return (
      <SystemPanel>
        <p className="py-6 text-center text-sm text-slate-300">
          Chưa có chu kỳ 16 tuần đang hoạt động.
        </p>
      </SystemPanel>
    );
  }

  const [weeksRes, checkinsRes, photosRes] = await Promise.all([
    supabase
      .from('program_weeks')
      .select('week_number, status')
      .eq('cycle_id', cycle.id)
      .in('status', ['published', 'completed'])
      .order('week_number', { ascending: true }),
    supabase
      .from('weekly_checkins')
      .select('*')
      .eq('cycle_id', cycle.id)
      .order('week_number', { ascending: false }),
    supabase
      .from('progress_photos')
      .select('*')
      .eq('cycle_id', cycle.id)
      .order('week_number', { ascending: false }),
  ]);

  const publishedWeeks = weeksRes.data ?? [];
  const availableWeeks =
    publishedWeeks.length > 0
      ? publishedWeeks.map((w) => w.week_number)
      : [1, 2];

  const defaultWeek =
    publishedWeeks.find((w) => w.status === 'published')?.week_number ??
    availableWeeks[availableWeeks.length - 1];

  return (
    <CheckinClient
      hunterId={profile.id}
      cycleId={cycle.id}
      defaultWeek={defaultWeek}
      availableWeeks={availableWeeks}
      existingCheckins={checkinsRes.data ?? []}
      existingPhotos={photosRes.data ?? []}
    />
  );
}
