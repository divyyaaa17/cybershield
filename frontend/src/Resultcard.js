import React from 'react';
import { getResultInfo, MODEL_LABELS, pctOne } from '../utils/helpers';
import ScoreBar from './ScoreBar';
import Badge, { ResultBadge } from './Badge';
import toast from 'react-hot-toast';

export default function ResultCard({ result, onBlock, onReport, compact = false }) {
  const info = getResultInfo(result.score);

  const severityColors = {
    none:   { bg: '#ECFDF5', text: '#065F46' },
    low:    { bg: '#FEF3C7', text: '#92400E' },
    medium: { bg: '#FFEDD5', text: '#9A3412' },
    high:   { bg: '#FEE2E2', text: '#991B1B' },
  };
  const sev = severityColors[result.severity] || severityColors.none;

  return (
    <div
      className="animate-slide-up"
      style={{
        background: info.bgColor,
        border: `1.5px solid ${info.borderColor}`,
        borderRadius: 16,
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Left accent bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0,
        width: 4, height: '100%',
        background: info.color, borderRadius: '4px 0 0 4px',
      }} />

      <div style={{ padding: compact ? '1rem 1.2rem 1rem 1.4rem' : '1.4rem 1.4rem 1.4rem 1.6rem' }}>
        {/* Top row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <ResultBadge score={result.score} />
            <Badge cls={result.action === 'allow' ? 'safe' : result.action === 'warn' ? 'warn' : 'toxic'}>
              ACTION: {result.action.toUpperCase()}
            </Badge>
            {result.severity !== 'none' && (
              <span style={{
                background: sev.bg, color: sev.text,
                padding: '3px 8px', borderRadius: 9999,
                fontSize: 11, fontWeight: 600,
              }}>
                {result.severity.toUpperCase()} SEVERITY
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, color: '#6B7280' }}>Model:</span>
            <span style={{
              background: '#EDE9FE', color: '#5B21B6',
              padding: '2px 8px', borderRadius: 9999,
              fontSize: 11, fontWeight: 600,
            }}>
              {MODEL_LABELS[result.model] || result.model?.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Text preview */}
        {!compact && (
          <div style={{
            background: 'rgba(255,255,255,0.7)',
            borderRadius: 10, padding: '10px 14px',
            fontSize: 14, color: '#374151', lineHeight: 1.6,
            marginBottom: 12, fontStyle: 'italic',
            border: '1px solid rgba(0,0,0,0.04)',
          }}>
            "{result.text?.slice(0, 200)}{result.text?.length > 200 ? '…' : ''}"
          </div>
        )}

        {/* Score bar */}
        <ScoreBar score={result.score} />

        {/* Stats row */}
        {!compact && (
          <div style={{ display: 'flex', gap: 16, marginTop: 10, flexWrap: 'wrap' }}>
            {[
              ['Score', `${pctOne(result.score)}%`],
              ['Words', result.word_count],
              ['Chars', result.char_count],
              ['Clean tokens', result.clean_text?.split(' ').filter(Boolean).length || 0],
            ].map(([k, v]) => (
              <div key={k} style={{ fontSize: 12 }}>
                <span style={{ color: '#9CA3AF' }}>{k}: </span>
                <span style={{ fontWeight: 600, color: '#374151', fontFamily: 'JetBrains Mono, monospace' }}>{v}</span>
              </div>
            ))}
          </div>
        )}

        {/* Action buttons */}
        {!compact && (
          <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
            {info.cls === 'toxic' && (
              <>
                <ActionButton
                  label="🚫 Block"
                  color="#DC2626" bg="#FEE2E2"
                  onClick={onBlock || (() => toast.error('Comment blocked'))}
                />
                <ActionButton
                  label="📢 Report"
                  color="#D97706" bg="#FEF3C7"
                  onClick={onReport || (() => toast('Reported to moderators', { icon: '📢' }))}
                />
                <ActionButton
                  label="🔔 Notify User"
                  color="#6B7280" bg="#F3F4F6"
                  onClick={() => toast.success('User notified about harmful content')}
                />
              </>
            )}
            {info.cls === 'warn' && (
              <>
                <ActionButton
                  label="⚠️ Send Warning"
                  color="#D97706" bg="#FEF3C7"
                  onClick={() => toast('Warning sent to user', { icon: '⚠️' })}
                />
                <ActionButton
                  label="👁️ Monitor"
                  color="#2563EB" bg="#EFF6FF"
                  onClick={() => toast.success('Comment flagged for monitoring')}
                />
              </>
            )}
            {info.cls === 'safe' && (
              <ActionButton
                label="✅ Approved"
                color="#059669" bg="#ECFDF5"
                onClick={() => toast.success('Comment approved')}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ActionButton({ label, color, bg, onClick }) {
  const [hovered, setHovered] = React.useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? color : bg,
        color: hovered ? '#fff' : color,
        border: `1.5px solid ${color}40`,
        borderRadius: 9999,
        padding: '6px 14px',
        fontSize: 12, fontWeight: 600,
        cursor: 'pointer',
        transition: 'all 0.18s ease',
        fontFamily: 'inherit',
      }}
    >
      {label}
    </button>
  );
}