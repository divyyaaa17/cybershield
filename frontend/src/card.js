import React from 'react';

export default function Card({ children, style = {}, className = '' }) {
  return (
    <div
      className={className}
      style={{
        background: '#FFFFFF',
        borderRadius: 16,
        border: '1px solid rgba(124,58,237,0.1)',
        boxShadow: '0 2px 12px rgba(124,58,237,0.06), 0 1px 3px rgba(0,0,0,0.04)',
        padding: '1.5rem',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function CardTitle({ children, icon, style = {} }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      fontWeight: 700, fontSize: 15, color: '#111827',
      marginBottom: '1.2rem', ...style,
    }}>
      {icon && <span style={{ fontSize: 18 }}>{icon}</span>}
      {children}
    </div>
  );
}