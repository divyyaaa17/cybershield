import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Legend,
} from 'recharts';
import { fetchMetrics, fetchDatasetStats } from '../utils/api';
import Card, { CardTitle } from '../components/Card';
import { DotLoader } from '../components/Spinner';

const MODEL_META = {
  bert: { icon: '🧠', color: '#7C3AED', name: 'BERT Ensemble', tag: '★ Best Model' },
  lr:   { icon: '📈', color: '#2563EB', name: 'Logistic Regression', tag: null },
  svm:  { icon: '⚡', color: '#059669', name: 'SVM (Linear)', tag: null },
  nb:   { icon: '🎯', color: '#D97706', name: 'Naive Bayes', tag: null },
};

function MetricPill({ label, val, color }) {
  return (
    <div style={{
      background: '#F9FAFB', borderRadius: 10,
      padding: '10px 14px', textAlign: 'center',
      border: '1px solid #E5E7EB',
    }}>
      <div style={{ fontSize: 18, fontWeight: 800, color: color || '#111827', fontFamily: 'JetBrains Mono, monospace' }}>
        {typeof val === 'number' ? `${(val * 100).toFixed(1)}%` : val}
      </div>
      <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2, fontWeight: 500 }}>{label}</div>
    </div>
  );
}

function MiniBar({ val, color }) {
  return (
    <div style={{ height: 6, background: '#E5E7EB', borderRadius: 3, overflow: 'hidden', marginTop: 6 }}>
      <div style={{
        height: '100%', width: `${val * 100}%`,
        background: color, borderRadius: 3,
        transition: 'width 1.2s cubic-bezier(0.4,0,0.2,1)',
      }} />
    </div>
  );
}

export default function ModelsPage() {
  const [metrics, setMetrics]     = useState(null);
  const [dsStats, setDsStats]     = useState(null);
  const [loading, setLoading]     = useState(true);
  const [selected, setSelected]   = useState('bert');

  useEffect(() => {
    (async () => {
      try {
        const [m, d] = await Promise.all([fetchMetrics(), fetchDatasetStats()]);
        setMetrics(m.metrics);
        setDsStats(d);
      } catch {}
      setLoading(false);
    })();
  }, []);

  // Bar chart data
  const barData = metrics
    ? ['bert', 'svm', 'lr', 'nb'].map(k => ({
        name: k === 'bert' ? 'BERT' : k === 'lr' ? 'LR' : k.toUpperCase(),
        Accuracy:  metrics[k] ? +(metrics[k].accuracy * 100).toFixed(1) : 0,
        'F1 (weighted)': metrics[k] ? +(metrics[k].f1_weighted * 100).toFixed(1) : 0,
        'F1 (toxic)':    metrics[k] ? +(metrics[k].f1_toxic * 100).toFixed(1) : 0,
        fill: MODEL_META[k].color,
      }))
    : [];

  // Radar chart data
  const radarData = metrics && selected
    ? [
        { metric: 'Accuracy',    value: +(metrics[selected]?.accuracy * 100).toFixed(1)    || 0 },
        { metric: 'F1 Weighted', value: +(metrics[selected]?.f1_weighted * 100).toFixed(1) || 0 },
        { metric: 'Prec Toxic',  value: +(metrics[selected]?.precision_toxic * 100).toFixed(1) || 0 },
        { metric: 'Recall Toxic',value: +(metrics[selected]?.recall_toxic * 100).toFixed(1) || 0 },
        { metric: 'F1 Toxic',    value: +(metrics[selected]?.f1_toxic * 100).toFixed(1)    || 0 },
        { metric: 'Prec Safe',   value: +(metrics[selected]?.precision_safe * 100).toFixed(1) || 0 },
      ]
    : [];

  if (loading) {
    return (
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '4rem', textAlign: 'center' }}>
        <DotLoader color="#7C3AED" />
        <div style={{ marginTop: 16, color: '#6B7280' }}>Loading model metrics…</div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '2rem' }}>

      {/* Page title */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: '#111827' }}>🤖 AI Model Performance</h2>
        <p style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>
          Comparative evaluation of all models trained on labeled_data.csv — 24,783 real tweets
        </p>
      </div>

      {/* Best model — BERT hero */}
      <Card style={{ marginBottom: '1.5rem', background: 'linear-gradient(135deg, #F5F3FF, #FDF2F8)', border: '1.5px solid #DDD6FE' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <span style={{ fontSize: 28 }}>🧠</span>
              <div>
                <div style={{ fontWeight: 800, fontSize: 18, color: '#111827' }}>BERT — Best Model</div>
                <div style={{ fontSize: 12, color: '#7C3AED', fontWeight: 600 }}>Deep Learning Simulation (Ensemble + Lexical Booster)</div>
              </div>
              <span style={{
                background: '#7C3AED', color: '#fff',
                padding: '3px 10px', borderRadius: 9999,
                fontSize: 11, fontWeight: 700,
              }}>★ RECOMMENDED</span>
            </div>
            <p style={{ fontSize: 13, color: '#4B5563', maxWidth: 520, lineHeight: 1.65 }}>
              Combines soft-vote ensemble probabilities from Logistic Regression, SVM, and Naive Bayes, then applies a calibrated lexical toxicity boost using a curated hate-speech lexicon. Produces the highest overall F1-score on the test set.
            </p>
          </div>

          {metrics?.bert && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, minWidth: 240 }}>
              <MetricPill label="Accuracy"   val={metrics.bert.accuracy}   color="#7C3AED" />
              <MetricPill label="F1 Score"   val={metrics.bert.f1_weighted} color="#EC4899" />
              <MetricPill label="Precision"  val={metrics.bert.precision_toxic} color="#2563EB" />
              <MetricPill label="Recall"     val={metrics.bert.recall_toxic}    color="#059669" />
            </div>
          )}
        </div>
      </Card>

      {/* Three ML model cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        {['lr', 'svm', 'nb'].map(k => {
          const meta = MODEL_META[k];
          const m    = metrics?.[k];
          return (
            <Card key={k} style={{ position: 'relative', overflow: 'hidden' }}>
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0,
                height: 4, background: meta.color,
              }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, marginTop: 4 }}>
                <span style={{ fontSize: 20 }}>{meta.icon}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#111827' }}>{meta.name}</div>
                  <div style={{ fontSize: 11, color: '#9CA3AF' }}>ML · TF-IDF Features</div>
                </div>
              </div>

              {m ? (
                <>
                  <div style={{ textAlign: 'center', marginBottom: 10 }}>
                    <div style={{ fontSize: 28, fontWeight: 800, color: meta.color, fontFamily: 'JetBrains Mono, monospace' }}>
                      {(m.f1_weighted * 100).toFixed(1)}%
                    </div>
                    <div style={{ fontSize: 11, color: '#9CA3AF' }}>Weighted F1</div>
                    <MiniBar val={m.f1_weighted} color={meta.color} />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    {[
                      ['Accuracy',  m.accuracy],
                      ['F1 Toxic',  m.f1_toxic],
                      ['Precision', m.precision_toxic],
                      ['Recall',    m.recall_toxic],
                    ].map(([label, val]) => (
                      <div key={label} style={{ background: '#F9FAFB', borderRadius: 8, padding: '6px 10px', textAlign: 'center' }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', fontFamily: 'JetBrains Mono, monospace' }}>
                          {(val * 100).toFixed(1)}%
                        </div>
                        <div style={{ fontSize: 10, color: '#9CA3AF' }}>{label}</div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: '1.5rem' }}>
                  <DotLoader color={meta.color} />
                  <div style={{ marginTop: 8, fontSize: 12, color: '#9CA3AF' }}>Loading metrics…</div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      {metrics && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
          {/* Bar chart */}
          <Card>
            <CardTitle icon="📊">Model Comparison — All Metrics</CardTitle>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={barData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#6B7280' }} />
                <YAxis domain={[75, 100]} tick={{ fontSize: 11, fill: '#9CA3AF' }} unit="%" />
                <Tooltip
                  contentStyle={{ borderRadius: 10, border: '1px solid #E5E7EB', fontSize: 12 }}
                  formatter={v => `${v}%`}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Accuracy"     fill="#7C3AED" radius={[4,4,0,0]} />
                <Bar dataKey="F1 (weighted)" fill="#EC4899" radius={[4,4,0,0]} />
                <Bar dataKey="F1 (toxic)"    fill="#2563EB" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Radar chart */}
          <Card>
            <CardTitle icon="🎯">Radar — Per-Model Deep View</CardTitle>
            {/* Model selector */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
              {['bert', 'lr', 'svm', 'nb'].map(k => (
                <button
                  key={k}
                  onClick={() => setSelected(k)}
                  style={{
                    background: selected === k ? MODEL_META[k].color : '#F9FAFB',
                    color: selected === k ? '#fff' : '#374151',
                    border: `1.5px solid ${selected === k ? MODEL_META[k].color : '#E5E7EB'}`,
                    borderRadius: 9999, padding: '4px 12px',
                    fontSize: 11, fontWeight: 600,
                    cursor: 'pointer', fontFamily: 'inherit',
                    transition: 'all 0.2s',
                  }}
                >
                  {MODEL_META[k].icon} {k.toUpperCase()}
                </button>
              ))}
            </div>
            <ResponsiveContainer width="100%" height={210}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#E5E7EB" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <PolarRadiusAxis domain={[70, 100]} tick={{ fontSize: 9, fill: '#9CA3AF' }} tickCount={3} />
                <Radar
                  dataKey="value"
                  stroke={MODEL_META[selected]?.color || '#7C3AED'}
                  fill={MODEL_META[selected]?.color || '#7C3AED'}
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
                <Tooltip formatter={v => `${v}%`} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
              </RadarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      )}

      {/* Dataset info */}
      {dsStats && (
        <Card>
          <CardTitle icon="📂">Dataset — labeled_data.csv</CardTitle>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.2rem' }}>
            {[
              { label: 'Total Tweets',       val: dsStats.stats.total.toLocaleString(),                                  color: '#7C3AED', bg: '#F5F3FF' },
              { label: 'Hate Speech (cl.0)', val: dsStats.stats.class_distribution.hate_speech.toLocaleString(),          color: '#DC2626', bg: '#FEF2F2' },
              { label: 'Offensive (cl.1)',   val: dsStats.stats.class_distribution.offensive_language.toLocaleString(),   color: '#D97706', bg: '#FFFBEB' },
              { label: 'Safe / Neither (cl.2)', val: dsStats.stats.class_distribution.neither.toLocaleString(),           color: '#059669', bg: '#ECFDF5' },
            ].map(s => (
              <div key={s.label} style={{
                background: s.bg, borderRadius: 12,
                padding: '1rem', textAlign: 'center',
              }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: s.color, fontFamily: 'JetBrains Mono, monospace' }}>{s.val}</div>
                <div style={{ fontSize: 11, color: '#6B7280', marginTop: 3 }}>{s.label}</div>
              </div>
            ))}
          </div>
          <div style={{
            background: '#F8F7FF', borderRadius: 12,
            padding: '14px 18px',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 12, color: '#4B5563', lineHeight: 1.8,
            border: '1px solid #EDE9FE',
          }}>
            <span style={{ color: '#7C3AED', fontWeight: 600 }}>Preprocessing:</span>{' '}
            lowercase → remove URLs, @mentions, #hashtags, HTML entities, RT → strip punctuation &amp; digits → tokenise → remove stopwords → rejoin<br />
            <span style={{ color: '#7C3AED', fontWeight: 600 }}>TF-IDF:</span>{' '}
            max_features=25,000 · ngram_range=(1,2) · sublinear_tf=True · min_df=2 · strip_accents=unicode<br />
            <span style={{ color: '#7C3AED', fontWeight: 600 }}>Split:</span>{' '}
            80% train / 20% test · stratified · random_state=42
          </div>
        </Card>
      )}
    </div>
  );
}