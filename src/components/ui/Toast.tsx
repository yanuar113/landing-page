import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Info, X } from 'lucide-react';
import { useKopung } from '../../context/KopungContext';
import { ToastType } from '../../types/kopung';

const STYLE_MAP: Record<ToastType, string> = {
  success: 'bg-[#0E1736] text-white border border-white/15',
  error: 'bg-[#C73030] text-white',
  info: 'bg-[#E6EAFF] text-[#111218] border border-[#C9D0F5]',
  deleted: 'bg-[#2FA866] text-white',
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useKopung();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-5 left-4 right-4 sm:left-auto sm:right-6 z-[100] flex flex-col gap-2.5 sm:max-w-sm pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
            role="status"
            className={`pointer-events-auto font-heading flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm shadow-xl ${STYLE_MAP[toast.type]}`}
          >
            <span className="shrink-0">
              {toast.type === 'error' ? (
                <X className="w-4 h-4" />
              ) : toast.type === 'info' ? (
                <Info className="w-4 h-4 text-[#2B3FC0]" />
              ) : (
                <Check className="w-4 h-4" />
              )}
            </span>
            <span className="flex-1 leading-snug">{toast.message}</span>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  dismissToast(toast.id);
                }}
                className="font-semibold underline underline-offset-2 shrink-0 hover:opacity-80 cursor-pointer"
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Tutup notifikasi"
              className="opacity-70 hover:opacity-100 p-1 rounded-full cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
