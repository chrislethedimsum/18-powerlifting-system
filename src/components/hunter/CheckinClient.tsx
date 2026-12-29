'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Camera, CheckCircle2, ClipboardCheck, Scale, Upload } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import {
  HEALTH_RUBRIC,
  calculateHealthScore,
  getVitStatus,
  type HealthMetricKey,
} from '@/lib/engine/health-rubric';
import { SystemHeaderTag, SystemPanel } from '@/components/system-ui/SystemPrimitives';
import type { Database } from '@/lib/types/supabase';

type CheckinRow = Database['public']['Tables']['weekly_checkins']['Row'];
type PhotoRow = Database['public']['Tables']['progress_photos']['Row'];

export function CheckinClient({
  hunterId,
  cycleId,
  defaultWeek,
  availableWeeks,
  existingCheckins,
  existingPhotos,
}: {
  hunterId: string;
  cycleId: string;
  defaultWeek: number;
  availableWeeks: number[];
  existingCheckins: CheckinRow[];
  existingPhotos: PhotoRow[];
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();

  const [weekNumber, setWeekNumber] = useState<number>(defaultWeek);
  const currentCheckin = existingCheckins.find((c) => c.week_number === weekNumber) ?? null;
  const previousCheckin =
    existingCheckins.find((c) => c.week_number === weekNumber - 1) ??
    existingCheckins.find((c) => c.week_number < weekNumber) ??
    null;

  const [scores, setScores] = useState<Record<HealthMetricKey, number>>({
    sleep: currentCheckin?.sleep_score ?? 8,
    stress: currentCheckin?.stress_score ?? 8,
    fatigue: currentCheckin?.fatigue_score ?? 8,
    soreness: currentCheckin?.soreness_score ?? 8,
  });
  const [bodyweight, setBodyweight] = useState<string>(
    currentCheckin
      ? String(currentCheckin.bodyweight_kg)
      : previousCheckin
        ? String(previousCheckin.bodyweight_kg)
        : ''
  );
  const [notes, setNotes] = useState<string>(currentCheckin?.notes ?? '');
  const [isLate, setIsLate] = useState<boolean>(currentCheckin?.is_late ?? false);
  const [submitting, setSubmitting] = useState(false);

  // Photos state
  const currentPhotoRow = existingPhotos.find((p) => p.week_number === weekNumber) ?? null;
  const [photoPaths, setPhotoPaths] = useState<{
    front: string | null;
    side: string | null;
    back: string | null;
  }>({
    front: currentPhotoRow?.front_path ?? null,
    side: currentPhotoRow?.side_path ?? null,
    back: currentPhotoRow?.back_path ?? null,
  });
  const [photoPreviews, setPhotoPreviews] = useState<Record<string, string>>({});
  const [uploadingAngle, setUploadingAngle] = useState<string | null>(null);

  function handleWeekChange(nextWeek: number) {
    setWeekNumber(nextWeek);
    const ck = existingCheckins.find((c) => c.week_number === nextWeek);
    const prev =
      existingCheckins.find((c) => c.week_number === nextWeek - 1) ??
      existingCheckins.find((c) => c.week_number < nextWeek);
    if (ck) {
      setScores({
        sleep: ck.sleep_score,
        stress: ck.stress_score,
        fatigue: ck.fatigue_score,
        soreness: ck.soreness_score,
      });
      setBodyweight(String(ck.bodyweight_kg));
      setNotes(ck.notes ?? '');
      setIsLate(ck.is_late);
    } else {
      setScores({ sleep: 8, stress: 8, fatigue: 8, soreness: 8 });
      setBodyweight(prev ? String(prev.bodyweight_kg) : '');
      setNotes('');
      setIsLate(false);
    }

    const ph = existingPhotos.find((p) => p.week_number === nextWeek);
    setPhotoPaths({
      front: ph?.front_path ?? null,
      side: ph?.side_path ?? null,
      back: ph?.back_path ?? null,
    });
  }

  useEffect(() => {
    const paths = [photoPaths.front, photoPaths.side, photoPaths.back].filter(
      (x): x is string => Boolean(x)
    );
    if (paths.length === 0) return;

    const controller = new AbortController();
    fetch('/api/storage/signed-url', {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paths }),
    })
      .then((r) => r.json())
      .then((res) => {
        if (res.urls) setPhotoPreviews(res.urls);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [photoPaths]);

  const vitScore = calculateHealthScore(scores);
  const vitMeta = getVitStatus(vitScore);
  const bwNum = parseFloat(bodyweight);
  const bwDelta =
    !Number.isNaN(bwNum) && previousCheckin
      ? Math.round((bwNum - Number(previousCheckin.bodyweight_kg)) * 10) / 10
      : null;
  const isEvenWeek = weekNumber % 2 === 0;

  async function handleSubmitCheckin(e: React.FormEvent) {
    e.preventDefault();
    if (Number.isNaN(bwNum) || bwNum < 25 || bwNum > 300) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: 'Vui lòng nhập cân nặng hợp lệ (kg).',
        tone: 'warning',
      });
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc('submit_weekly_checkin', {
        p_cycle_id: cycleId,
        p_week_number: weekNumber,
        p_sleep: scores.sleep,
        p_stress: scores.stress,
        p_fatigue: scores.fatigue,
        p_soreness: scores.soreness,
        p_bodyweight: bwNum,
        p_notes: notes.trim() || undefined,
        p_is_late: isLate,
      });
      if (error) throw error;

      const res = data as { overall_health_score?: number; xp_gained?: number } | null;
      pushToast({
        title: '[NHIỆM VỤ HOÀN THÀNH]',
        message: `Check-in Tuần ${weekNumber} đã lưu • VIT ${res?.overall_health_score ?? vitScore}/100`,
        xpDelta: res?.xp_gained ?? 0,
        tone: isLate ? 'warning' : 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Lỗi nộp check-in',
        tone: 'warning',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePhotoUpload(
    angle: 'front' | 'side' | 'back',
    file: File | undefined
  ) {
    if (!file || !isEvenWeek) return;
    setUploadingAngle(angle);
    try {
      const supabase = createClient();
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const storagePath = `${hunterId}/cycle_${cycleId}/week_${weekNumber}/${angle}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('progress-photos')
        .upload(storagePath, file, { upsert: true });

      if (uploadErr) throw uploadErr;

      const nextPaths = { ...photoPaths, [angle]: storagePath };
      setPhotoPaths(nextPaths);

      const { data, error: rpcErr } = await supabase.rpc('record_progress_photos', {
        p_cycle_id: cycleId,
        p_week_number: weekNumber,
        p_front_path: nextPaths.front ?? undefined,
        p_side_path: nextPaths.side ?? undefined,
        p_back_path: nextPaths.back ?? undefined,
      });

      if (rpcErr) throw rpcErr;
      const res = data as { xp_gained?: number } | null;

      pushToast({
        title: '[SIDE QUEST HOÀN THÀNH]',
        message: `Đã tải ảnh góc ${angle.toUpperCase()} Tuần ${weekNumber}.`,
        xpDelta: res?.xp_gained ?? 0,
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Lỗi upload ảnh tiến độ',
        tone: 'warning',
      });
    } finally {
      setUploadingAngle(null);
    }
  }

  return (
    <div className="space-y-4">
      <SystemPanel>
        <SystemHeaderTag label="WEEKLY CHECK-IN & VIT" />
        <div className="mt-3 flex items-center justify-between gap-3">
          <label htmlFor="week-select" className="text-xs font-medium text-slate-300">
            Chọn tuần báo cáo:
          </label>
          <select
            id="week-select"
            value={weekNumber}
            disabled={submitting || uploadingAngle !== null}
            onChange={(e) => handleWeekChange(Number(e.target.value))}
            className="rounded-lg border border-slate-700 bg-[#04070F] px-3 py-2 font-hud text-sm font-bold text-[#00E5FF]"
          >
            {availableWeeks.map((w) => (
              <option key={w} value={w}>
                Tuần {w}/16 {w % 2 === 0 ? '(Có Side Quest Ảnh)' : ''}
              </option>
            ))}
          </select>
        </div>
      </SystemPanel>

      <form onSubmit={handleSubmitCheckin} className="space-y-4">
        {/* Bodyweight */}
        <SystemPanel>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="bodyweight-input"
              className="flex items-center gap-1.5 font-hud text-xs font-bold uppercase text-[#00E5FF]"
            >
              <Scale className="h-4 w-4" aria-hidden="true" />
              CÂN NẶNG TRUNG BÌNH SÁNG (KG)
            </label>
            {bwDelta !== null && (
              <span
                className={`tabular-nums rounded px-2 py-0.5 font-hud text-xs font-bold ${
                  bwDelta > 0
                    ? 'bg-blue-500/15 text-blue-300'
                    : bwDelta < 0
                      ? 'bg-[#22C55E]/15 text-[#22C55E]'
                      : 'bg-slate-800 text-slate-300'
                }`}
              >
                {bwDelta > 0 ? `+${bwDelta}` : bwDelta} kg vs tuần trước
              </span>
            )}
          </div>
          <input
            id="bodyweight-input"
            type="text"
            inputMode="decimal"
            required
            value={bodyweight}
            onChange={(e) => setBodyweight(e.target.value)}
            placeholder="74.2"
            className="tabular-nums mt-2 min-h-12 w-full rounded-lg border border-slate-700 bg-[#04070F]/80 px-4 font-hud text-xl font-bold text-white focus:border-[#00E5FF]"
          />
        </SystemPanel>

        {/* 4 Overall Health Rubric Cards */}
        {HEALTH_RUBRIC.map((metric) => {
          const val = scores[metric.key];
          const rangeValues = Array.from(
            { length: metric.maxScore - metric.minScore + 1 },
            (_, i) => metric.minScore + i
          );
          return (
            <SystemPanel key={metric.key}>
              <div className="flex items-center justify-between">
                <h2 className="font-hud text-sm font-bold uppercase text-white">
                  {metric.title}
                </h2>
                <span className="tabular-nums rounded bg-[#00E5FF]/15 px-2 py-0.5 font-hud text-sm font-bold text-[#00E5FF]">
                  {val} / 10
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-1 gap-1.5">
                {metric.tiers.map((tier) => {
                  const active = val >= tier.min && val <= tier.max;
                  return (
                    <button
                      key={tier.rangeText}
                      type="button"
                      onClick={() =>
                        setScores((prev) => ({
                          ...prev,
                          [metric.key]: tier.defaultValue,
                        }))
                      }
                      className={`flex min-h-11 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                        active
                          ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-white'
                          : 'border-slate-800 bg-[#04070F]/65 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span>{tier.label}</span>
                      <span className="tabular-nums shrink-0 font-hud font-bold text-[#00E5FF]">
                        {tier.rangeText}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Exact 0..10 / 1..10 quick selector */}
              <div className="mt-2.5 flex flex-wrap gap-1">
                {rangeValues.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() =>
                      setScores((prev) => ({ ...prev, [metric.key]: num }))
                    }
                    className={`tabular-nums min-h-9 min-w-8 flex-1 rounded border font-hud text-xs font-bold ${
                      val === num
                        ? 'border-[#00E5FF] bg-[#00E5FF] text-[#04070F]'
                        : 'border-slate-800 bg-[#04070F] text-slate-400'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </SystemPanel>
          );
        })}

        {/* Live VIT Preview & Submit */}
        <SystemPanel>
          <div className="flex items-center justify-between">
            <span className="font-hud text-xs font-bold uppercase text-slate-300">
              DỰ KIẾN CHỈ SỐ VIT (OVERALL HEALTH)
            </span>
            <span className={`tabular-nums font-hud text-2xl font-bold ${vitMeta.colorClass}`}>
              {vitScore} / 100
            </span>
          </div>
          <p className={`mt-1 text-xs ${vitMeta.colorClass}`}>{vitMeta.label}</p>

          <div className="mt-3">
            <label htmlFor="checkin-notes" className="text-xs text-slate-300">
              Ghi chú gửi Coach (ăn uống, khớp, lịch sinh hoạt...)
            </label>
            <textarea
              id="checkin-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ví dụ: Tuần này ngủ hơi trễ thứ 4 nhưng squat vẫn lên tạ mượt..."
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2 text-sm text-white"
            />
          </div>

          <label className="mt-3 flex min-h-10 cursor-pointer items-center gap-2 text-xs text-slate-400">
            <input
              type="checkbox"
              checked={isLate}
              onChange={(e) => setIsLate(e.target.checked)}
              className="h-4 w-4 accent-[#EF4444]"
            />
            <span>Đánh dấu nộp trễ deadline (sẽ kích hoạt Khu Vực Phạt để Coach xác nhận)</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="sys-glow-btn mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl font-hud text-sm font-bold tracking-wider uppercase text-[#00E5FF]"
          >
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            {submitting
              ? 'ĐANG ĐỒNG BỘ...'
              : currentCheckin
                ? `CẬP NHẬT CHECK-IN TUẦN ${weekNumber}`
                : `NỘP CHECK-IN TUẦN ${weekNumber} (+40 XP)`}
          </button>
        </SystemPanel>
      </form>

      {/* Bi-weekly Progress Photos Side Quest */}
      <SystemPanel id="photos">
        <SystemHeaderTag
          label="SIDE QUEST: ẢNH TIẾN ĐỘ (TUẦN CHẴN)"
          rightText={`TUẦN ${weekNumber}`}
        />

        {!isEvenWeek ? (
          <p className="mt-3 text-xs text-slate-400">
            Tuần {weekNumber} là tuần lẻ. Side Quest ảnh tiến độ mở vào các tuần chẵn (2, 4, 6, 8, 10, 12, 14, 16) — bạn có thể chọn tuần chẵn ở mục trên để xem hoặc cập nhật.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            <p className="text-xs text-slate-300">
              Tải tối đa 3 góc (Front / Side / Back). Ảnh được lưu ở kho private, chỉ bạn và Coach xem được (+50 XP).
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(['front', 'side', 'back'] as const).map((angle) => {
                const path = photoPaths[angle];
                const previewUrl = path ? photoPreviews[path] : null;
                const uploading = uploadingAngle === angle;
                return (
                  <label
                    key={angle}
                    className="flex min-h-32 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#00E5FF]/40 bg-[#04070F]/80 p-2 text-center hover:border-[#00E5FF]"
                  >
                    {previewUrl ? (
                      <Image
                        src={previewUrl}
                        alt={`Ảnh góc ${angle}`}
                        width={240}
                        height={192}
                        unoptimized
                        className="h-24 w-full rounded object-cover"
                      />
                    ) : (
                      <Camera className="h-6 w-6 text-[#00E5FF]" aria-hidden="true" />
                    )}
                    <span className="mt-1.5 inline-flex items-center gap-1 font-hud text-[11px] font-bold uppercase text-white">
                      {uploading ? (
                        'Đang tải...'
                      ) : path ? (
                        <>
                          <CheckCircle2 className="h-3 w-3 text-[#22C55E]" /> {angle}
                        </>
                      ) : (
                        <>
                          <Upload className="h-3 w-3" /> {angle}
                        </>
                      )}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="visually-hidden"
                      disabled={uploading}
                      onChange={(e) => handlePhotoUpload(angle, e.target.files?.[0])}
                    />
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </SystemPanel>
    </div>
  );
}
