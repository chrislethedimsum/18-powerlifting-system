'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, XCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import type { ClassType } from '@/lib/types/domain';
import type { Database } from '@/lib/types/supabase';

type SubmissionRow = Database['public']['Tables']['onboarding_submissions']['Row'];

export function PendingAwakeningQueue({
  submissions,
  isHeadCoach,
}: {
  submissions: SubmissionRow[];
  isHeadCoach: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();
  const [selectedClasses, setSelectedClasses] = useState<Record<string, ClassType>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  if (submissions.length === 0) {
    return (
      <p className="py-4 text-sm text-slate-400">
        Không có hồ sơ Thức Tỉnh nào đang chờ duyệt.
      </p>
    );
  }

  async function handleApprove(sub: SubmissionRow) {
    setBusyId(sub.id);
    try {
      const supabase = createClient();
      const chosenClass = selectedClasses[sub.id] ?? (sub.desired_class as ClassType);
      const { error } = await supabase.rpc('coach_approve_awakening', {
        p_submission_id: sub.id,
        p_class_type: chosenClass,
      });
      if (error) throw error;

      pushToast({
        title: '[THÔNG BÁO HỆ THỐNG]',
        message: `Đã duyệt ${sub.full_name} (${chosenClass}) & sinh khung 16 tuần.`,
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi duyệt hồ sơ';
      pushToast({
        title: '[CẢNH BÁO]',
        message: msg,
        tone: 'warning',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(sub: SubmissionRow) {
    setBusyId(sub.id);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc('coach_reject_awakening', {
        p_submission_id: sub.id,
        p_note: 'Vui lòng liên hệ Coach trên Zalo để bổ sung thông tin ban đầu.',
      });
      if (error) throw error;

      pushToast({
        title: '[THÔNG BÁO HỆ THỐNG]',
        message: `Đã từ chối hồ sơ ${sub.full_name}.`,
        tone: 'info',
      });
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể từ chối hồ sơ';
      pushToast({ title: '[CẢNH BÁO]', message: msg, tone: 'warning' });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-3">
      {submissions.map((sub) => {
        const chosenClass = selectedClasses[sub.id] ?? (sub.desired_class as ClassType);
        const busy = busyId === sub.id;
        return (
          <div
            key={sub.id}
            className="rounded-xl border border-[#F59E0B]/40 bg-[#04070F]/75 p-4"
          >
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-hud text-base font-bold text-white">
                    {sub.full_name}
                    {sub.hunter_alias ? ` ("${sub.hunter_alias}")` : ''}
                  </h3>
                  <span className="rounded bg-[#F59E0B]/20 px-2 py-0.5 font-hud text-[11px] font-bold text-[#F59E0B]">
                    PENDING AWAKENING
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Email: {sub.email} • Zalo: {sub.phone_zalo || 'Chưa nhập'} •{' '}
                  <span className="tabular-nums">
                    BW {sub.bodyweight_kg}kg • {sub.training_days_per_week} buổi/tuần
                  </span>
                </p>
                <p className="tabular-nums text-xs text-slate-400">
                  1RM ước tính: Squat {sub.squat_1rm_kg ?? '--'}kg / Bench{' '}
                  {sub.bench_1rm_kg ?? '--'}kg / Deadlift {sub.deadlift_1rm_kg ?? '--'}kg • Trình độ:{' '}
                  {sub.experience_level}
                </p>
                {sub.goals_note && (
                  <p className="text-xs text-blue-300">Mục tiêu: {sub.goals_note}</p>
                )}
                {sub.injury_history && (
                  <p className="text-xs text-red-300">Chấn thương: {sub.injury_history}</p>
                )}
              </div>

              {isHeadCoach ? (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`class-${sub.id}`}>
                    Chọn Class cho {sub.full_name}
                  </label>
                  <select
                    id={`class-${sub.id}`}
                    value={chosenClass}
                    onChange={(e) =>
                      setSelectedClasses((prev) => ({
                        ...prev,
                        [sub.id]: e.target.value as ClassType,
                      }))
                    }
                    className="rounded-lg border border-slate-700 bg-[#091122] px-3 py-2 font-hud text-xs font-semibold text-white"
                  >
                    <option value="FITNESS">FITNESS</option>
                    <option value="STRENGTH_POWER">STRENGTH_POWER</option>
                    <option value="HYBRID">HYBRID</option>
                  </select>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleApprove(sub)}
                    className="sys-glow-btn inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3.5 py-2 font-hud text-xs font-bold uppercase text-[#00E5FF] disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                    {busy ? 'Đang tạo...' : 'Duyệt & Sinh 16W'}
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleReject(sub)}
                    className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-red-500/40 px-3 py-2 font-hud text-xs font-semibold uppercase text-red-300 hover:bg-red-500/15 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Từ chối
                  </button>
                </div>
              ) : (
                <span className="text-xs italic text-slate-400">
                  Chỉ Head Coach có quyền duyệt
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
