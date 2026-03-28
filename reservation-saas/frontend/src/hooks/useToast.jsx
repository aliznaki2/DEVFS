import { createContext, useContext, useState, useCallback } from 'react';

// Toast context — provides toast() function to any component
const ToastCtx = createContext(null);

let id = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((type, title, msg, duration = 4000) => {
    const key = ++id;
    setToasts(t => [...t, { key, type, title, msg, exiting: false }]);
    setTimeout(() => {
      // Mark as exiting to play out-animation, then remove
      setToasts(t => t.map(x => x.key === key ? { ...x, exiting: true } : x));
      setTimeout(() => setToasts(t => t.filter(x => x.key !== key)), 300);
    }, duration);
    return key;
  }, []);

  const dismiss = useCallback((key) => {
    setToasts(t => t.map(x => x.key === key ? { ...x, exiting: true } : x));
    setTimeout(() => setToasts(t => t.filter(x => x.key !== key)), 300);
  }, []);

  const toast = {
    success: (msg, title = 'Success') => push('success', title, msg),
    error:   (msg, title = 'Error')   => push('error',   title, msg),
    warning: (msg, title = 'Warning') => push('warning', title, msg),
    info:    (msg, title = 'Info')    => push('info',    title, msg),
  };

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <ToastList toasts={toasts} onDismiss={dismiss} />
    </ToastCtx.Provider>
  );
}

export const useToast = () => {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error('useToast must be inside ToastProvider');
  return ctx;
};

// ── Toast list UI (rendered at bottom-right of screen) ──
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

const icons = {
  success: <CheckCircle size={18} />,
  error:   <XCircle    size={18} />,
  warning: <AlertTriangle size={18} />,
  info:    <Info       size={18} />,
};

function ToastList({ toasts, onDismiss }) {
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.key} className={`toast toast-${t.type} ${t.exiting ? 'exit' : ''}`}>
          <span className="toast-icon">{icons[t.type]}</span>
          <div className="toast-content">
            <div className="toast-title">{t.title}</div>
            {t.msg && <div className="toast-msg">{t.msg}</div>}
          </div>
          <button className="toast-close" onClick={() => onDismiss(t.key)}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
