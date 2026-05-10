import React from 'react';

export default function Spinner({ size = 20, color = '#fff' }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        border: `2.5px solid ${color}30`,
        borderTopColor: color,
        borderRadius: '50%',
        animation: 'spin 0.7s linear infinite',
        flexShrink: 0,
      }}
    />
  );
}

export function DotLoader({ color = '#7C3AED' }) {
  return (
    <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
      {[0, 150, 300].map((delay) => (
        <div
          key={delay}
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: color,
            animation: `pulse 1.2s ease-in-out infinite`,
            animationDelay: `${delay}ms`,
          }}
        />
      ))}
    </div>
  );
}