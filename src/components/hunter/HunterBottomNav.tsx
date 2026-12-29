'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Award,
  ClipboardCheck,
  Dumbbell,
  LogOut,
  Share2,
  Trophy,
  User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const NAV_ITEMS = [
  { href: '/', label: 'Status', icon: Activity },
  { href: '/quests', label: 'Quests', icon: Dumbbell },
  { href: '/checkin', label: 'Check-in', icon: ClipboardCheck },
  { href: '/leaderboard', label: 'Ranking', icon: Trophy },
  { href: '/card', label: 'Card', icon: Share2 },
];

export function HunterTopBar({
  hunterName,
  rank,
}: {
  hunterName: string;
  rank: string;
}) {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#00E5FF]/20 bg-[#04070F]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#00E5FF]/60 bg-[#00E5FF]/10 font-hud text-xs font-bold text-[#00E5FF]">
            18
          </span>
          <div>
            <p className="font-hud text-xs font-bold tracking-widest uppercase text-[#00E5FF]">
              THE SYSTEM
            </p>
            <p className="max-w-[160px] truncate text-[11px] text-slate-300">
              {hunterName} • Rank {rank}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-1.5">
          <Link
            href="/profile"
            aria-label="Hồ sơ Hunter"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/80 bg-[#091122] text-slate-300 hover:border-[#00E5FF]/60 hover:text-[#00E5FF]"
          >
            <User className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Đăng xuất"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/80 bg-[#091122] text-slate-400 hover:border-red-500/50 hover:text-red-400"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}

export function HunterBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Điều hướng chính Hunter"
      className="safe-bottom-bar fixed inset-x-0 bottom-0 z-40 border-t border-[#00E5FF]/25 bg-[#04070F]/95 backdrop-blur-md"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5 gap-1 pt-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`flex min-h-11 flex-col items-center justify-center rounded-lg px-1 py-1 text-center transition ${
                  active
                    ? 'bg-[#00E5FF]/15 text-[#00E5FF] shadow-[inset_0_0_12px_rgba(0,229,255,0.2)]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="mt-0.5 font-hud text-[10px] font-semibold tracking-wide uppercase">
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function PendingAwakeningCard({
  fullName,
  classType,
  status,
  note,
}: {
  fullName: string;
  classType: string | null;
  status: string;
  note?: string | null;
}) {
  const isRejected = status === 'rejected';
  return (
    <div className="mx-auto flex min-h-[75dvh] max-w-md flex-col justify-center px-4">
      <div className={isRejected ? 'sys-panel-danger rounded-xl p-6' : 'sys-panel rounded-xl p-6'}>
        <div className="flex items-center gap-2 font-hud text-xs font-bold tracking-widest uppercase text-[#00E5FF]">
          <Award className="h-4 w-4" aria-hidden="true" />
          [THÔNG BÁO HỆ THỐNG]
        </div>
        <h1 className="mt-2 font-hud text-2xl font-bold text-white">
          {isRejected
            ? 'HỒ SƠ CẦN BỔ SUNG THÔNG TIN'
            : status === 'none'
              ? 'CHƯA HOÀN TẤT NGHI THỨC THỨC TỈNH'
              : 'CHỜ PHÊ DUYỆT THỨC TỈNH'}
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          Xin chào <strong className="text-white">{fullName}</strong>.
          {isRejected
            ? ` Hồ sơ đăng ký của bạn cần điều chỉnh: ${note || 'Vui lòng liên hệ Coach qua Zalo.'}`
            : status === 'none'
              ? ' Bạn chưa gửi thông số Awakening để Coach khởi tạo giáo án 16 tuần.'
              : ` Hồ sơ hệ phái ${classType ?? ''} của bạn đã vào hàng đợi duyệt của Head Coach. Ngay khi được duyệt, khung 16 tuần và Tuần 1 sẽ tự động mở khóa!`}
        </p>

        {status === 'none' && (
          <Link
            href="/awakening"
            className="sys-glow-btn mt-5 flex min-h-11 w-full items-center justify-center rounded-lg font-hud text-sm font-bold uppercase text-[#00E5FF]"
          >
            THỰC HIỆN THỨC TỈNH NGAY
          </Link>
        )}
      </div>
    </div>
  );
}
