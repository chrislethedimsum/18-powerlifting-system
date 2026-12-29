'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Save, Zap } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import { SystemHeaderTag, SystemPanel } from '@/components/system-ui/SystemPrimitives';
import type { Database } from '@/lib/types/supabase';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type XpRow = Database['public']['Tables']['xp_ledger']['Row'];

export function ProfileClient({
  profile,
  recentXp,
}: {
  profile: ProfileRow;
  recentXp: XpRow[];
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();
  const [fullName, setFullName] = useState(profile.full_name);
  const [alias, setAlias] = useState(profile.hunter_alias ?? '');
  const [isPublic, setIsPublic] = useState(profile.is_leaderboard_public);
  const [saving, setSaving] = useState(false);

  const anonCode = `Hunter #${profile.id.replace(/-/g, '').slice(0, 4).toUpperCase()}`;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim() || profile.full_name,
          hunter_alias: alias.trim() || null,
          is_leaderboard_public: isPublic,
        })
        .eq('id', profile.id);

      if (error) throw error;
      pushToast({
        title: '[THÔNG BÁO HỆ THỐNG]',
        message: 'Đã cập nhật hồ sơ & quyền riêng tư Bảng Xếp Hạng.',
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Lỗi cập nhật hồ sơ',
        tone: 'warning',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <SystemPanel>
        <SystemHeaderTag label="HỒ SƠ HUNTER & QUYỀN RIÊNG TƯ" />
        <form onSubmit={handleSave} className="mt-3 space-y-3.5">
          <div>
            <label htmlFor="prof-name" className="text-xs font-medium text-slate-300">
              Họ và Tên
            </label>
            <input
              id="prof-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2.5 text-white"
            />
          </div>

          <div>
            <label htmlFor="prof-alias" className="text-xs font-medium text-slate-300">
              Biệt danh (Hunter Alias)
            </label>
            <input
              id="prof-alias"
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              placeholder="Ví dụ: Sói Sắt"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2.5 text-white"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-[#04070F]/75 p-3">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#00E5FF]"
            />
            <div className="text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                {isPublic ? (
                  <Eye className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                )}
                Hiển thị tên thật trên Bảng Xếp Hạng
              </div>
              <p className="mt-0.5 text-slate-400">
                Nếu tắt, người khác sẽ chỉ thấy mã ẩn danh <strong>{anonCode}</strong>.
              </p>
            </div>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="sys-glow-btn flex min-h-11 w-full items-center justify-center gap-2 rounded-lg font-hud text-xs font-bold uppercase text-[#00E5FF]"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Đang lưu...' : 'Lưu Cài Đặt'}
          </button>
        </form>
      </SystemPanel>

      <SystemPanel>
        <SystemHeaderTag label="NHẬT KÝ XP GẦN ĐÂY" />
        {recentXp.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-400">Chưa có biến động XP.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {recentXp.map((x) => (
              <li
                key={x.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#04070F]/70 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate text-slate-200">{x.description}</p>
                  <p className="text-[10px] text-slate-500">
                    {new Date(x.created_at).toLocaleString('vi-VN')}
                  </p>
                </div>
                <span className="tabular-nums inline-flex shrink-0 items-center gap-0.5 font-hud font-bold text-[#22C55E]">
                  <Zap className="h-3 w-3" aria-hidden="true" />
                  {x.xp_delta > 0 ? `+${x.xp_delta}` : x.xp_delta} XP
                </span>
              </li>
            ))}
          </ul>
        )}
      </SystemPanel>
    </div>
  );
}
