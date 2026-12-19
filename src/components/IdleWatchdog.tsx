import { useEffect, useRef, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

const WARN_AFTER_SEC = 75;
const RESET_AFTER_SEC = 90;

/**
 * Kiosk Idle Privacy Watchdog:
 * - Warns gently at 75 seconds of inactivity with a 15-second countdown.
 * - Full privacy reset at 90 seconds (clears name, email, scratchpad, admin auth).
 */
export function IdleWatchdog() {
  const student = useAppStore((s) => s.student);
  const isAdminAuthed = useAppStore((s) => s.isAdminAuthed);
  const kioskMode = useAppStore((s) => s.kioskMode);
  const resetKioskSession = useAppStore((s) => s.resetKioskSession);
  const pushToast = useAppStore((s) => s.pushToast);

  const lastActivityRef = useRef<number>(Date.now());
  const [countdown, setCountdown] = useState<number | null>(null);

  const hasSensitiveSession = Boolean(student.name || student.email || isAdminAuthed || kioskMode);

  useEffect(() => {
    const bump = () => {
      lastActivityRef.current = Date.now();
      setCountdown((prev) => (prev !== null ? null : prev));
    };

    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, bump, { passive: true }));

    const timer = window.setInterval(() => {
      if (!hasSensitiveSession) {
        setCountdown(null);
        return;
      }
      const idleSec = Math.floor((Date.now() - lastActivityRef.current) / 1000);
      if (idleSec >= RESET_AFTER_SEC) {
        setCountdown(null);
        lastActivityRef.current = Date.now();
        resetKioskSession();
        pushToast('تم تصفير الجلسة تلقائياً لحماية خصوصية الطالب.', 'info');
      } else if (idleSec >= WARN_AFTER_SEC) {
        setCountdown(RESET_AFTER_SEC - idleSec);
      } else {
        setCountdown(null);
      }
    }, 1000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, bump));
      window.clearInterval(timer);
    };
  }, [hasSensitiveSession, resetKioskSession, pushToast]);

  if (countdown === null) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 no-print">
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#112024] border border-slate-200 dark:border-slate-700 p-6 text-center shadow-2xl">
        <div className="mx-auto w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 flex items-center justify-center mb-3">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">حماية خصوصية الكشك</h3>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
          سيتم مسح بيانات الجلسة والمسودة تلقائياً خلال{' '}
          <span className="font-bold tabular-nums text-[#166970] dark:text-[#7fd4db]">{countdown}</span>{' '}
          ثانية لعدم وجود نشاط.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              lastActivityRef.current = Date.now();
              setCountdown(null);
            }}
            className="flex-1 min-h-[48px] rounded-xl bg-[#166970] hover:bg-[#0f5257] text-white font-bold text-sm transition-colors"
          >
            متابعة الجلسة
          </button>
          <button
            type="button"
            onClick={() => {
              setCountdown(null);
              resetKioskSession();
            }}
            className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-bold text-sm"
          >
            إنهاء الآن
          </button>
        </div>
      </div>
    </div>
  );
}
