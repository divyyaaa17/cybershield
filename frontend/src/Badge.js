import React from 'react';
import { getResultInfo } from '../utils/helpers';

const STYLES = {
  safe: {
    background: '#D1FAE5',
    color: '#065F46',
    border: '1px solid #6EE7B7',
  },
  warn: {
    background: '#FEF3C7',
    color: '#92400E',
    border: '1px solid #FCD34D',
  },
  toxic: {
    background: '#FEE2E2',
    color: '#991B1B',
    border: '1px solid #FCA5A5',
  },
  neutral: {
    background: '#EDE9FE',
    color: '#5B21B6',
    border: '1px solid #DDD6FE',
  },
};

export default function Badge({ cls, children, size = 'md' }) {
  const style = STYLES[cls] || STYLES.neutral;
  return (
    <span style={{
      ...style,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      padding: size === 'sm' ? '2px 8px' : '4px 10px',
      borderRadius: 9999,
      fontSize: size === 'sm' ? 11 : 12,
      fontWeight: 700,
      letterSpacing: '0.3px',
      whiteSpace: 'nowrap',
    }}>
      {children}
    </span>
  );
}

export function ResultBadge({ score, size = 'md' }) {
  const info = getResultInfo(score);
  return (
    <Badge cls={info.cls} size={size}>
      {info.icon} {info.label}
    </Badge>
  );
}