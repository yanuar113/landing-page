import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LogOut, Plus, Trash2 } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  icon?: 'trash' | 'logout' | 'plus';
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  variant = 'danger',
  icon = 'trash',
  onConfirm,
  onCancel,
  children,
}) => {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => {
      cancelRef.current?.focus();
    }, 30);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKey);
      prevFocus?.focus?.();
    };
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            className="fixed inset-0 bg-[#0A0F2E]/75 backdrop-blur-xs"
          />
          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
            className="relative z-10 w-full max-w-md bg-white text-[#111218] rounded-[22px] p-7 shadow-2xl"
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 ${
                variant === 'danger'
                  ? 'bg-[#FFE3E3] text-[#C73030]'
                  : 'bg-[#E6EAFF] text-[#3B54FF]'
              }`}
            >
              {icon === 'trash' && <Trash2 className="w-5 h-5" />}
              {icon === 'logout' && <LogOut className="w-5 h-5" />}
              {icon === 'plus' && <Plus className="w-5 h-5" />}
            </div>

            <h3
              id="confirm-dialog-title"
              className="font-heading text-xl font-bold text-[#111218] m-0"
            >
              {title}
            </h3>

            {description && (
              <p className="mt-2 text-sm leading-relaxed text-[#4a4d5c]">
                {description}
              </p>
            )}

            {children && <div className="mt-4">{children}</div>}

            <div className="flex justify-end gap-2.5 mt-6">
              <button
                ref={cancelRef}
                type="button"
                onClick={onCancel}
                className="px-5 py-2.5 rounded-full border border-[#D3D8F3] bg-white text-sm font-medium text-[#111218] hover:bg-[#F6F7FE] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3B54FF]"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`px-5 py-2.5 rounded-full text-sm font-medium text-white transition-transform hover:scale-[1.03] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  variant === 'danger'
                    ? 'bg-[#C73030] focus-visible:outline-[#C73030]'
                    : 'bg-[#3B54FF] focus-visible:outline-[#3B54FF]'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
