import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Toaster, toast } from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';

const API = axios.create({ baseURL: 'http://localhost:8000', timeout: 60000 });

const S = {
  page: { minHeight: '100vh', background: '#F8F7FF', color: '#111827' },
  card: { background: '#fff', borderRadius: 16, padding: '1.5rem', border: '1px solid rgba(124,58,237,0.12)', boxShadow: '0 4px 22px rgba(124,58,237,0.08)' },
  input: { width: '100%', background: '#F5F3FF', border: '2px solid transparent', borderRadius: 12, padding: '13px 16px', fontSize: 14, fontFamily: 'inherit', color: '#111827', outline: 'none' },
  btn: { border: 'none', borderRadius: 12, padding: '11px 18px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 8 },
};

const MODEL_LABELS = {
  bert: 'BERT Ensemble',
  lr: 'Logistic Regression',
  svm: 'SVM',
  nb: 'Naive Bayes',
};

const SAMPLE_COMMENTS = [
  'You are such a talented artist, keep creating amazing things!',
  'Nobody asked for your opinion, just shut up you absolute idiot',
  "I don't fully agree with your post but I see where you're coming from",
  'Kill yourself you worthless piece of garbage, everyone hates you',
  'Amazing photo! The lighting is beautiful',
];

function getInfo(score) {
  if (score < 0.3) return { label: 'Safe', cls: 'safe', color: '#059669', bg: '#ECFDF5', border: '#A7F3D0', action: 'allow' };
  if (score < 0.7) return { label: 'Warning', cls: 'warn', color: '#D97706', bg: '#FFFBEB', border: '#FDE68A', action: 'warn' };
  return { label: 'Toxic', cls: 'toxic', color: '#DC2626', bg: '#FEF2F2', border: '#FECACA', action: 'block' };
}

function Header({ tab, setTab, stats, apiStatus }) {
  const tabs = [
    ['analyze', 'Analyze'],
    ['social', 'Social Feed'],
    ['models', 'AI Models'],
    ['dashboard', 'Dashboard'],
  ];

  return (
    <div style={{ background: 'linear-gradient(135deg,#2D1B69,#11052C 55%,#0D1B4B)', color: '#fff' }}>
      <div style={{ maxWidth: 1220, margin: '0 auto', padding: '1.25rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontWeight: 900, fontSize: 24 }}>CyberGuard AI</div>
          <div style={{ color: 'rgba(255,255,255,0.62)', fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase' }}>Cyberbullying Protection System</div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {tabs.map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} style={{
              ...S.btn,
              background: tab === key ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.08)',
              color: '#fff',
              border: `1px solid ${tab === key ? 'rgba(255,255,255,0.38)' : 'rgba(255,255,255,0.12)'}`,
            }}>{label}</button>
          ))}
        </div>
        <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>
          {apiStatus === 'ready' ? 'API Ready' : apiStatus === 'training' ? 'Training...' : 'API Offline'} · {stats.total} analyzed
        </div>
      </div>
    </div>
  );
}

function ResultCard({ result }) {
  const info = getInfo(result.score);
  return (
    <div style={{ background: info.bg, border: `1.5px solid ${info.border}`, borderRadius: 14, padding: '1.2rem', marginTop: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
        <span style={{ color: info.color, fontWeight: 900 }}>{info.label}</span>
        <span style={{ color: '#6B7280' }}>{MODEL_LABELS[result.model] || result.model}</span>
      </div>
      <div style={{ background: 'rgba(255,255,255,0.75)', borderRadius: 10, padding: 12, color: '#374151', fontStyle: 'italic' }}>
        "{result.text}"
      </div>
      <div style={{ marginTop: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#6B7280', marginBottom: 5 }}>
          <span>Toxicity Score</span>
          <strong style={{ color: info.color }}>{Math.round(result.score * 100)}%</strong>
        </div>
        <div style={{ height: 8, background: 'rgba(0,0,0,0.08)', borderRadius: 999, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${Math.round(result.score * 100)}%`, background: info.color }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
        <button style={{ ...S.btn, background: info.bg, color: info.color, border: `1px solid ${info.border}` }}>Action: {result.action?.toUpperCase()}</button>
        <button style={{ ...S.btn, background: '#F3F4F6', color: '#374151' }} onClick={() => toast.success('Action recorded')}>Approve</button>
      </div>
    </div>
  );
}

function AnalyzePage({ addToHistory }) {
  const [text, setText] = useState('');
  const [model, setModel] = useState('bert');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const analyze = useCallback(async (input = text) => {
    if (!input.trim()) {
      toast.error('Please enter a message');
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const { data } = await API.post('/predict', { text: input, model });
      const enriched = { ...data, text: input, time: new Date().toLocaleTimeString() };
      setResult(enriched);
      addToHistory(enriched);
      toast.success(`Prediction: ${getInfo(data.score).label}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Cannot connect to backend');
    } finally {
      setLoading(false);
    }
  }, [text, model, addToHistory]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '1.5rem' }}>
      <div style={S.card}>
        <h2 style={{ marginTop: 0 }}>Message Analyzer</h2>
        <textarea rows={7} value={text} onChange={(e) => setText(e.target.value.slice(0, 600))} placeholder="Type or paste a message to analyze..." style={{ ...S.input, resize: 'vertical' }} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, margin: '1rem 0' }}>
          {Object.entries(MODEL_LABELS).map(([key, label]) => (
            <button key={key} onClick={() => setModel(key)} style={{ ...S.btn, justifyContent: 'center', background: model === key ? '#EDE9FE' : '#F9FAFB', color: model === key ? '#5B21B6' : '#374151', border: `2px solid ${model === key ? '#7C3AED' : '#E5E7EB'}` }}>
              {label}
            </button>
          ))}
        </div>
        <button onClick={() => analyze()} disabled={loading} style={{ ...S.btn, width: '100%', justifyContent: 'center', background: loading ? '#D1D5DB' : 'linear-gradient(135deg,#7C3AED,#EC4899)', color: '#fff' }}>
          {loading ? 'Analyzing...' : 'Analyze Message'}
        </button>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
          {[
            'You are amazing and helpful',
            'You are stupid and worthless',
            'I do not agree with this post',
          ].map((sample) => (
            <button key={sample} style={{ ...S.btn, background: '#F5F3FF', color: '#5B21B6', padding: '8px 10px' }} onClick={() => { setText(sample); analyze(sample); }}>
              Try Example
            </button>
          ))}
        </div>
      </div>
      <div style={S.card}>
        <h2 style={{ marginTop: 0 }}>Analysis Result</h2>
        {loading && <p style={{ color: '#6B7280' }}>Running model pipeline...</p>}
        {!loading && result && <ResultCard result={result} />}
        {!loading && !result && <p style={{ color: '#6B7280' }}>Enter text and run analysis to see the result.</p>}
      </div>
    </div>
  );
}

function SocialPage({ addToHistory }) {
  const [feed, setFeed] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const analyzeFeed = async () => {
    const texts = feed.split('\n').map((line) => line.trim()).filter(Boolean);
    if (!texts.length) {
      toast.error('Enter comments, one per line');
      return;
    }
    setLoading(true);
    try {
      const { data } = await API.post('/predict/batch', { texts, model: 'bert' });
      const enriched = data.results.map((item, index) => ({ ...item, text: texts[index], time: new Date().toLocaleTimeString() }));
      setResults(enriched);
      enriched.forEach(addToHistory);
      toast.success(`Analyzed ${enriched.length} comments`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Cannot connect to backend');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div style={S.card}>
        <h2 style={{ marginTop: 0 }}>Social Media Feed Analyzer</h2>
        <textarea rows={7} value={feed} onChange={(e) => setFeed(e.target.value)} placeholder="Paste comments here, one per line..." style={{ ...S.input, resize: 'vertical' }} />
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
          <button onClick={analyzeFeed} style={{ ...S.btn, background: '#7C3AED', color: '#fff' }}>{loading ? 'Analyzing...' : 'Analyze Feed'}</button>
          <button onClick={() => setFeed(SAMPLE_COMMENTS.join('\n'))} style={{ ...S.btn, background: '#EDE9FE', color: '#5B21B6' }}>Load Sample Feed</button>
          <button onClick={() => { setFeed(''); setResults([]); }} style={{ ...S.btn, background: '#FEE2E2', color: '#991B1B' }}>Clear</button>
        </div>
      </div>
      {results.map((result, index) => <ResultCard key={`${result.text}-${index}`} result={result} />)}
      {!results.length && <div style={{ ...S.card, color: '#6B7280', textAlign: 'center' }}>Feed results will appear here.</div>}
    </div>
  );
}

function ModelsPage({ metrics }) {
  const rows = Object.entries(metrics || {}).map(([key, value]) => ({
    key,
    name: value.name || MODEL_LABELS[key],
    accuracy: Math.round((value.accuracy || 0) * 1000) / 10,
    f1: Math.round((value.f1_weighted || 0) * 1000) / 10,
    precision: Math.round((value.precision_toxic || 0) * 1000) / 10,
    recall: Math.round((value.recall_toxic || 0) * 1000) / 10,
  }));

  return (
    <div style={S.card}>
      <h2 style={{ marginTop: 0 }}>AI Model Performance</h2>
      <div style={{ height: 260, marginBottom: 20 }}>
        <ResponsiveContainer>
          <BarChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="key" />
            <YAxis domain={[70, 100]} />
            <Tooltip />
            <Bar dataKey="accuracy" fill="#7C3AED" name="Accuracy" radius={[6, 6, 0, 0]} />
            <Bar dataKey="f1" fill="#EC4899" name="F1" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr style={{ color: '#6B7280', textAlign: 'left' }}><th>Model</th><th>Accuracy</th><th>F1</th><th>Precision</th><th>Recall</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} style={{ borderTop: '1px solid #E5E7EB' }}>
                <td style={{ padding: 10, fontWeight: 700 }}>{row.name}</td>
                <td style={{ padding: 10 }}>{row.accuracy}%</td>
                <td style={{ padding: 10 }}>{row.f1}%</td>
                <td style={{ padding: 10 }}>{row.precision}%</td>
                <td style={{ padding: 10 }}>{row.recall}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DashboardPage({ history, stats }) {
  const pie = [
    { name: 'Safe', value: stats.safe, color: '#059669' },
    { name: 'Warning', value: stats.warn, color: '#D97706' },
    { name: 'Toxic', value: stats.toxic, color: '#DC2626' },
  ].filter((item) => item.value > 0);
  const modelData = ['bert', 'lr', 'svm', 'nb'].map((model) => ({
    model: model.toUpperCase(),
    count: history.filter((item) => item.model === model).length,
  }));

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 14 }}>
        {[
          ['Total Analyzed', stats.total, '#7C3AED'],
          ['Toxic Detected', stats.toxic, '#DC2626'],
          ['Warnings', stats.warn, '#D97706'],
          ['Safe Messages', stats.safe, '#059669'],
        ].map(([label, value, color]) => (
          <div key={label} style={S.card}>
            <div style={{ color: '#6B7280', fontSize: 12, fontWeight: 800, textTransform: 'uppercase' }}>{label}</div>
            <div style={{ color, fontSize: 32, fontWeight: 900 }}>{value}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div style={S.card}>
          <h3>Category Distribution</h3>
          <div style={{ height: 230 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pie} dataKey="value" nameKey="name" outerRadius={85} label>
                  {pie.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div style={S.card}>
          <h3>Queries by Model</h3>
          <div style={{ height: 230 }}>
            <ResponsiveContainer>
              <BarChart data={modelData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="model" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#7C3AED" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div style={S.card}>
        <h3>Analysis History</h3>
        {history.length === 0 ? <p style={{ color: '#6B7280' }}>No analysis history yet.</p> : history.slice(0, 40).map((item, index) => (
          <div key={`${item.text}-${index}`} style={{ display: 'grid', gridTemplateColumns: '1fr 90px 90px 90px', gap: 10, padding: '10px 0', borderTop: '1px solid #E5E7EB' }}>
            <span style={{ overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{item.text}</span>
            <strong style={{ color: getInfo(item.score).color }}>{getInfo(item.score).label}</strong>
            <span>{Math.round(item.score * 100)}%</span>
            <span>{item.model?.toUpperCase()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState('analyze');
  const [apiStatus, setApiStatus] = useState('offline');
  const [metrics, setMetrics] = useState({});
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({ total: 0, toxic: 0, warn: 0, safe: 0, blocked: 0 });

  const addToHistory = useCallback((result) => {
    setHistory((prev) => [result, ...prev].slice(0, 100));
    setStats((prev) => {
      const info = getInfo(result.score);
      return {
        ...prev,
        total: prev.total + 1,
        toxic: prev.toxic + (info.cls === 'toxic' ? 1 : 0),
        warn: prev.warn + (info.cls === 'warn' ? 1 : 0),
        safe: prev.safe + (info.cls === 'safe' ? 1 : 0),
        blocked: prev.blocked + (result.action === 'block' ? 1 : 0),
      };
    });
  }, []);

  useEffect(() => {
    const check = async () => {
      try {
        const { data } = await API.get('/health');
        setApiStatus(data.models_trained ? 'ready' : 'training');
        const metricsResponse = await API.get('/models/metrics');
        if (metricsResponse.data.status === 'ready') setMetrics(metricsResponse.data.metrics);
      } catch {
        setApiStatus('offline');
      }
    };
    check();
    const id = setInterval(check, 5000);
    return () => clearInterval(id);
  }, []);

  const content = useMemo(() => {
    if (tab === 'social') return <SocialPage addToHistory={addToHistory} />;
    if (tab === 'models') return <ModelsPage metrics={metrics} />;
    if (tab === 'dashboard') return <DashboardPage history={history} stats={stats} />;
    return <AnalyzePage addToHistory={addToHistory} />;
  }, [tab, addToHistory, metrics, history, stats]);

  return (
    <div style={S.page}>
      <Toaster position="top-right" />
      <Header tab={tab} setTab={setTab} stats={stats} apiStatus={apiStatus} />
      {apiStatus === 'offline' && (
        <div style={{ maxWidth: 1220, margin: '1rem auto 0', padding: '0 2rem' }}>
          <div style={{ ...S.card, color: '#DC2626', borderColor: '#FECACA' }}>Backend offline. Start FastAPI on localhost:8000.</div>
        </div>
      )}
      <main style={{ maxWidth: 1220, margin: '0 auto', padding: '2rem' }}>
        {content}
      </main>
    </div>
  );
}
