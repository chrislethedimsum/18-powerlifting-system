import React from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { RANK_META } from '@/lib/engine/gamification-engine';
import type { ClassType, RankCode } from '@/lib/types/domain';

export function SystemPanel({
  children,
  className = '',
  danger = false,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  danger?: boolean;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={`${danger ? 'sys-panel-danger' : 'sys-panel'} relative rounded-xl p-4 ${className}`}
    >
      {/* Subtle HUD corner ticks */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 rounded-tl-xl border-t-2 border-l-2 ${
          danger ? 'border-[#EF4444]' : 'border-[#00E5FF]'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-0 bottom-0 h-2.5 w-2.5 rounded-br-xl border-r-2 border-b-2 ${
          danger ? 'border-[#EF4444]' : 'border-[#00E5FF]'
        }`}
      />
      {children}
    </section>
  );
}

export function RankBadge({ rank }: { rank: RankCode }) {
  const meta = RANK_META[rank] ?? RANK_META.E;
  return (
    <div
      className="inline-flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border font-hud"
      style={{
        borderColor: meta.color,
        backgroundColor: 'rgba(4, 7, 15, 0.85)',
        boxShadow: `0 0 18px ${meta.glow}`,
      }}
    >
      <span className="text-[10px] leading-none tracking-widest text-slate-400">RANK</span>
      <span className="text-xl leading-tight font-bold" style={{ color: meta.color }}>
        {rank}
      </span>
    </div>
  );
}

export function ClassBadge({ classType }: { classType: ClassType | string | null }) {
  if (!classType) return null;
  const styles: Record<string, string> = {
    FITNESS: 'border-[#00E5FF]/50 bg-[#00E5FF]/10 text-[#00E5FF]',
    STRENGTH_POWER: 'border-[#3B82F6]/60 bg-[#3B82F6]/15 text-blue-300',
    HYBRID: 'border-[#22C55E]/50 bg-[#22C55E]/15 text-emerald-300',
  };
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 font-hud text-[11px] font-semibold tracking-wider uppercase ${
        styles[classType] ?? 'border-slate-600 bg-slate-800 text-slate-300'
      }`}
    >
      {classType}
    </span>
  );
}

export function PenaltyZoneBanner({
  reason,
}: {
  reason: string | null;
}) {
  return (
    <div
      role="alert"
      className="sys-panel-danger rounded-xl p-3.5 text-red-100"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#EF4444]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-hud text-xs font-bold tracking-wider uppercase text-[#EF4444]">
            [CẢNH BÁO: KHU VỰC PHẠT]
          </p>
          <p className="mt-1 text-sm text-red-100">
            {reason || 'Bạn đã vi phạm kỷ luật tuần. Chuỗi Streak đang tạm khóa.'}
          </p>
          <p className="mt-1.5 text-xs text-red-200/80">
            Nhiệm vụ khôi phục: Nộp Check-in Overall Health tuần này hoặc nhắn xác nhận lại với Coach trên Zalo.
          </p>
        </div>
      </div>
    </div>
  );
}

export function SystemHeaderTag({
  label,
  rightText,
}: {
  label: string;
  rightText?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-[#00E5FF]/15 pb-2">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
        <span className="font-hud text-xs font-bold tracking-widest uppercase text-[#00E5FF]">
          {label}
        </span>
      </div>
      {rightText && (
        <span className="tabular-nums font-hud text-xs tracking-wider text-slate-400">
          {rightText}
        </span>
      )}
    </div>
  );
}
