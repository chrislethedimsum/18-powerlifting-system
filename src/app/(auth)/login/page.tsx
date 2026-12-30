'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, LogIn, Sparkles, Terminal } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getLoginEmail } from '@/lib/auth/login-identifier';
import { SystemPanel } from '@/components/system-ui/SystemPrimitives';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    const email = getLoginEmail(identifier);
    if (!email) {
      setErrorMsg('Vui lòng nhập email hoặc tên đăng nhập hợp lệ.');
      return;
    }
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user) {
        setErrorMsg(error?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại tài khoản/mật khẩu.');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profile?.role === 'head_coach' || profile?.role === 'assistant_coach') {
        router.push('/coach');
      } else {
        router.push('/');
      }
      router.refresh();
    } catch {
      setErrorMsg('Lỗi kết nối tới Hệ Thống. Thử lại sau.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-8">
      <div className="mb-6 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-3 py-1 font-hud text-xs font-semibold tracking-widest uppercase text-[#00E5FF]">
          <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
          18 POWERLIFTING • THE SYSTEM
        </div>
        <h1 className="font-hud text-3xl font-bold tracking-wider uppercase text-white">
          SYSTEM ACCESS
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Đăng nhập để đồng bộ Status Window &amp; Nhiệm Vụ tập luyện.
        </p>
      </div>

      <SystemPanel>
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-[#EF4444]/60 bg-[#EF4444]/10 px-3 py-2.5 text-sm text-red-200"
            >
              <span className="font-hud font-bold text-[#EF4444]">[CẢNH BÁO] </span>
              {errorMsg}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="identifier" className="font-hud text-xs font-semibold tracking-wider uppercase text-slate-300">
              Email hoặc tên đăng nhập
            </label>
            <input
              id="identifier"
              name="username"
              type="text"
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Email hoặc tên đăng nhập"
              className="w-full rounded-lg border border-slate-700 bg-[#04070F]/80 px-3.5 py-2.5 text-white placeholder:text-slate-500 focus:border-[#00E5FF]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="font-hud text-xs font-semibold tracking-wider uppercase text-slate-300">
              Mật khẩu truy cập
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                enterKeyHint="done"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-700 bg-[#04070F]/80 py-2.5 pr-12 pl-3.5 text-white placeholder:text-slate-500 focus:border-[#00E5FF]"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-1 my-auto inline-flex h-10 w-10 items-center justify-center rounded-md text-slate-400 hover:text-[#00E5FF]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="sys-glow-btn flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-4 font-hud text-sm font-bold tracking-wider uppercase text-[#00E5FF] transition disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            {loading ? 'ĐANG XÁC THỰC...' : 'KẾT NỐI HỆ THỐNG'}
          </button>
        </form>
      </SystemPanel>

      <div className="mt-5 text-center">
        <p className="text-xs text-slate-400">Học viên mới gia nhập 18 Powerlifting?</p>
        <Link
          href="/awakening"
          className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#3B82F6]/50 bg-[#3B82F6]/10 px-4 py-2 font-hud text-xs font-bold tracking-wider uppercase text-blue-300 hover:border-[#00E5FF] hover:text-[#00E5FF]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          BẮT ĐẦU NGHI THỨC THỨC TỈNH (/awakening)
        </Link>
      </div>
    </main>
  );
}
