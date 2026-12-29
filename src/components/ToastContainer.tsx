import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import type { ToastItem } from '../types';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const META_MAP = {
  success: {
    bar: 'bg-lime text-ink',
    border: 'border-ink',
    icon: CheckCircle2,
    label: 'OK',
  },
  error: {
    bar: 'bg-[#b3121a] text-white',
    border: 'border-[#b3121a]',
    icon: AlertCircle,
    label: 'ERR',
  },
  warning: {
    bar: 'bg-ink text-lime',
    border: 'border-ink',
    icon: TriangleAlert,
    label: 'WARN',
  },
  info: {
    bar: 'bg-plum text-paper',
    border: 'border-plum',
    icon: Info,
    label: 'INFO',
  },
} as const;

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div
      className="fixed bottom-5 right-5 z-[200] flex flex-col gap-2.5 w-[min(390px,calc(100vw-2.5rem))] pointer-events-none"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const meta = META_MAP[toast.type];
          const Icon = meta.icon;
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, transition: { duration: 0.18 } }}
              transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
              role="status"
              className={`pointer-events-auto flex items-stretch bg-paper text-ink border-[1.5px] ${meta.border} shadow-[4px_4px_0_#1b1026]`}
            >
              <div className={`flex flex-col items-center justify-center px-2.5 ${meta.bar}`}>
                <Icon className="h-4 w-4 shrink-0" />
              </div>
              <div className="flex-1 px-3.5 py-2.5 text-[13.5px] font-medium leading-snug">
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-soft mb-0.5">
                  {meta.label}
                </span>
                {toast.message}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => onDismiss(toast.id)}
                className="px-2.5 text-soft hover:text-ink hover:bg-stone transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
