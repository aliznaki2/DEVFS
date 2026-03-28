// Reusable modal – works as both confirm dialog and form container
import { useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import Spinner from './Spinner';

/** Props:
 *  - open: bool
 *  - onClose: fn
 *  - title: string
 *  - children: form content (for form modal)
 *  - footer: custom footer buttons (optional)
 *  — For CONFIRM dialogs: pass confirmMsg, onConfirm, loading, dangerous
 */
export default function Modal({ open, onClose, title, children, footer, confirmMsg, onConfirm, loading, dangerous }) {
  // Close on Escape key
  useEffect(() => {
    const fn = (e) => { if (e.key === 'Escape') onClose(); };
    if (open) window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open, onClose]);

  if (!open) return null;

  const isConfirm = !!confirmMsg;

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        {/* Header */}
        <div className="modal-head">
          <span className="modal-title">{title}</span>
          <button className="btn btn-ghost btn-icon" onClick={onClose} disabled={loading}>
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body">
          {isConfirm ? (
            <>
              <div className={`modal-confirm-icon ${dangerous ? 'danger' : ''}`}>
                <AlertTriangle size={24} />
              </div>
              <p className="modal-confirm-text">{confirmMsg}</p>
            </>
          ) : children}
        </div>

        {/* Footer */}
        <div className="modal-footer">
          {footer ?? (isConfirm ? (
            <>
              <button className="btn btn-ghost" onClick={onClose} disabled={loading}>Cancel</button>
              <button
                className={`btn ${dangerous ? 'btn-danger' : 'btn-primary'}`}
                onClick={onConfirm}
                disabled={loading}
              >
                {loading && <Spinner />}
                {dangerous ? 'Delete' : 'Confirm'}
              </button>
            </>
          ) : null)}
        </div>
      </div>
    </div>
  );
}
