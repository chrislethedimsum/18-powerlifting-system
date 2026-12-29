'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export type ToastTone = 'quest' | 'warning' | 'info';

export interface SystemToastItem {
  id: string;
  title: string;
  message: string;
  xpDelta?: number;
  tone: ToastTone;
}

interface ToastContextValue {
  pushToast: (toast: Omit<SystemToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue>({
  pushToast: () => {},
});

export function useSystemToast() {
  return useContext(ToastContext);
}

export function SystemToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<SystemToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<SystemToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => {
        dismiss(id);
      }, 4200);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        role="region"
        aria-label="Thông báo Hệ Thống"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-3 z-50 mx-auto flex max-w-md flex-col gap-2 px-3"
      >
        {toasts.map((t) => {
          const borderClass =
            t.tone === 'warning'
              ? 'border-[#EF4444]/70 bg-[#1B090E]/95 text-red-100 shadow-[0_0_24px_rgba(239,68,68,0.28)]'
              : t.tone === 'quest'
                ? 'border-[#00E5FF]/70 bg-[#071426]/95 text-cyan-50 shadow-[0_0_24px_rgba(0,229,255,0.28)]'
                : 'border-[#3B82F6]/60 bg-[#091122]/95 text-slate-100 shadow-[0_0_20px_rgba(59,130,246,0.22)]';

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-lg border px-3.5 py-2.5 backdrop-blur-md ${borderClass}`}
            >
              <div className="mt-0.5 shrink-0">
                {t.tone === 'warning' ? (
                  <AlertTriangle className="h-5 w-5 text-[#EF4444]" aria-hidden="true" />
                ) : t.tone === 'quest' ? (
                  <CheckCircle2 className="h-5 w-5 text-[#22C55E]" aria-hidden="true" />
                ) : (
                  <Info className="h-5 w-5 text-[#00E5FF]" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-hud text-xs font-bold tracking-wider uppercase text-[#00E5FF]">
                    {t.title}
                  </p>
                  {typeof t.xpDelta === 'number' && t.xpDelta !== 0 && (
                    <span className="tabular-nums rounded bg-[#22C55E]/20 px-1.5 py-0.5 font-hud text-xs font-bold text-[#22C55E]">
                      {t.xpDelta > 0 ? `+${t.xpDelta}` : t.xpDelta} XP
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-200">{t.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Đóng thông báo"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
