'use client';

import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Check, Copy, Download, Flame, Shield, Trophy } from 'lucide-react';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import { RANK_META } from '@/lib/engine/gamification-engine';
import type { ClassType, RankCode } from '@/lib/types/domain';

export interface AchievementCardData {
  monthLabel: string;
  hunterName: string;
  classType: ClassType | string;
  level: number;
  rank: RankCode;
  activeTitle: string | null;
  rankPosition: number;
  totalHunters: number;
  workoutsDone: number;
  workoutsTotal: number;
  disciplinePct: number;
  startBw: number | null;
  currentBw: number | null;
  avgVit: number | null;
  prCount: number;
  streakWeeks: number;
  highlightText: string;
}

export function AchievementCardClient({ data }: { data: AchievementCardData }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const { pushToast } = useSystemToast();
  const [ratio, setRatio] = useState<'9:16' | '4:5'>('9:16');
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);

  const bwDelta =
    data.startBw !== null && data.currentBw !== null
      ? Math.round((data.currentBw - data.startBw) * 10) / 10
      : null;

  const rankMeta = RANK_META[data.rank] ?? RANK_META.E;

  function buildPlainZaloText(): string {
    const bwLine =
      data.currentBw !== null
        ? `${data.currentBw}kg (${bwDelta !== null ? `${bwDelta > 0 ? '+' : ''}${bwDelta}kg` : 'ổn định'})`
        : 'Chưa cập nhật';

    return [
      `[18 POWERLIFTING — BÁO CÁO THÀNH TÍCH ${data.monthLabel}]`,
      `Hunter: ${data.hunterName} | Class: ${data.classType}`,
      `Cấp độ: Lv.${data.level} | Rank ${data.rank}${data.activeTitle ? ` (${data.activeTitle})` : ''}`,
      `Xếp hạng Hội Thợ Săn: #${data.rankPosition} / ${data.totalHunters}`,
      `--- CHỈ SỐ THÁNG ---`,
      `- Kỷ luật (DISC): ${data.disciplinePct}% (${data.workoutsDone}/${data.workoutsTotal} buổi)`,
      `- Streak hiện tại: ${data.streakWeeks} tuần`,
      `- Cân nặng: ${bwLine}`,
      `- Overall Health TB (VIT): ${data.avgVit !== null ? `${data.avgVit}/100` : '--'}`,
      `- Kỷ lục PR phá được: ${data.prCount}`,
      `- Mốc nổi bật: ${data.highlightText}`,
    ].join('\n');
  }

  async function handleDownloadPng() {
    if (!cardRef.current) return;
    setExporting(true);
    try {
      const targetWidth = 1080;
      const renderedWidth = cardRef.current.offsetWidth || 360;
      const pixelRatio = targetWidth / renderedWidth;

      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio,
        backgroundColor: '#04070F',
      });

      const link = document.createElement('a');
      link.download = `18pl-system-card-${data.monthLabel}-${ratio.replace(':', 'x')}.png`;
      link.href = dataUrl;
      link.click();

      pushToast({
        title: '[THÔNG BÁO HỆ THỐNG]',
        message: `Đã xuất Card Thành Tích PNG (${ratio === '9:16' ? '1080×1920' : '1080×1350'}).`,
        tone: 'quest',
      });
    } catch {
      pushToast({
        title: '[CẢNH BÁO]',
        message: 'Không thể xuất ảnh PNG. Vui lòng thử lại.',
        tone: 'warning',
      });
    } finally {
      setExporting(false);
    }
  }

  async function handleCopyZalo() {
    await navigator.clipboard.writeText(buildPlainZaloText());
    setCopied(true);
    pushToast({
      title: '[THÔNG BÁO HỆ THỐNG]',
      message: 'Đã copy tóm tắt plain-text để dán gửi Zalo!',
      tone: 'quest',
    });
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setRatio('9:16')}
            className={`min-h-10 rounded-lg border px-3 font-hud text-xs font-bold uppercase ${
              ratio === '9:16'
                ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                : 'border-slate-700 bg-[#091122] text-slate-300'
            }`}
          >
            Story 9:16
          </button>
          <button
            type="button"
            onClick={() => setRatio('4:5')}
            className={`min-h-10 rounded-lg border px-3 font-hud text-xs font-bold uppercase ${
              ratio === '4:5'
                ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                : 'border-slate-700 bg-[#091122] text-slate-300'
            }`}
          >
            Feed 4:5
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCopyZalo}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#3B82F6]/60 bg-[#3B82F6]/15 px-3 font-hud text-xs font-bold uppercase text-blue-200"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            Copy Zalo
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadPng}
            className="sys-glow-btn inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3.5 font-hud text-xs font-bold uppercase text-[#00E5FF]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {exporting ? 'Đang xuất...' : 'Tải PNG'}
          </button>
        </div>
      </div>

      {/* Exportable Card Surface */}
      <div className="flex justify-center">
        <div
          ref={cardRef}
          className={`relative flex w-full max-w-[360px] flex-col justify-between overflow-hidden rounded-2xl border border-[#00E5FF]/60 bg-[#04070F] p-5 text-white shadow-[0_0_32px_rgba(0,229,255,0.2)] ${
            ratio === '9:16' ? 'aspect-[9/16]' : 'aspect-[4/5]'
          }`}
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 0%, rgba(0,229,255,0.22), transparent 55%), radial-gradient(circle at 100% 100%, rgba(59,130,246,0.18), transparent 50%), linear-gradient(rgba(0,229,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.04) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 100% 100%, 28px 28px, 28px 28px',
          }}
        >
          {/* Top HUD */}
          <div>
            <div className="flex items-center justify-between border-b border-[#00E5FF]/30 pb-2.5">
              <span className="font-hud text-[11px] font-bold tracking-widest text-[#00E5FF]">
                [SYSTEM REPORT • {data.monthLabel}]
              </span>
              <span className="tabular-nums rounded border border-[#00E5FF]/50 bg-[#00E5FF]/10 px-2 py-0.5 font-hud text-[11px] font-bold text-[#00E5FF]">
                #{data.rankPosition} / {data.totalHunters}
              </span>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-hud text-[10px] tracking-widest text-slate-400">
                  HUNTER IDENTITY
                </p>
                <h2 className="truncate font-hud text-xl font-bold uppercase text-white">
                  {data.hunterName}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="rounded border border-[#00E5FF]/40 bg-[#091122] px-2 py-0.5 font-hud text-[10px] font-bold text-[#00E5FF]">
                    {data.classType}
                  </span>
                  <span className="tabular-nums font-hud text-xs font-bold text-slate-200">
                    LV. {data.level}
                  </span>
                </div>
                {data.activeTitle && (
                  <p className="mt-1 font-hud text-[11px] text-[#F59E0B]">
                    « {data.activeTitle} »
                  </p>
                )}
              </div>

              <div
                className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border-2 bg-[#091122]/90 font-hud"
                style={{
                  borderColor: rankMeta.color,
                  boxShadow: `0 0 22px ${rankMeta.glow}`,
                }}
              >
                <span className="text-[9px] text-slate-400">RANK</span>
                <span className="text-3xl leading-none font-bold" style={{ color: rankMeta.color }}>
                  {data.rank}
                </span>
              </div>
            </div>
          </div>

          {/* Middle Stats Grid */}
          <div className="my-auto space-y-2.5 py-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-[#00E5FF]/25 bg-[#091122]/85 p-3">
                <p className="font-hud text-[10px] text-slate-400">KỶ LUẬT (DISC)</p>
                <p className="tabular-nums mt-0.5 font-hud text-2xl font-bold text-[#22C55E]">
                  {data.disciplinePct}%
                </p>
                <p className="tabular-nums text-[10px] text-slate-400">
                  {data.workoutsDone}/{data.workoutsTotal} buổi hoàn thành
                </p>
              </div>

              <div className="rounded-xl border border-[#00E5FF]/25 bg-[#091122]/85 p-3">
                <p className="font-hud text-[10px] text-slate-400">OVERALL HEALTH TB</p>
                <p className="tabular-nums mt-0.5 font-hud text-2xl font-bold text-[#00E5FF]">
                  {data.avgVit !== null ? data.avgVit : '--'}
                  <span className="text-xs font-normal text-slate-400">/100</span>
                </p>
                <p className="text-[10px] text-slate-400">Chỉ số VIT trung bình</p>
              </div>

              <div className="rounded-xl border border-[#00E5FF]/25 bg-[#091122]/85 p-3">
                <p className="font-hud text-[10px] text-slate-400">CÂN NẶNG (BW)</p>
                <p className="tabular-nums mt-0.5 font-hud text-xl font-bold text-white">
                  {data.currentBw !== null ? `${data.currentBw}kg` : '--'}
                </p>
                <p className="tabular-nums text-[10px] text-slate-400">
                  {bwDelta !== null
                    ? `${bwDelta > 0 ? `+${bwDelta}` : bwDelta}kg chu kỳ`
                    : 'Theo dõi tuần'}
                </p>
              </div>

              <div className="rounded-xl border border-[#00E5FF]/25 bg-[#091122]/85 p-3">
                <p className="font-hud text-[10px] text-slate-400">KỶ LỤC &amp; STREAK</p>
                <p className="tabular-nums mt-0.5 flex items-center gap-1.5 font-hud text-xl font-bold text-[#F59E0B]">
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                  {data.prCount} PRs
                </p>
                <p className="tabular-nums flex items-center gap-1 text-[10px] text-slate-400">
                  <Flame className="h-3 w-3 text-[#F59E0B]" /> Streak {data.streakWeeks}W
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#3B82F6]/35 bg-[#091122]/90 p-3">
              <p className="font-hud text-[10px] font-bold tracking-wider uppercase text-blue-300">
                MỐC NỔI BẬT CHU KỲ
              </p>
              <p className="mt-1 text-xs font-medium text-white">{data.highlightText}</p>
            </div>
          </div>

          {/* Footer Branding */}
          <div className="flex items-center justify-between border-t border-[#00E5FF]/25 pt-2.5">
            <div className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
              <span className="font-hud text-xs font-bold tracking-widest text-white">
                18 POWERLIFTING
              </span>
            </div>
            <span className="font-hud text-[10px] tracking-widest text-slate-400">
              THE SYSTEM COACHING
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
