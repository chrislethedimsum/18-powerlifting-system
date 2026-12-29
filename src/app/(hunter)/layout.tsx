import React from 'react';
import { redirect } from 'next/navigation';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import {
  HunterBottomNav,
  HunterTopBar,
  PendingAwakeningCard,
} from '@/components/hunter/HunterBottomNav';

export default async function HunterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireAuthProfile();

  if (profile.role === 'head_coach' || profile.role === 'assistant_coach') {
    redirect('/coach');
  }

  const displayName = profile.hunter_alias?.trim() || profile.full_name || 'Hunter';

  if (profile.onboarding_status !== 'approved') {
    const supabase = await createClient();
    const { data: latestSub } = await supabase
      .from('onboarding_submissions')
      .select('coach_decision_note')
      .eq('hunter_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    return (
      <div className="min-h-dvh flex flex-col">
        <HunterTopBar hunterName={displayName} rank={profile.current_rank} />
        <main className="flex-1">
          <PendingAwakeningCard
            fullName={displayName}
            classType={profile.class_type}
            status={profile.onboarding_status}
            note={latestSub?.coach_decision_note}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col">
      <HunterTopBar hunterName={displayName} rank={profile.current_rank} />
      <main className="mx-auto w-full max-w-lg flex-1 px-3.5 pt-4 pb-24">
        {children}
      </main>
      <HunterBottomNav />
    </div>
  );
}
