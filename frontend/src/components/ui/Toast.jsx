import { createContext, useCallback, useContext, useState } from 'react';
import { IconButton } from './IconButton.jsx';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ message, tone = 'dark', durationMs = 4000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, tone }]);
      if (durationMs > 0) {
        setTimeout(() => dismissToast(id), durationMs);
      }
      return id;
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-gutter-lg right-gutter-lg z-50 flex flex-col gap-gutter-sm max-w-sm w-full pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={
              toast.tone === 'light'
                ? 'pointer-events-auto flex items-center justify-between gap-gutter-md bg-primary-bg text-primary-text border border-primary-text px-gutter-md py-gutter-sm'
                : 'pointer-events-auto flex items-center justify-between gap-gutter-md bg-dark-surface text-white border border-border-dark px-gutter-md py-gutter-sm'
            }
          >
            <p className="font-label text-label-sm uppercase tracking-widest">{toast.message}</p>
            <IconButton
              icon="close"
              label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              className={toast.tone === 'light' ? 'text-primary-text' : 'text-white'}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider.');
  }
  return ctx;
}
