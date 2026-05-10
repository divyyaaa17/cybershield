import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { predictBatch } from '../utils/api';
import { getResultInfo, avatarColor, SAMPLE_COMMENTS, truncate } from '../utils/helpers';
import Card, { CardTitle } from '../components/Card';
import ScoreBar from '../components/ScoreBar';
import { ResultBadge } from '../components/Badge';
import Spinner, { DotLoader } from '../components/Spinner';

const PLATFORMS = [
  { name: 'Instagram',  icon: '📸' },
  { name: 'Twitter/X',  icon: '🐦' },
  { name: 'Facebook',   icon: '👥' },
  { name: 'YouTube',    icon: '▶️' },
  { name: 'TikTok',     icon: '🎵' },
  { name: 'Reddit',     icon: '🤖' },
];

export default function SocialPage({ addToHistory }) {
  const [username, setUsername]   = useState('');
  const [platform, setPlatform]   = useState('Instagram');
  const [feedText, setFeedText]   = useState('');
  const [loading, setLoading]     = useState(false);
  const [results, setResults]     = useState([]);
  const [blocked, setBlocked]     = useState(new Set());
  const [reported, setReported]   = useState(new Set());

  const handleAnalyze = async () => {
    const lines = feedText
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean);
    if (!lines.length) { toast.error('Please enter at least one comment'); return; }
    if (lines.length > 50) { toast.error('Max 50 comments at a time'); return; }

    setLoading(true);
    setResults([]);
    setBlocked(new Set());
    setReported(new Set());

    try {
      const data = await predictBatch(lines, 'bert');
      const enriched = data.results.map((r, i) => ({ ...r, text: lines[i] }));
      setResults(enriched);
      enriched.forEach(r => addToHistory(r));

      const { toxic_blocked, warned, safe } = data.summary;
      if (toxic_blocked > 0)
        toast.error(`🚨 ${toxic_blocked} toxic comment${toxic_blocked > 1 ? 's' : ''} detected!`);
      else if (warned > 0)
        toast(`⚠️ ${warned} comment${warned > 1 ? 's' : ''} flagged for review`, { icon: '⚠️' });
      else
        toast.success('✅ All comments look safe!');
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Cannot connect to backend. Is it running?');
    } finally {
      setLoading(false);
    }
  };

  const blockComment = (i) => {
    setBlocked(prev => { const n = new Set(prev); n.add(i); return n; });
    toast.error('Comment blocked');
  };

  const reportComment = (i) => {
    setReported(prev => { const n = new Set(prev); n.add(i); return n; });
    toast('Comment reported to moderators', { icon: '📢' });
  };

  const blockAllToxic = () => {
    const toBlock = results
      .map((r, i) => ({ i, info: getResultInfo(r.score) }))
      .filter(({ info }) => info.cls === 'toxic')
      .map(({ i }) => i);
    setBlocked(new Set(toBlock));
    toast.error(`${toBlock.length} toxic comment${toBlock.length > 1 ? 's' : ''} blocked`);
  };

  const toxicList  = results.filter(r => getResultInfo(r.score).cls === 'toxic');
  const warnList   = results.filter(r => getResultInfo(r.score).cls === 'warn');
  const safeList   = results.filter(r => getResultInfo(r.score).cls === 'safe');

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '2rem' }}>

      {/* Input card */}
      <Card style={{ marginBottom: '1.5rem' }}>
        <CardTitle icon="📱">Social Media Feed Analyzer</CardTitle>
        <p style={{ fontSize: 13, color: '#6B7280', marginBottom: '1.2rem', marginTop: -8 }}>
          Simulate cyberbullying detection across a social media comment section. Enter comments (one per line) to analyze the entire feed at once.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
          {/* Username */}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>
              👤 Simulated Username
            </label>
            <input
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="@username (e.g. @johndoe)"
              style={{
                width: '100%', background: '#F5F3FF',
                border: '2px solid transparent', borderRadius: 10,
                padding: '10px 14px', fontSize: 13, fontFamily: 'inherit',
                color: '#111827', outline: 'none', transition: 'all 0.2s',
              }}
              onFocus={e => { e.target.style.borderColor = '#7C3AED'; e.target.style.background = '#fff'; }}
              onBlur={e => { e.target.style.borderColor = 'transparent'; e.target.style.background = '#F5F3FF'; }}
            />
          </div>

          {/* Platform */}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>
              🌐 Platform
            </label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {PLATFORMS.map(p => (
                <button
                  key={p.name}
                  onClick={() => setPlatform(p.name)}
                  style={{
                    background: platform === p.name ? '#EDE9FE' : '#F9FAFB',
                    border: `1.5px solid ${platform === p.name ? '#7C3AED' : '#E5E7EB'}`,
                    color: platform === p.name ? '#5B21B6' : '#6B7280',
                    padding: '6px 11px', borderRadius: 9999,
                    fontSize: 11, fontWeight: 600,
                    cursor: 'pointer', fontFamily: 'inherit',
                    transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 4,
                  }}
                >
                  {p.icon} {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Comments textarea */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>
            💬 Comments <span style={{ color: '#9CA3AF', fontWeight: 400 }}>(one per line, max 50)</span>
          </label>
          <textarea
            value={feedText}
            onChange={e => setFeedText(e.target.value)}
            rows={7}
            placeholder={"Paste comments here, one per line:\n\nYou're such an amazing creator, keep it up!\nNobody wants you here, just disappear\nI think this post raises some interesting points"}
            style={{
              width: '100%', resize: 'vertical',
              background: '#F5F3FF',
              border: '2px solid transparent', borderRadius: 12,
              padding: '12px 16px', fontSize: 13,
              fontFamily: 'inherit', color: '#111827',
              lineHeight: 1.7, outline: 'none', transition: 'all 0.2s',
            }}
            onFocus={e => { e.target.style.borderColor = '#7C3AED'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 4px rgba(124,58,237,0.08)'; }}
            onBlur={e => { e.target.style.borderColor = 'transparent'; e.target.style.background = '#F5F3FF'; e.target.style.boxShadow = 'none'; }}
          />
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            onClick={handleAnalyze}
            disabled={loading}
            style={{
              background: loading ? '#D1D5DB' : 'linear-gradient(135deg, #7C3AED, #EC4899)',
              color: '#fff', border: 'none', borderRadius: 10,
              padding: '11px 22px', fontSize: 14, fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit',
              display: 'flex', alignItems: 'center', gap: 8,
              boxShadow: loading ? 'none' : '0 4px 16px rgba(124,58,237,0.3)',
              transition: 'all 0.2s',
            }}
          >
            {loading ? <><Spinner size={16} color="#fff" /> Analyzing…</> : <><span>🔍</span> Analyze Feed</>}
          </button>

          <button
            onClick={() => setFeedText(SAMPLE_COMMENTS.join('\n'))}
            style={{
              background: '#F5F3FF', color: '#5B21B6',
              border: '1.5px solid #DDD6FE', borderRadius: 10,
              padding: '11px 20px', fontSize: 14, fontWeight: 600,
              cursor: 'pointer', fontFamily: 'inherit',
              display: 'flex', alignItems: 'center', gap: 8,
            }}
          >
            📋 Load Sample Feed
          </button>

          <button
            onClick={() => { setFeedText(''); setResults([]); setUsername(''); }}
            style={{
              background: '#FEF2F2', color: '#DC2626',
              border: '1.5px solid #FECACA', borderRadius: 10,
              padding: '11px 20px', fontSize: 14, fontWeight: 600,
              cursor: 'pointer', fontFamily: 'inherit',
              display: 'flex', alignItems: 'center', gap: 8,
            }}
          >
            🗑️ Clear
          </button>
        </div>
      </Card>

      {/* Loading state */}
      {loading && (
        <Card style={{ textAlign: 'center', padding: '3rem' }}>
          <DotLoader color="#7C3AED" />
          <div style={{ marginTop: 16, fontSize: 14, color: '#6B7280' }}>
            Scanning {feedText.split('\n').filter(Boolean).length} comments with BERT model…
          </div>
        </Card>
      )}

      {/* Results */}
      {results.length > 0 && !loading && (
        <>
          {/* Protection bar */}
          {toxicList.length > 0 && (
            <div style={{
              background: 'linear-gradient(135deg, #FEF2F2, #FFF7ED)',
              border: '1.5px solid #FECACA',
              borderRadius: 14, padding: '1rem 1.4rem',
              marginBottom: '1.2rem',
              display: 'flex', alignItems: 'center', gap: '1rem',
              flexWrap: 'wrap',
            }}>
              <span style={{ fontSize: 28 }}>🚨</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, color: '#111827' }}>
                  {toxicList.length} toxic comment{toxicList.length > 1 ? 's' : ''} detected
                  {username && ` in ${username}'s feed`} on {platform}
                </div>
                <div style={{ fontSize: 13, color: '#6B7280', marginTop: 2 }}>
                  {warnList.length} warnings · {safeList.length} safe · Take action immediately
                </div>
              </div>
              <span style={{
                background: '#DC2626', color: '#fff',
                borderRadius: 9999, padding: '4px 14px',
                fontSize: 13, fontWeight: 700,
              }}>
                {toxicList.length} Toxic
              </span>
              <button
                onClick={blockAllToxic}
                style={{
                  background: '#FEE2E2', color: '#DC2626',
                  border: '1.5px solid #FECACA', borderRadius: 9999,
                  padding: '7px 16px', fontSize: 13, fontWeight: 700,
                  cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                🚫 Block All Toxic
              </button>
              <button
                onClick={() => toast('All toxic comments reported', { icon: '📢' })}
                style={{
                  background: '#FFFBEB', color: '#D97706',
                  border: '1.5px solid #FDE68A', borderRadius: 9999,
                  padding: '7px 16px', fontSize: 13, fontWeight: 700,
                  cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                📢 Report All
              </button>
            </div>
          )}

          {/* Summary row */}
          <div style={{ display: 'flex', gap: 10, marginBottom: '1.2rem', flexWrap: 'wrap' }}>
            {[
              { label: 'Total', val: results.length, bg: '#EDE9FE', color: '#5B21B6' },
              { label: '✅ Safe', val: safeList.length, bg: '#D1FAE5', color: '#065F46' },
              { label: '⚠️ Warning', val: warnList.length, bg: '#FEF3C7', color: '#92400E' },
              { label: '🚫 Toxic', val: toxicList.length, bg: '#FEE2E2', color: '#991B1B' },
            ].map(s => (
              <div key={s.label} style={{
                background: s.bg, color: s.color,
                padding: '6px 14px', borderRadius: 9999,
                fontSize: 12, fontWeight: 700,
              }}>
                {s.label}: {s.val}
              </div>
            ))}
          </div>

          {/* Comment cards */}
          {results.map((r, i) => {
            const info    = getResultInfo(r.score);
            const isBlocked  = blocked.has(i);
            const isReported = reported.has(i);
            const color   = avatarColor(i);
            const initial = String.fromCharCode(65 + (i % 26));

            return (
              <div
                key={i}
                className="animate-slide-up"
                style={{
                  background: '#fff',
                  border: `1px solid ${info.borderColor}`,
                  borderLeft: `4px solid ${info.color}`,
                  borderRadius: 14,
                  padding: '1rem 1.2rem',
                  marginBottom: 10,
                  display: 'flex', gap: 12, alignItems: 'flex-start',
                  opacity: isBlocked ? 0.45 : 1,
                  filter: isBlocked ? 'grayscale(0.5)' : 'none',
                  transition: 'all 0.4s ease',
                  animationDelay: `${i * 60}ms`,
                  position: 'relative',
                }}
              >
                {/* Avatar */}
                <div style={{
                  width: 40, height: 40, borderRadius: '50%',
                  background: `linear-gradient(135deg, ${color}, ${color}bb)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 800, color: '#fff', fontSize: 15, flexShrink: 0,
                  boxShadow: `0 2px 8px ${color}40`,
                }}>
                  {initial}
                </div>

                {/* Body */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 6 }}>
                    <div>
                      <span style={{ fontSize: 13, fontWeight: 700 }}>@user_{String(1000 + i).slice(1)}</span>
                      <span style={{ fontSize: 12, color: '#9CA3AF', marginLeft: 6 }}>· {platform} · just now</span>
                    </div>
                    <ResultBadge score={r.score} size="sm" />
                  </div>

                  <p style={{
                    fontSize: 14, color: '#374151', lineHeight: 1.55,
                    marginTop: 5, marginBottom: 8,
                    wordBreak: 'break-word',
                    textDecoration: isBlocked ? 'line-through' : 'none',
                  }}>
                    {r.text}
                  </p>

                  <ScoreBar score={r.score} showLabel={false} height={5} />

                  {!isBlocked && (
                    <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                      {info.cls === 'toxic' && (
                        <>
                          <SmallBtn color="#DC2626" bg="#FEE2E2" onClick={() => blockComment(i)}>🚫 Block</SmallBtn>
                          <SmallBtn color="#D97706" bg="#FFFBEB" onClick={() => reportComment(i)}>📢 Report</SmallBtn>
                          <SmallBtn color="#2563EB" bg="#EFF6FF" onClick={() => toast.success('User notified about harmful content')}>🔔 Notify</SmallBtn>
                        </>
                      )}
                      {info.cls === 'warn' && (
                        <>
                          <SmallBtn color="#D97706" bg="#FFFBEB" onClick={() => toast.success('Warning sent to user')}>⚠️ Warn User</SmallBtn>
                          <SmallBtn color="#6B7280" bg="#F3F4F6" onClick={() => toast.success('Flagged for monitoring')}>👁️ Monitor</SmallBtn>
                        </>
                      )}
                      {info.cls === 'safe' && (
                        <SmallBtn color="#059669" bg="#ECFDF5" onClick={() => {}}>✅ Approved</SmallBtn>
                      )}
                      {isReported && (
                        <span style={{ fontSize: 11, color: '#9CA3AF', alignSelf: 'center' }}>📢 Reported</span>
                      )}
                    </div>
                  )}

                  {isBlocked && (
                    <div style={{
                      marginTop: 6, fontSize: 12, fontWeight: 700,
                      color: '#DC2626', display: 'flex', alignItems: 'center', gap: 4,
                    }}>
                      🚫 Comment blocked by CyberGuard AI
                    </div>
                  )}
                </div>

                {/* Score bubble */}
                <div style={{
                  background: info.bgColor,
                  border: `1px solid ${info.borderColor}`,
                  borderRadius: 10, padding: '4px 10px',
                  fontSize: 12, fontWeight: 700, color: info.color,
                  flexShrink: 0, alignSelf: 'flex-start',
                  fontFamily: 'JetBrains Mono, monospace',
                }}>
                  {(r.score * 100).toFixed(0)}%
                </div>
              </div>
            );
          })}
        </>
      )}

      {results.length === 0 && !loading && (
        <Card style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <div style={{ fontSize: 52, marginBottom: 16 }}>📱</div>
          <div style={{ fontWeight: 700, fontSize: 18, color: '#374151', marginBottom: 8 }}>
            Social Feed Analyzer Ready
          </div>
          <div style={{ fontSize: 14, color: '#9CA3AF', maxWidth: 380, margin: '0 auto', lineHeight: 1.7 }}>
            Enter comments above or click "Load Sample Feed" to see the system detect toxic content in a simulated social media feed.
          </div>
        </Card>
      )}
    </div>
  );
}

function SmallBtn({ children, color, bg, onClick }) {
  const [h, setH] = React.useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        background: h ? color : bg,
        color: h ? '#fff' : color,
        border: `1px solid ${color}40`,
        borderRadius: 9999, padding: '4px 11px',
        fontSize: 11, fontWeight: 600,
        cursor: 'pointer', fontFamily: 'inherit',
        transition: 'all 0.15s ease',
      }}
    >
      {children}
    </button>
  );
}