import React from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, Flame, ShieldAlert, Users } from 'lucide-react';
import { requireCoachProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { ClassBadge, SystemHeaderTag, SystemPanel } from '@/components/system-ui/SystemPrimitives';
import { PendingAwakeningQueue } from '@/components/coach/PendingAwakeningQueue';
import { TeamRolePanel } from '@/components/coach/TeamRolePanel';

export default async function CoachCommandCenterPage() {
  const { profile } = await requireCoachProfile();
  const isHeadCoach = profile.role === 'head_coach';
  const supabase = await createClient();

  const [pendingRes, huntersRes, allMembersRes, checkinsRes, cyclesRes, notesRes] = await Promise.all([
    supabase
      .from('onboarding_submissions')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false }),
    supabase
      .from('profiles')
      .select('*')
      .eq('role', 'hunter')
      .eq('onboarding_status', 'approved')
      .order('updated_at', { ascending: false }),
    supabase
      .from('profiles')
      .select('id, full_name, role')
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('weekly_checkins')
      .select('hunter_id, week_number, overall_health_score, bodyweight_kg, submitted_at')
      .order('week_number', { ascending: false }),
    supabase
      .from('program_cycles')
      .select('id, hunter_id, program_weeks(week_number, status)')
      .eq('status', 'active'),
    supabase
      .from('coach_internal_notes')
      .select('hunter_id, zalo_form_check_reminded, created_at')
      .order('created_at', { ascending: false }),
  ]);

  const pending = pendingRes.data ?? [];
  const hunters = huntersRes.data ?? [];
  const latestCheckinMap = new Map<
    string,
    { week_number: number; overall_health_score: number; bodyweight_kg: number }
  >();
  for (const c of checkinsRes.data ?? []) {
    if (!latestCheckinMap.has(c.hunter_id)) {
      latestCheckinMap.set(c.hunter_id, c);
    }
  }

  const currentWeekMap = new Map<string, { week_number: number; status: string }>();
  for (const cy of cyclesRes.data ?? []) {
    const weeks = Array.isArray(cy.program_weeks)
      ? (cy.program_weeks as Array<{ week_number: number; status: string }>)
      : [];
    const sorted = weeks.slice().sort((a, b) => a.week_number - b.week_number);
    const active =
      sorted.find((w) => w.status === 'published') ??
      sorted.find((w) => w.status === 'draft') ??
      sorted.slice().reverse().find((w) => w.status === 'completed');
    if (active) currentWeekMap.set(cy.hunter_id, active);
  }

  const zaloStatusMap = new Map<string, boolean>();
  for (const n of notesRes.data ?? []) {
    if (!zaloStatusMap.has(n.hunter_id)) {
      zaloStatusMap.set(n.hunter_id, n.zalo_form_check_reminded);
    }
  }

  const fatigueAlerts = hunters.filter((h) => {
    const c = latestCheckinMap.get(h.id);
    return c && Number(c.overall_health_score) < 55;
  });
  const penaltyCount = hunters.filter((h) => h.is_in_penalty_zone).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-hud text-xs font-bold tracking-widest uppercase text-[#00E5FF]">
            [THÔNG BÁO HỆ THỐNG] • COMMAND CENTER
          </p>
          <h1 className="mt-1 font-hud text-2xl font-bold text-white">
            TRUNG TÂM ĐIỀU HÀNH COACH
          </h1>
        </div>
        <Link
          href="/coach/hunters"
          className="sys-glow-btn inline-flex min-h-10 items-center gap-2 rounded-lg px-4 font-hud text-xs font-bold uppercase text-[#00E5FF]"
        >
          Xem tất cả Hunters <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SystemPanel className="p-4">
          <p className="font-hud text-xs text-slate-400">CHỜ DUYỆT THỨC TỈNH</p>
          <p className="tabular-nums mt-1 font-hud text-3xl font-bold text-[#F59E0B]">
            {pending.length}
          </p>
        </SystemPanel>
        <SystemPanel className="p-4">
          <p className="flex items-center gap-1.5 font-hud text-xs text-slate-400">
            <Users className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
            HUNTERS HOẠT ĐỘNG
          </p>
          <p className="tabular-nums mt-1 font-hud text-3xl font-bold text-[#00E5FF]">
            {hunters.length}
          </p>
        </SystemPanel>
        <SystemPanel className="p-4">
          <p className="flex items-center gap-1.5 font-hud text-xs text-slate-400">
            <AlertTriangle className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
            [FATIGUE ALERT]
          </p>
          <p className="tabular-nums mt-1 font-hud text-3xl font-bold text-[#EF4444]">
            {fatigueAlerts.length}
          </p>
        </SystemPanel>
        <SystemPanel className="p-4">
          <p className="flex items-center gap-1.5 font-hud text-xs text-slate-400">
            <ShieldAlert className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
            KHU VỰC PHẠT
          </p>
          <p className="tabular-nums mt-1 font-hud text-3xl font-bold text-red-400">
            {penaltyCount}
          </p>
        </SystemPanel>
      </div>

      {/* Pending Awakening Queue */}
      <SystemPanel>
        <SystemHeaderTag
          label="CHỜ DUYỆT (PENDING AWAKENING)"
          rightText={`${pending.length} hồ sơ`}
        />
        <div className="mt-3">
          <PendingAwakeningQueue submissions={pending} isHeadCoach={isHeadCoach} />
        </div>
      </SystemPanel>

      {/* Active Roster Quick Table */}
      <SystemPanel>
        <SystemHeaderTag
          label="DANH SÁCH HỌC VIÊN & TRẠNG THÁI TUẦN"
          rightText={`${hunters.length} Hunters`}
        />
        {hunters.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            Chưa có học viên nào được duyệt. Chia sẻ link <code>/awakening</code> hoặc duyệt hồ sơ bên trên.
          </p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Bảng trạng thái Hunters"
            className="mt-3 overflow-x-auto"
          >
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 font-hud text-xs uppercase text-slate-400">
                  <th scope="col" className="py-2.5 pr-3">Hunter</th>
                  <th scope="col" className="py-2.5 px-3">Class</th>
                  <th scope="col" className="py-2.5 px-3">Rank / Lv</th>
                  <th scope="col" className="py-2.5 px-3">Tuần hiện tại</th>
                  <th scope="col" className="py-2.5 px-3">VIT</th>
                  <th scope="col" className="py-2.5 px-3">Zalo Check</th>
                  <th scope="col" className="py-2.5 pl-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {hunters.map((h) => {
                  const ck = latestCheckinMap.get(h.id);
                  const wk = currentWeekMap.get(h.id);
                  const zaloDone = zaloStatusMap.get(h.id) ?? false;
                  const vit = ck ? Number(ck.overall_health_score) : null;
                  return (
                    <tr key={h.id} className="hover:bg-slate-800/30">
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-white">{h.full_name}</div>
                        <div className="text-xs text-slate-400">
                          {h.hunter_alias ? `"${h.hunter_alias}"` : '—'}
                          {h.is_in_penalty_zone && (
                            <span className="ml-2 rounded bg-[#EF4444]/20 px-1.5 py-0.5 font-hud text-[10px] font-bold text-[#EF4444]">
                              PENALTY
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <ClassBadge classType={h.class_type} />
                      </td>
                      <td className="tabular-nums py-3 px-3 font-hud text-xs text-slate-200">
                        Rank {h.current_rank} • Lv.{h.current_level}
                        <div className="flex items-center gap-1 text-[11px] text-slate-400">
                          <Flame className="h-3 w-3 text-[#F59E0B]" aria-hidden="true" />
                          Streak {h.streak_weeks}W
                        </div>
                      </td>
                      <td className="tabular-nums py-3 px-3 text-xs">
                        {wk ? (
                          <span className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200">
                            W{wk.week_number}/16 ({wk.status.toUpperCase()})
                          </span>
                        ) : (
                          <span className="text-slate-500">Chưa có</span>
                        )}
                      </td>
                      <td className="tabular-nums py-3 px-3 font-hud font-bold">
                        {vit !== null ? (
                          <span
                            className={
                              vit >= 75
                                ? 'text-[#22C55E]'
                                : vit >= 55
                                  ? 'text-[#F59E0B]'
                                  : 'text-[#EF4444]'
                            }
                          >
                            {vit}
                          </span>
                        ) : (
                          <span className="text-slate-500">--</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs">
                        <span
                          className={`rounded px-2 py-0.5 font-hud text-[11px] ${
                            zaloDone
                              ? 'bg-[#22C55E]/15 text-[#22C55E]'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {zaloDone ? 'Đã nhắc' : 'Chưa nhắc'}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <Link
                          href={`/coach/hunters/${h.id}`}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#00E5FF]/50 bg-[#00E5FF]/10 px-3 py-1.5 font-hud text-xs font-bold uppercase text-[#00E5FF] hover:bg-[#00E5FF]/20"
                        >
                          Mở Workspace
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SystemPanel>

      {isHeadCoach && (allMembersRes.data ?? []).length > 1 && (
        <TeamRolePanel members={allMembersRes.data ?? []} currentUserId={profile.id} />
      )}
    </div>
  );
}
