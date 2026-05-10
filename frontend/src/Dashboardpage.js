import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend,
} from 'recharts';
import Card, { CardTitle } from '../components/Card';
import { ResultBadge } from '../components/Badge';
import { getResultInfo, truncate, MODEL_LABELS } from '../utils/helpers';

const COLORS_PIE = ['#059669', '#D97706', '#DC2626'];

function StatCard({ icon, label, value, sub, color = '#7C3AED', bg = '#F5F3FF' }) {
  return (
    <div style={{
      background: bg, borderRadius: 14,
      padding: '1.2rem', border: `1px solid ${color}20`,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 4 }}>
            {label}
          </div>
          <div style={{ fontSize: 28, fontWeight: 900, color, fontFamily: 'JetBrains Mono, monospace' }}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </div>
          {sub && <div style={{ fontSize: 12, color: '#9CA3AF', marginTop: 3 }}>{sub}</div>}
        </div>
        <span style={{ fontSize: 24 }}>{icon}</span>
      </div>
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: '#fff', borderRadius: 10,
      border: '1px solid #E5E7EB', padding: '8px 12px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontSize: 12,
    }}>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} style={{ color: p.color }}>
          {p.name}: <strong>{p.value}</strong>
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage({ history, stats }) {
  const total   = stats.total;
  const toxic   = stats.toxic;
  const warn    = stats.warn;
  const safe    = stats.safe;
  const blocked = stats.blocked;

  // Pie data
  const pieData = [
    { name: 'Safe',    value: safe,  color: '#059669' },
    { name: 'Warning', value: warn,  color: '#D97706' },
    { name: 'Toxic',   value: toxic, color: '#DC2626' },
  ].filter(d => d.value > 0);

  // Timeline — last 20 analyses
  const timelineData = history.slice(0, 20).reverse().map((h, i) => ({
    n:    i + 1,
    score: +(h.score * 100).toFixed(1),
    label: getResultInfo(h.score).label,
  }));

  // Model usage
  const modelUsage = ['bert', 'lr', 'svm', 'nb'].map(k => ({
    model: k === 'bert' ? 'BERT' : k === 'lr' ? 'LR' : k.toUpperCase(),
    count: history.filter(h => h.model === k).length,
    toxic: history.filter(h => h.model === k && h.score >= 0.3).length,
  }));

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '2rem' }}>

      {/* Page title */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: '#111827' }}>📊 Analytics Dashboard</h2>
        <p style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>
          Live statistics from your current session
        </p>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <StatCard icon="🔍" label="Total Analyzed"  value={total}   color="#7C3AED" bg="#F5F3FF"
          sub={total > 0 ? 'This session' : 'Start analyzing'} />
        <StatCard icon="🚫" label="Toxic Detected"  value={toxic}   color="#DC2626" bg="#FEF2F2"
          sub={total > 0 ? `${Math.round(toxic/total*100)}% of total` : '—'} />
        <StatCard icon="⚠️" label="Warnings Issued" value={warn}    color="#D97706" bg="#FFFBEB"
          sub={total > 0 ? `${Math.round(warn/total*100)}% of total` : '—'} />
        <StatCard icon="✅" label="Safe Messages"   value={safe}    color="#059669" bg="#ECFDF5"
          sub={total > 0 ? `${Math.round(safe/total*100)}% of total` : '—'} />
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>

        {/* Pie chart */}
        <Card>
          <CardTitle icon="🎯">Category Distribution</CardTitle>
          {pieData.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <ResponsiveContainer width="55%" height={200}>
                <PieChart>
                  <Pie
                    data={pieData} cx="50%" cy="50%"
                    innerRadius={55} outerRadius={85}
                    paddingAngle={3} dataKey="value"
                  >
                    {pieData.map((e, i) => <Cell key={i} fill={e.color} strokeWidth={0} />)}
                  </Pie>
                  <Tooltip formatter={(v, n) => [v, n]} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex: 1 }}>
                {pieData.map(d => (
                  <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: d.color, flexShrink: 0 }} />
                    <span style={{ flex: 1, fontSize: 13, color: '#374151' }}>{d.name}</span>
                    <span style={{ fontWeight: 700, fontSize: 14, color: d.color, fontFamily: 'JetBrains Mono, monospace' }}>{d.value}</span>
                    <span style={{ fontSize: 11, color: '#9CA3AF' }}>({total > 0 ? Math.round(d.value/total*100) : 0}%)</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 10 }}>
              <span style={{ fontSize: 36 }}>📭</span>
              <span style={{ fontSize: 13, color: '#9CA3AF' }}>Analyze some text to see distribution</span>
            </div>
          )}
        </Card>

        {/* Model usage */}
        <Card>
          <CardTitle icon="🤖">Queries by Model</CardTitle>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={modelUsage} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="model" tick={{ fontSize: 12, fill: '#6B7280' }} />
              <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="count" name="Total"       fill="#7C3AED" radius={[4,4,0,0]} />
              <Bar dataKey="toxic" name="Flagged"     fill="#DC2626" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Score timeline */}
      {timelineData.length > 0 && (
        <Card style={{ marginBottom: '1.5rem' }}>
          <CardTitle icon="📈">Score Timeline (Last {timelineData.length} Analyses)</CardTitle>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={timelineData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <defs>
                <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"   stopColor="#7C3AED" stopOpacity={0.3} />
                  <stop offset="95%"  stopColor="#7C3AED" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="n" tick={{ fontSize: 11, fill: '#9CA3AF' }} label={{ value: 'Analysis #', position: 'insideBottom', offset: -2, fontSize: 11, fill: '#9CA3AF' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#9CA3AF' }} unit="%" />
              <Tooltip
                contentStyle={{ borderRadius: 10, border: '1px solid #E5E7EB', fontSize: 12 }}
                formatter={v => [`${v}%`, 'Toxicity Score']}
              />
              {/* threshold lines */}
              <Area type="monotone" dataKey="score" stroke="#7C3AED" strokeWidth={2.5} fill="url(#scoreGrad)" dot={{ r: 4, fill: '#7C3AED', strokeWidth: 0 }} activeDot={{ r: 6 }} />
            </AreaChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            {[['Danger zone', '≥ 70%', '#DC2626'], ['Warning zone', '30–70%', '#D97706'], ['Safe zone', '< 30%', '#059669']].map(([l, r, c]) => (
              <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#6B7280' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: c }} /> {l} {r}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* History table */}
      <Card>
        <CardTitle icon="📋">Analysis History</CardTitle>
        {history.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#9CA3AF' }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>📭</div>
            <div style={{ fontSize: 14 }}>No analysis history yet</div>
            <div style={{ fontSize: 12, marginTop: 4 }}>Start by analyzing some text in the Analyze tab</div>
          </div>
        ) : (
          <div>
            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 80px 100px 90px 80px',
              gap: 8, padding: '8px 12px',
              background: '#F9FAFB', borderRadius: 8, marginBottom: 4,
              fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.6px',
            }}>
              <span>Message</span>
              <span>Result</span>
              <span>Score</span>
              <span>Model</span>
              <span>Time</span>
            </div>
            {history.slice(0, 40).map((h, i) => {
              const info = getResultInfo(h.score);
              return (
                <div key={i} style={{
                  display: 'grid', gridTemplateColumns: '1fr 80px 100px 90px 80px',
                  gap: 8, padding: '9px 12px',
                  borderBottom: '1px solid #F3F4F6',
                  fontSize: 13, alignItems: 'center',
                }}>
                  <span style={{ color: '#374151', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                    {truncate(h.text, 60)}
                  </span>
                  <ResultBadge score={h.score} size="sm" />
                  <div>
                    <div style={{ height: 5, background: '#E5E7EB', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.round(h.score*100)}%`, background: info.color, borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 10, color: '#9CA3AF', fontFamily: 'JetBrains Mono, monospace' }}>
                      {(h.score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <span style={{
                    background: '#EDE9FE', color: '#5B21B6',
                    padding: '2px 7px', borderRadius: 9999,
                    fontSize: 10, fontWeight: 600,
                  }}>
                    {h.model?.toUpperCase()}
                  </span>
                  <span style={{ fontSize: 11, color: '#9CA3AF', fontFamily: 'JetBrains Mono, monospace' }}>
                    {h.time}
                  </span>
                </div>
              );
            })}
            {history.length > 40 && (
              <div style={{ textAlign: 'center', padding: '10px', fontSize: 12, color: '#9CA3AF' }}>
                Showing latest 40 of {history.length} results
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}