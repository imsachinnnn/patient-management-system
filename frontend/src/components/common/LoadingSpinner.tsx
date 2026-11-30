import React from 'react';

interface LoadingSpinnerProps {
  message?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ message }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
        gap: '10px',
      }}
    >
      <div className="spinner" />
      {message && (
        <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          {message}
        </span>
      )}
    </div>
  );
};
