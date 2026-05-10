import React from 'react';
import { getResultInfo, pctNum } from '../utils/helpers';

export default function ScoreBar({ score, showLabel = true, height = 8, style = {} }) {
  const info = getResultInfo(score);
  const val  = pctNum(score);

  const gradients = {
    safe:  'linear-gradient(90deg, #059669, #10B981)',
    warn:  'linear-gradient(90deg, #D97706, #F59E0B)',
    toxic: 'linear-gradient(90deg, #DC2626, #EF4444)',
  };

  return (
    <div style={style}>
      {showLabel && (
        <div style={{
          display: 'flex', justifyContent: 'space-between',
          fontSize: 12, color: '#6B7280', marginBottom: 5,
        }}>
          <span>Toxicity Score</span>
          <span style={{ fontWeight: 700, color: info.color }}>{val}%</span>
        </div>
      )}
      <div style={{
        height, background: '#E5E7EB', borderRadius: height / 2,
        overflow: 'hidden', position: 'relative',
      }}>
        <div style={{
          height: '100%',
          width: `${val}%`,
          background: gradients[info.cls],
          borderRadius: height / 2,
          transition: 'width 0.9s cubic-bezier(0.4,0,0.2,1)',
          animation: 'barGrow 0.9s ease both',
        }} />
      </div>
    </div>
  );
}