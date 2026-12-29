import React from 'react';
import { redirect } from 'next/navigation';
import { requireCoachProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { TemplateLibraryClient } from '@/components/coach/TemplateLibraryClient';

export default async function CoachTemplatesPage() {
  const { profile } = await requireCoachProfile();

  if (profile.role !== 'head_coach') {
    redirect('/coach');
  }

  const supabase = await createClient();
  const { data: templates } = await supabase
    .from('program_templates')
    .select('*')
    .order('class_type', { ascending: true })
    .order('created_at', { ascending: true });

  return (
    <div className="space-y-5">
      <header>
        <p className="font-hud text-xs font-bold tracking-widest uppercase text-[#00E5FF]">
          TEMPLATE LIBRARY
        </p>
        <h1 className="mt-1 font-hud text-2xl font-bold text-white">
          THƯ VIỆN GIÁO ÁN MẪU (3 CLASS × PHASES)
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Hệ thống tự động clone các Template này khi duyệt Awakening hoặc khi Hunter chuyển sang Phase mới.
        </p>
      </header>

      <TemplateLibraryClient templates={templates ?? []} coachId={profile.id} />
    </div>
  );
}
