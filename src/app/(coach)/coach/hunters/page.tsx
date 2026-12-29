import React from 'react';
import Link from 'next/link';
import { requireCoachProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { ClassBadge, SystemHeaderTag, SystemPanel } from '@/components/system-ui/SystemPrimitives';

export default async function CoachHuntersPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; alert?: string }>;
}) {
  await requireCoachProfile();
  const params = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from('profiles')
    .select('*')
    .eq('role', 'hunter')
    .eq('onboarding_status', 'approved')
    .order('created_at', { ascending: false });

  if (params.class && ['FITNESS', 'STRENGTH_POWER', 'HYBRID'].includes(params.class)) {
    query = query.eq('class_type', params.class);
  }
  if (params.alert === 'penalty') {
    query = query.eq('is_in_penalty_zone', true);
  }

  const { data: hunters } = await query;
  const list = hunters ?? [];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-hud text-xs font-bold tracking-widest uppercase text-[#00E5FF]">
            HUNTER ROSTER
          </p>
          <h1 className="mt-1 font-hud text-2xl font-bold text-white">
            QUẢN LÝ TOÀN BỘ HỌC VIÊN
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Tất cả', href: '/coach/hunters', active: !params.class && !params.alert },
            { label: 'FITNESS', href: '/coach/hunters?class=FITNESS', active: params.class === 'FITNESS' },
            {
              label: 'STRENGTH_POWER',
              href: '/coach/hunters?class=STRENGTH_POWER',
              active: params.class === 'STRENGTH_POWER',
            },
            { label: 'HYBRID', href: '/coach/hunters?class=HYBRID', active: params.class === 'HYBRID' },
            { label: 'Khu Vực Phạt', href: '/coach/hunters?alert=penalty', active: params.alert === 'penalty' },
          ].map((f) => (
            <Link
              key={f.label}
              href={f.href}
              className={`rounded-lg border px-3 py-1.5 font-hud text-xs font-semibold uppercase ${
                f.active
                  ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                  : 'border-slate-700 bg-[#091122] text-slate-300 hover:border-slate-500'
              }`}
            >
              {f.label}
            </Link>
          ))}
        </div>
      </header>

      <SystemPanel>
        <SystemHeaderTag label="DANH SÁCH HUNTERS" rightText={`${list.length} học viên`} />
        {list.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            Không tìm thấy Hunter phù hợp bộ lọc.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {list.map((h) => (
              <Link
                key={h.id}
                href={`/coach/hunters/${h.id}`}
                className="group rounded-xl border border-slate-800 bg-[#04070F]/75 p-4 transition hover:border-[#00E5FF]/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-hud text-base font-bold text-white group-hover:text-[#00E5FF]">
                      {h.full_name}
                    </h2>
                    <p className="text-xs text-slate-400">
                      {h.hunter_alias ? `"${h.hunter_alias}"` : 'Chưa đặt Alias'}
                    </p>
                  </div>
                  <span className="tabular-nums rounded border border-slate-700 bg-[#091122] px-2 py-0.5 font-hud text-xs font-bold text-[#00E5FF]">
                    Rank {h.current_rank} • Lv.{h.current_level}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <ClassBadge classType={h.class_type} />
                  {h.is_in_penalty_zone && (
                    <span className="rounded bg-[#EF4444]/20 px-2 py-0.5 font-hud text-[10px] font-bold text-[#EF4444]">
                      PENALTY ZONE
                    </span>
                  )}
                </div>

                <div className="tabular-nums mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-xs text-slate-400">
                  <span>XP: {h.current_xp}</span>
                  <span>Streak: {h.streak_weeks}W</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </SystemPanel>
    </div>
  );
}
