import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

interface AlertBannerProps {
  type: 'danger' | 'success';
  message: string | null;
  onClose?: () => void;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({
  type,
  message,
  onClose,
}) => {
  if (!message) return null;

  return (
    <div className={`alert alert-${type}`} role="alert">
      {type === 'danger' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
      <span style={{ flex: 1 }}>{message}</span>
      {onClose && (
        <button
          type="button"
          className="alert-close"
          onClick={onClose}
          aria-label="Dismiss message"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
};
