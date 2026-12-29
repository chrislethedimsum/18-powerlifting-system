'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Check,
  Copy,
  LayoutDashboard,
  Library,
  LogOut,
  Shield,
  Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export function CoachSidebar({
  coachName,
  role,
  pendingCount,
}: {
  coachName: string;
  role: 'head_coach' | 'assistant_coach';
  pendingCount: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  async function handleCopyAwakening() {
    const url = `${window.location.origin}/awakening`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  const navLinks = [
    {
      href: '/coach',
      label: 'Command Center',
      icon: LayoutDashboard,
      badge: pendingCount > 0 ? pendingCount : undefined,
      exact: true,
    },
    {
      href: '/coach/hunters',
      label: 'Quản lý Hunters',
      icon: Users,
      exact: false,
    },
    ...(role === 'head_coach'
      ? [
          {
            href: '/coach/templates',
            label: 'Template Library',
            icon: Library,
            exact: false,
          },
        ]
      : []),
  ];

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-[#00E5FF]/20 bg-[#050A16]/95 lg:min-h-dvh lg:w-64 lg:border-r lg:border-b-0">
      <div className="border-b border-[#00E5FF]/15 p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#00E5FF]/60 bg-[#00E5FF]/10 font-hud text-sm font-bold text-[#00E5FF]">
            18
          </div>
          <div>
            <p className="font-hud text-xs font-bold tracking-widest uppercase text-[#00E5FF]">
              THE SYSTEM ADMIN
            </p>
            <p className="text-xs text-slate-400">18 Powerlifting</p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-lg border border-slate-800 bg-[#04070F]/80 px-2.5 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">{coachName}</p>
            <p className="flex items-center gap-1 font-hud text-[10px] uppercase text-[#3B82F6]">
              <Shield className="h-3 w-3" aria-hidden="true" />
              {role === 'head_coach' ? 'Head Coach (Full)' : 'Assistant Coach'}
            </p>
          </div>
        </div>
      </div>

      <nav aria-label="Điều hướng Coach" className="flex-1 p-3">
        <ul className="flex flex-row gap-1.5 overflow-x-auto lg:flex-col">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  className={`flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition ${
                    active
                      ? 'border border-[#00E5FF]/50 bg-[#00E5FF]/15 text-[#00E5FF]'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="font-hud text-xs font-semibold tracking-wide uppercase">
                      {item.label}
                    </span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="tabular-nums rounded-full bg-[#F59E0B]/20 px-2 py-0.5 font-hud text-[11px] font-bold text-[#F59E0B]">
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-2 border-t border-slate-800/80 p-3">
        <button
          type="button"
          onClick={handleCopyAwakening}
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#3B82F6]/40 bg-[#3B82F6]/10 px-3 text-xs font-medium text-blue-300 hover:border-[#00E5FF] hover:text-[#00E5FF]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
              Đã copy link /awakening
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy link /awakening
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-800 px-3 text-xs text-slate-400 hover:border-red-500/40 hover:text-red-400"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Đăng xuất
        </button>
      </div>
    </aside>
  );
}
