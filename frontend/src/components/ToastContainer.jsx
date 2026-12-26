import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const STYLE_MAP = {
  success: {
    container: 'border-brand-300 bg-white text-brand-950',
    badge: 'bg-brand-600 text-white',
    Icon: CheckCircle2,
  },
  error: {
    container: 'border-red-200 bg-white text-red-950',
    badge: 'bg-red-600 text-white',
    Icon: AlertCircle,
  },
  warning: {
    container: 'border-amber-200 bg-white text-amber-950',
    badge: 'bg-amber-500 text-white',
    Icon: AlertTriangle,
  },
  info: {
    container: 'border-brand-200 bg-white text-brand-950',
    badge: 'bg-brand-500 text-white',
    Icon: Info,
  },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:top-6"
    >
      {toasts.map((t) => {
        const cfg = STYLE_MAP[t.type] || STYLE_MAP.info;
        const Icon = cfg.Icon;
        return (
          <div
            key={t.id}
            className={`flex items-start gap-3 rounded-2xl border p-3.5 shadow-elevated transition-all ${cfg.container}`}
          >
            <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${cfg.badge}`}>
              <Icon className="h-4 w-4" />
            </div>
            <p className="flex-1 text-sm font-medium leading-snug">{t.message}</p>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

