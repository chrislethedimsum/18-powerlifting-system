'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Award, CheckCircle2, Flame, Lock, Trophy } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import { ClassBadge, SystemHeaderTag, SystemPanel } from '@/components/system-ui/SystemPrimitives';
import type { LeaderboardRow } from '@/lib/types/domain';
import type { Database } from '@/lib/types/supabase';

type TitleRow = Database['public']['Tables']['titles']['Row'];

export function LeaderboardClient({
  monthLabel,
  rows,
  allTitles,
  unlockedTitleIds,
  activeTitle,
  isPublic,
}: {
  monthLabel: string;
  rows: LeaderboardRow[];
  allTitles: TitleRow[];
  unlockedTitleIds: string[];
  activeTitle: string | null;
  isPublic: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();
  const [equipping, setEquipping] = useState<string | null>(null);

  const unlockedSet = new Set(unlockedTitleIds);

  async function handleEquipTitle(titleName: string) {
    setEquipping(titleName);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('profiles')
        .update({ active_title: titleName })
        .eq('id', user.id);

      if (error) throw error;
      pushToast({
        title: '[THÔNG BÁO HỆ THỐNG]',
        message: `Đã trang bị danh hiệu "${titleName}".`,
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Không thể đổi danh hiệu',
        tone: 'warning',
      });
    } finally {
      setEquipping(null);
    }
  }

  return (
    <div className="space-y-4">
      <SystemPanel>
        <SystemHeaderTag
          label={`BẢNG XẾP HẠNG HỘI THỢ SĂN • ${monthLabel}`}
          rightText={`${rows.length} Hunters`}
        />
        <p className="mt-2 text-xs text-slate-400">
          Trạng thái hiển thị của bạn:{' '}
          <strong className={isPublic ? 'text-[#22C55E]' : 'text-[#F59E0B]'}>
            {isPublic ? 'Công khai tên/Alias' : 'Ẩn danh (Hunter #XXXX)'}
          </strong>{' '}
          — chỉnh trong mục Hồ sơ.
        </p>

        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            Chưa có Hunter nào trên bảng xếp hạng tháng này.
          </p>
        ) : (
          <ol className="mt-3 space-y-2">
            {rows.map((r) => {
              const rankPos = Number(r.rank_position);
              const isTop3 = rankPos <= 3;
              return (
                <li
                  key={`${rankPos}-${r.display_name}`}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                    r.is_self
                      ? 'border-[#00E5FF] bg-[#00E5FF]/12 shadow-[0_0_18px_rgba(0,229,255,0.16)]'
                      : isTop3
                        ? 'border-[#F59E0B]/40 bg-[#04070F]/80'
                        : 'border-slate-800 bg-[#04070F]/65'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`tabular-nums inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-hud text-sm font-bold ${
                        rankPos === 1
                          ? 'bg-[#F59E0B]/25 text-[#F59E0B]'
                          : rankPos === 2
                            ? 'bg-[#00E5FF]/20 text-[#00E5FF]'
                            : rankPos === 3
                              ? 'bg-[#3B82F6]/20 text-blue-300'
                              : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      #{rankPos}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate font-hud text-sm font-bold text-white">
                          {r.display_name}
                        </span>
                        {r.is_self && (
                          <span className="rounded bg-[#00E5FF]/20 px-1.5 py-0.5 font-hud text-[10px] font-bold text-[#00E5FF]">
                            BẠN
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <ClassBadge classType={r.class_type} />
                        <span className="tabular-nums text-[11px] text-slate-400">
                          Rank {r.current_rank} • Lv.{r.current_level}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-400">
                          <Flame className="h-3 w-3 text-[#F59E0B]" />
                          {r.streak_weeks}W
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="tabular-nums shrink-0 text-right">
                    <div className="font-hud text-base font-bold text-[#00E5FF]">
                      {r.month_xp} XP
                    </div>
                    <div className="text-[10px] text-slate-400">Tháng này</div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </SystemPanel>

      {/* Titles Showcase */}
      <SystemPanel>
        <SystemHeaderTag
          label="DANH HIỆU HỆ THỐNG (TITLES)"
          rightText={`${unlockedTitleIds.length}/${allTitles.length} đã mở`}
        />
        <div className="mt-3 space-y-2.5">
          {allTitles.map((t) => {
            const unlocked = unlockedSet.has(t.id);
            const equipped = activeTitle === t.name;
            return (
              <div
                key={t.id}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                  unlocked
                    ? 'border-[#00E5FF]/35 bg-[#04070F]/80'
                    : 'border-slate-800/80 bg-[#04070F]/40 opacity-65'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {unlocked ? (
                      <Trophy
                        className="h-4 w-4 shrink-0"
                        style={{ color: t.badge_color }}
                        aria-hidden="true"
                      />
                    ) : (
                      <Lock className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                    )}
                    <h2 className="font-hud text-sm font-bold text-white">{t.name}</h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{t.description}</p>
                </div>

                {unlocked && (
                  <button
                    type="button"
                    disabled={equipped || equipping === t.name}
                    onClick={() => handleEquipTitle(t.name)}
                    className={`min-h-10 shrink-0 rounded-lg border px-3 font-hud text-[11px] font-bold uppercase ${
                      equipped
                        ? 'border-[#22C55E] bg-[#22C55E]/15 text-[#22C55E]'
                        : 'border-[#00E5FF]/50 bg-[#00E5FF]/10 text-[#00E5FF]'
                    }`}
                  >
                    {equipped ? (
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Đang dùng
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Award className="h-3.5 w-3.5" /> Trang bị
                      </span>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </SystemPanel>
    </div>
  );
}
