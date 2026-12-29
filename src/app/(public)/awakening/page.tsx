'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  Eye,
  EyeOff,
  Flame,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { CLASS_METADATA } from '@/lib/engine/macro-skeleton';
import type { ClassType } from '@/lib/types/domain';
import { SystemPanel } from '@/components/system-ui/SystemPrimitives';

const STEPS = [
  { id: 1, title: 'Chọn Hệ Phái' },
  { id: 2, title: 'Hồ Sơ Hunter' },
  { id: 3, title: 'Chỉ Số & Sức Mạnh' },
  { id: 4, title: 'Tiền Sử & Tài Khoản' },
];

export default function AwakeningPage() {
  const router = useRouter();
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);

  const [step, setStep] = useState(1);
  const [desiredClass, setDesiredClass] = useState<ClassType>('STRENGTH_POWER');
  const [fullName, setFullName] = useState('');
  const [hunterAlias, setHunterAlias] = useState('');
  const [phoneZalo, setPhoneZalo] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [trainingDays, setTrainingDays] = useState(4);

  const [heightCm, setHeightCm] = useState('');
  const [bodyweightKg, setBodyweightKg] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [squat1rm, setSquat1rm] = useState('');
  const [bench1rm, setBench1rm] = useState('');
  const [deadlift1rm, setDeadlift1rm] = useState('');
  const [goalsNote, setGoalsNote] = useState('');

  const [injuryHistory, setInjuryHistory] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [emailPendingNotice, setEmailPendingNotice] = useState<string | null>(null);

  function goToStep(nextStep: number) {
    setErrorMsg(null);
    if (nextStep === 3 && !fullName.trim()) {
      setErrorMsg('Vui lòng nhập Họ và Tên trước khi tiếp tục.');
      return;
    }
    if (nextStep === 4 && (!bodyweightKg || Number(bodyweightKg) < 25)) {
      setErrorMsg('Vui lòng nhập Cân nặng hiện tại hợp lệ (kg).');
      return;
    }
    setStep(nextStep);
    requestAnimationFrame(() => stepHeadingRef.current?.focus());
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || password.length < 8) {
      setErrorMsg('Email hợp lệ và Mật khẩu tối thiểu 8 ký tự là bắt buộc.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const origin = typeof window !== 'undefined' ? window.location.origin : '';

      const awakeningPayload = {
        full_name: fullName.trim(),
        hunter_alias: hunterAlias.trim() || null,
        email: email.trim(),
        phone_zalo: phoneZalo.trim() || null,
        age: age ? Number(age) : null,
        gender,
        height_cm: heightCm ? Number(heightCm) : null,
        bodyweight_kg: Number(bodyweightKg),
        desired_class: desiredClass,
        training_days_per_week: trainingDays,
        squat_1rm_kg: squat1rm ? Number(squat1rm) : null,
        bench_1rm_kg: bench1rm ? Number(bench1rm) : null,
        deadlift_1rm_kg: deadlift1rm ? Number(deadlift1rm) : null,
        experience_level: experienceLevel,
        goals_note: goalsNote.trim() || null,
        injury_history: injuryHistory.trim() || null,
      };

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback`,
          data: {
            full_name: fullName.trim(),
            awakening: awakeningPayload,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      if (data.session) {
        router.push('/');
        router.refresh();
      } else {
        setEmailPendingNotice(email.trim());
      }
    } catch {
      setErrorMsg('Không thể hoàn tất nghi thức Thức Tỉnh. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }

  if (emailPendingNotice) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-8">
        <SystemPanel>
          <div className="text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#22C55E]" aria-hidden="true" />
            <p className="mt-3 font-hud text-xs font-bold tracking-widest uppercase text-[#00E5FF]">
              [THÔNG BÁO HỆ THỐNG]
            </p>
            <h1 className="mt-1 font-hud text-2xl font-bold text-white">
              HỒ SƠ THỨC TỈNH ĐÃ TIẾP NHẬN
            </h1>
            <p className="mt-3 text-sm text-slate-300">
              Hệ thống đã ghi nhận hồ sơ <strong className="text-[#00E5FF]">{desiredClass}</strong> của bạn và gửi về hàng đợi duyệt của Coach.
            </p>
            <p className="mt-2 rounded-lg border border-slate-700/80 bg-[#04070F]/70 p-3 text-xs text-slate-300">
              Vui lòng mở email <strong className="text-white">{emailPendingNotice}</strong> để xác nhận tài khoản trước khi đăng nhập xem Status Window.
            </p>
            <Link
              href="/login"
              className="sys-glow-btn mt-5 inline-flex min-h-11 items-center justify-center rounded-lg px-6 font-hud text-sm font-bold tracking-wider uppercase text-[#00E5FF]"
            >
              ĐẾN TRANG ĐĂNG NHẬP
            </Link>
          </div>
        </SystemPanel>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-xl px-4 py-6 pb-14">
      <header className="mb-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-hud text-xs font-bold tracking-widest uppercase text-[#00E5FF]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            18 POWERLIFTING • AWAKENING
          </span>
          <Link href="/login" className="text-xs text-slate-400 hover:text-[#00E5FF]">
            Đã có tài khoản? Đăng nhập
          </Link>
        </div>

        <h1 className="mt-2 font-hud text-2xl font-bold tracking-wide uppercase text-white">
          NGHI THỨC THỨC TỈNH
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Hoàn tất 4 bước để Hệ Thống khởi tạo hồ sơ Hunter &amp; lộ trình 16 tuần.
        </p>

        <nav aria-label="Tiến độ đăng ký" className="mt-4">
          <ol className="grid grid-cols-4 gap-1.5">
            {STEPS.map((s) => {
              const active = s.id === step;
              const done = s.id < step;
              return (
                <li
                  key={s.id}
                  aria-current={active ? 'step' : undefined}
                  className={`rounded-md border px-2 py-1.5 text-center ${
                    active
                      ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                      : done
                        ? 'border-[#22C55E]/50 bg-[#22C55E]/10 text-[#22C55E]'
                        : 'border-slate-800 bg-slate-900/50 text-slate-500'
                  }`}
                >
                  <div className="tabular-nums font-hud text-[11px] font-bold">BƯỚC {s.id}</div>
                  <div className="truncate text-[10px]">{s.title}</div>
                </li>
              );
            })}
          </ol>
        </nav>
      </header>

      <SystemPanel>
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-[#EF4444]/60 bg-[#EF4444]/10 px-3 py-2 text-xs text-red-200"
            >
              <strong className="font-hud text-[#EF4444]">[CẢNH BÁO] </strong>
              {errorMsg}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <h2 ref={stepHeadingRef} tabIndex={-1} className="font-hud text-lg font-bold text-white outline-none">
                BƯỚC 1: CHỌN HỆ PHÁI (CLASS)
              </h2>
              <fieldset className="space-y-2.5">
                <legend className="visually-hidden">Chọn Hệ phái tập luyện</legend>
                {(['FITNESS', 'STRENGTH_POWER', 'HYBRID'] as ClassType[]).map((cid) => {
                  const meta = CLASS_METADATA[cid];
                  const selected = desiredClass === cid;
                  return (
                    <label
                      key={cid}
                      className={`block cursor-pointer rounded-xl border p-3.5 transition ${
                        selected
                          ? 'border-[#00E5FF] bg-[#00E5FF]/10 shadow-[0_0_20px_rgba(0,229,255,0.18)]'
                          : 'border-slate-700/80 bg-[#04070F]/60 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="desired_class"
                          value={cid}
                          checked={selected}
                          onChange={() => setDesiredClass(cid)}
                          className="mt-1 h-4 w-4 accent-[#00E5FF]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-hud text-base font-bold text-white">
                              {meta.name}
                            </span>
                            <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-hud text-[10px] text-[#00E5FF]">
                              {meta.metricLabel}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs font-medium text-blue-300">{meta.tagline}</p>
                          <p className="mt-1 text-xs text-slate-400">{meta.description}</p>
                          <div className="mt-2 flex flex-wrap gap-1">
                            {meta.phasesSummary.map((p) => (
                              <span
                                key={p}
                                className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-300"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </fieldset>
              <button
                type="button"
                onClick={() => goToStep(2)}
                className="sys-glow-btn flex min-h-12 w-full items-center justify-center gap-2 rounded-lg font-hud text-sm font-bold tracking-wider uppercase text-[#00E5FF]"
              >
                TIẾP TỤC: HỒ SƠ HUNTER <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3.5">
              <h2 ref={stepHeadingRef} tabIndex={-1} className="font-hud text-lg font-bold text-white outline-none">
                BƯỚC 2: THÔNG TIN CƠ BẢN &amp; LỊCH TẬP
              </h2>

              <div className="flex flex-col gap-1">
                <label htmlFor="fullName" className="text-xs font-medium text-slate-300">
                  Họ và Tên <span className="text-[#EF4444]">*</span>
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn Minh"
                  className="rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2.5 text-white focus:border-[#00E5FF]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label htmlFor="hunterAlias" className="text-xs font-medium text-slate-300">
                    Biệt danh (Hunter Alias)
                  </label>
                  <input
                    id="hunterAlias"
                    name="hunterAlias"
                    type="text"
                    value={hunterAlias}
                    onChange={(e) => setHunterAlias(e.target.value)}
                    placeholder="Sói Sắt / Shadow"
                    className="rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2.5 text-white focus:border-[#00E5FF]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="phoneZalo" className="text-xs font-medium text-slate-300">
                    SĐT / Zalo check form
                  </label>
                  <input
                    id="phoneZalo"
                    name="phoneZalo"
                    type="tel"
                    autoComplete="tel"
                    value={phoneZalo}
                    onChange={(e) => setPhoneZalo(e.target.value)}
                    placeholder="090xxxxxxx"
                    className="rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2.5 text-white focus:border-[#00E5FF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="age" className="text-xs font-medium text-slate-300">
                    Tuổi
                  </label>
                  <input
                    id="age"
                    name="age"
                    type="text"
                    inputMode="numeric"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="24"
                    className="tabular-nums rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2.5 text-white focus:border-[#00E5FF]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="gender" className="text-xs font-medium text-slate-300">
                    Giới tính
                  </label>
                  <select
                    id="gender"
                    name="gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                    className="rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2.5 text-white focus:border-[#00E5FF]"
                  >
                    <option value="male">Nam</option>
                    <option value="female">Nữ</option>
                    <option value="other">Khác</option>
                  </select>
                </div>
              </div>

              <fieldset className="flex flex-col gap-1.5">
                <legend className="text-xs font-medium text-slate-300">
                  Số buổi tập cam kết / tuần
                </legend>
                <div className="grid grid-cols-5 gap-2">
                  {[2, 3, 4, 5, 6].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setTrainingDays(d)}
                      className={`tabular-nums min-h-11 rounded-lg border font-hud text-sm font-bold ${
                        trainingDays === d
                          ? 'border-[#00E5FF] bg-[#00E5FF]/20 text-[#00E5FF]'
                          : 'border-slate-700 bg-[#04070F]/70 text-slate-300'
                      }`}
                    >
                      {d} buổi
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="inline-flex min-h-12 items-center justify-center gap-1 rounded-lg border border-slate-700 px-4 font-hud text-xs font-semibold uppercase text-slate-300"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Quay lại
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="sys-glow-btn flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg font-hud text-sm font-bold uppercase text-[#00E5FF]"
                >
                  TIẾP TỤC <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3.5">
              <h2 ref={stepHeadingRef} tabIndex={-1} className="font-hud text-lg font-bold text-white outline-none">
                BƯỚC 3: SỐ ĐO &amp; MỨC TẠ HIỆN TẠI
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="bodyweightKg" className="text-xs font-medium text-slate-300">
                    Cân nặng hiện tại (kg) <span className="text-[#EF4444]">*</span>
                  </label>
                  <input
                    id="bodyweightKg"
                    name="bodyweightKg"
                    type="text"
                    inputMode="decimal"
                    required
                    value={bodyweightKg}
                    onChange={(e) => setBodyweightKg(e.target.value)}
                    placeholder="72.5"
                    className="tabular-nums rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2.5 text-white focus:border-[#00E5FF]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="heightCm" className="text-xs font-medium text-slate-300">
                    Chiều cao (cm)
                  </label>
                  <input
                    id="heightCm"
                    name="heightCm"
                    type="text"
                    inputMode="decimal"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    placeholder="173"
                    className="tabular-nums rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2.5 text-white focus:border-[#00E5FF]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="experienceLevel" className="text-xs font-medium text-slate-300">
                  Kinh nghiệm tập luyện
                </label>
                <select
                  id="experienceLevel"
                  name="experienceLevel"
                  value={experienceLevel}
                  onChange={(e) =>
                    setExperienceLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')
                  }
                  className="rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2.5 text-white focus:border-[#00E5FF]"
                >
                  <option value="beginner">Mới tập (&lt; 6 tháng)</option>
                  <option value="intermediate">Trung bình (6 tháng – 2 năm)</option>
                  <option value="advanced">Nâng cao (&gt; 2 năm / Có thi đấu)</option>
                </select>
              </div>

              <div className="rounded-lg border border-[#3B82F6]/30 bg-[#04070F]/50 p-3">
                <p className="mb-2 flex items-center gap-1.5 font-hud text-xs font-bold uppercase text-blue-300">
                  <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" />
                  1RM ước tính hoặc mức tạ đang tập (kg)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="squat1rm" className="text-[11px] text-slate-400">
                      Squat
                    </label>
                    <input
                      id="squat1rm"
                      type="text"
                      inputMode="decimal"
                      value={squat1rm}
                      onChange={(e) => setSquat1rm(e.target.value)}
                      placeholder="140"
                      className="tabular-nums mt-0.5 w-full rounded border border-slate-700 bg-[#091122] px-2.5 py-2 text-sm text-white focus:border-[#00E5FF]"
                    />
                  </div>
                  <div>
                    <label htmlFor="bench1rm" className="text-[11px] text-slate-400">
                      Bench
                    </label>
                    <input
                      id="bench1rm"
                      type="text"
                      inputMode="decimal"
                      value={bench1rm}
                      onChange={(e) => setBench1rm(e.target.value)}
                      placeholder="95"
                      className="tabular-nums mt-0.5 w-full rounded border border-slate-700 bg-[#091122] px-2.5 py-2 text-sm text-white focus:border-[#00E5FF]"
                    />
                  </div>
                  <div>
                    <label htmlFor="deadlift1rm" className="text-[11px] text-slate-400">
                      Deadlift
                    </label>
                    <input
                      id="deadlift1rm"
                      type="text"
                      inputMode="decimal"
                      value={deadlift1rm}
                      onChange={(e) => setDeadlift1rm(e.target.value)}
                      placeholder="170"
                      className="tabular-nums mt-0.5 w-full rounded border border-slate-700 bg-[#091122] px-2.5 py-2 text-sm text-white focus:border-[#00E5FF]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="goalsNote" className="text-xs font-medium text-slate-300">
                  Mục tiêu 16 tuần tới
                </label>
                <textarea
                  id="goalsNote"
                  rows={2}
                  value={goalsNote}
                  onChange={(e) => setGoalsNote(e.target.value)}
                  placeholder="Ví dụ: Tăng tổng SBD lên 450kg hoặc giảm mỡ giữ cơ xuống 68kg..."
                  className="rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2 text-sm text-white focus:border-[#00E5FF]"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="inline-flex min-h-12 items-center justify-center gap-1 rounded-lg border border-slate-700 px-4 font-hud text-xs font-semibold uppercase text-slate-300"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Quay lại
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(4)}
                  className="sys-glow-btn flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg font-hud text-sm font-bold uppercase text-[#00E5FF]"
                >
                  TIẾP TỤC <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3.5">
              <h2 ref={stepHeadingRef} tabIndex={-1} className="font-hud text-lg font-bold text-white outline-none">
                BƯỚC 4: TIỀN SỬ CHẤN THƯƠNG &amp; TẠO TÀI KHOẢN
              </h2>

              <div className="flex flex-col gap-1">
                <label htmlFor="injuryHistory" className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                  Tiền sử chấn thương / lưu ý khớp
                </label>
                <textarea
                  id="injuryHistory"
                  rows={2}
                  value={injuryHistory}
                  onChange={(e) => setInjuryHistory(e.target.value)}
                  placeholder="Ví dụ: Đau nhẹ lưng dưới L4-L5, đau vai trái khi đẩy nặng (để trống nếu không có)"
                  className="rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2 text-sm text-white focus:border-[#00E5FF]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="awakeningEmail" className="text-xs font-medium text-slate-300">
                  Email đăng nhập <span className="text-[#EF4444]">*</span>
                </label>
                <input
                  id="awakeningEmail"
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@cuaban.com"
                  className="rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2.5 text-white focus:border-[#00E5FF]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="awakeningPassword" className="text-xs font-medium text-slate-300">
                  Mật khẩu (tối thiểu 8 ký tự) <span className="text-[#EF4444]">*</span>
                </label>
                <div className="relative">
                  <input
                    id="awakeningPassword"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-slate-700 bg-[#04070F]/80 py-2.5 pr-12 pl-3.5 text-white focus:border-[#00E5FF]"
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

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="inline-flex min-h-12 items-center justify-center gap-1 rounded-lg border border-slate-700 px-4 font-hud text-xs font-semibold uppercase text-slate-300"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Quay lại
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="sys-glow-btn flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg font-hud text-sm font-bold uppercase text-[#00E5FF] disabled:opacity-60"
                >
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  {loading ? 'ĐANG KHỞI TẠO...' : 'HOÀN TẤT THỨC TỈNH'}
                </button>
              </div>
            </div>
          )}
        </form>
      </SystemPanel>
    </main>
  );
}
