import { X, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export function ToastHost() {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 left-4 right-4 sm:left-6 sm:right-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none no-print">
      {toasts.map((t) => {
        const tone =
          t.kind === 'success'
            ? 'bg-emerald-950/95 border-emerald-700 text-emerald-50'
            : t.kind === 'error'
              ? 'bg-red-950/95 border-red-700 text-red-50'
              : t.kind === 'warning'
                ? 'bg-amber-950/95 border-amber-700 text-amber-50'
                : 'bg-[#0a383c]/95 border-[#166970] text-white';
        const Icon =
          t.kind === 'success' ? CheckCircle2 : t.kind === 'error' || t.kind === 'warning' ? AlertTriangle : Info;
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${tone}`}
          >
            <Icon className="w-4 h-4 mt-0.5 shrink-0" />
            <span className="flex-1 leading-relaxed">{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="إغلاق التنبيه"
              className="opacity-70 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'تأكيد',
  cancelLabel = 'إلغاء',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4 no-print">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#112024] border border-slate-200 dark:border-slate-700 p-6 shadow-2xl">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{title}</h3>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">{message}</p>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] px-5 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-bold text-sm"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[48px] px-5 rounded-xl font-bold text-sm text-white ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[#166970] hover:bg-[#0f5257]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
