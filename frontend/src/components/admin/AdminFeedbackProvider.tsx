'use client';

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';

type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
}

interface PromptOptions {
  title: string;
  message?: string;
  label: string;
  defaultValue?: string;
  placeholder?: string;
  confirmLabel?: string;
}

interface AdminFeedbackContextValue {
  notify: (message: string, type?: ToastType) => void;
  confirmAction: (options: ConfirmOptions) => Promise<boolean>;
  promptInput: (options: PromptOptions) => Promise<string | null>;
}

const AdminFeedbackContext = createContext<AdminFeedbackContextValue | null>(null);

export function useAdminFeedback(): AdminFeedbackContextValue {
  const ctx = useContext(AdminFeedbackContext);
  if (!ctx) {
    throw new Error('useAdminFeedback must be used within AdminFeedbackProvider');
  }
  return ctx;
}

export function AdminFeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);

  const [confirmState, setConfirmState] = useState<{
    options: ConfirmOptions;
    resolve: (value: boolean) => void;
  } | null>(null);

  const [promptState, setPromptState] = useState<{
    options: PromptOptions;
    value: string;
    resolve: (value: string | null) => void;
  } | null>(null);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message: string, type: ToastType = 'info') => {
    const id = nextIdRef.current++;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const confirmAction = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ options, resolve });
    });
  }, []);

  const promptInput = useCallback((options: PromptOptions) => {
    return new Promise<string | null>((resolve) => {
      setPromptState({
        options,
        value: options.defaultValue ?? '',
        resolve,
      });
    });
  }, []);

  const closeConfirm = (result: boolean) => {
    if (confirmState) {
      confirmState.resolve(result);
      setConfirmState(null);
    }
  };

  const closePrompt = (result: string | null) => {
    if (promptState) {
      promptState.resolve(result);
      setPromptState(null);
    }
  };

  return (
    <AdminFeedbackContext.Provider value={{ notify, confirmAction, promptInput }}>
      {children}

      {/* Toast stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto border rounded-xl p-3.5 shadow-lg font-sans text-sm flex items-start justify-between gap-3 ${
              toast.type === 'error'
                ? 'bg-red-50 border-red-400 text-red-900'
                : toast.type === 'success'
                  ? 'bg-manila border-ink text-ink'
                  : 'bg-white border-hairline text-ink'
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-xs font-mono uppercase text-muted hover:text-ink"
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Confirm Dialog */}
      <Dialog
        open={confirmState !== null}
        onClose={() => closeConfirm(false)}
        className="relative z-50"
      >
        <div className="fixed inset-0 bg-ink/40" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-md bg-paper border border-hairline rounded-2xl shadow-2xl p-6 font-sans">
            <DialogTitle className="font-serif text-xl font-bold text-ink">
              {confirmState?.options.title}
            </DialogTitle>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              {confirmState?.options.message}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => closeConfirm(false)}
                className="min-h-[40px] px-4 py-2 border border-hairline bg-white text-ink text-sm font-medium hover:border-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => closeConfirm(true)}
                className={`min-h-[40px] px-4 py-2 text-sm font-medium cursor-pointer ${
                  confirmState?.options.destructive
                    ? 'bg-red-700 text-white hover:bg-red-800'
                    : 'bg-ink text-paper hover:bg-accent'
                }`}
              >
                {confirmState?.options.confirmLabel || 'Confirm'}
              </button>
            </div>
          </DialogPanel>
        </div>
      </Dialog>

      {/* Prompt Dialog */}
      <Dialog
        open={promptState !== null}
        onClose={() => closePrompt(null)}
        className="relative z-50"
      >
        <div className="fixed inset-0 bg-ink/40" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-md bg-paper border border-hairline rounded-2xl shadow-2xl p-6 font-sans">
            <DialogTitle className="font-serif text-xl font-bold text-ink">
              {promptState?.options.title}
            </DialogTitle>
            {promptState?.options.message && (
              <p className="mt-2 text-sm text-muted">{promptState.options.message}</p>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = promptState?.value.trim() || '';
                closePrompt(trimmed ? trimmed : null);
              }}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-muted mb-1.5">
                  {promptState?.options.label}
                </label>
                <input
                  type="text"
                  autoFocus
                  value={promptState?.value ?? ''}
                  placeholder={promptState?.options.placeholder}
                  onChange={(e) =>
                    setPromptState((prev) => (prev ? { ...prev, value: e.target.value } : null))
                  }
                  className="w-full min-h-[42px] px-3 py-2 border border-hairline bg-white text-ink text-sm focus:outline-none focus:border-ink"
                />
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => closePrompt(null)}
                  className="min-h-[40px] px-4 py-2 border border-hairline bg-white text-ink text-sm font-medium hover:border-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 bg-ink text-paper text-sm font-medium hover:bg-accent cursor-pointer"
                >
                  {promptState?.options.confirmLabel || 'Submit'}
                </button>
              </div>
            </form>
          </DialogPanel>
        </div>
      </Dialog>
    </AdminFeedbackContext.Provider>
  );
}
