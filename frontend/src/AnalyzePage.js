import React, { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { predictSingle } from '../utils/api';
import { getResultInfo } from '../utils/helpers';
import Card, { CardTitle } from '../components/Card';
import ResultCard from '../components/ResultCard';
import Spinner from '../components/Spinner';
import ScoreBar from '../components/ScoreBar';

const MODELS = [
  { key: 'bert', icon: '🧠', name: 'BERT', sub: 'Best · Deep Learning Ensemble', tag: 'Recommended' },
  { key: 'lr',   icon: '📈', name: 'Logistic Regression', sub: 'ML · TF-IDF', tag: null },
  { key: 'svm',  icon: '⚡', name: 'SVM', sub: 'ML · Linear Kernel', tag: null },
  { key: 'nb',   icon: '🎯', name: 'Naive Bayes', sub: 'ML · Multinomial', tag: null },
];

const EXAMPLES = [
  { label: '🔴 Toxic Example', text: "You're a worthless idiot and everyone hates you. Just kill yourself already.", cls: 'toxic' },
  { label: '🟡 Warning Example', text: "I really don't like your attitude, you should just stop posting this garbage.", cls: 'warn' },
  { label: '🟢 Safe Example', text: "This is an amazing piece of work! You've done a fantastic job, keep it up!", cls: 'safe' },
];

const PIPELINE_STEPS = [
  { icon: '📝', label: 'Input Text' },
  { icon: '🔧', label: 'Preprocess' },
  { icon: '🔢', label: 'TF-IDF' },
  { icon: '🧠', label: 'ML Model' },
  { icon: '📊', label: 'Score (0–1)' },
  { icon: '🛡️', label: 'Action' },
];

export default function AnalyzePage({ addToHistory }) {
  const [text, setText]       = useState('');
  const [model, setModel]     = useState('bert');
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState(null);
  const [step, setStep]       = useState(-1);   // pipeline animation step

  const analyze = useCallback(async (inputText = text) => {
    if (!inputText.trim()) { toast.error('Please enter a message to analyze'); return; }
    setLoading(true);
    setResult(null);

    // Animate pipeline
    setStep(0);
    const stepDelay = 220;
    for (let i = 1; i <= 5; i++) {
      await new Promise(r => setTimeout(r, stepDelay));
      setStep(i);
    }

    try {
      const data = await predictSingle(inputText, model);
      setResult({ ...data, text: inputText });
      addToHistory({ ...data, text: inputText });

      const info = getResultInfo(data.score);
      if (info.cls === 'toxic')
        toast.error(`🚫 Toxic content detected — blocked (${(data.score * 100).toFixed(0)}%)`);
      else if (info.cls === 'warn')
        toast(`⚠️ Potentially harmful content — user warned`, {
          icon: '⚠️', style: { background: '#FFFBEB', color: '#92400E' },
        });
      else
        toast.success(`✅ Safe content — allowed (${(data.score * 100).toFixed(0)}%)`);
    } catch (e) {
      const msg = e.response?.data?.detail || 'Cannot connect to backend. Is it running?';
      toast.error(msg);
    } finally {
      setLoading(false);
      setStep(-1);
    }
  }, [text, model, addToHistory]);

  const handleExample = (ex) => {
    setText(ex.text);
    analyze(ex.text);
  };

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '2rem' }}>

      {/* Pipeline visualiser */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 0,
        marginBottom: '2rem', flexWrap: 'wrap', gap: 4,
      }}>
        {PIPELINE_STEPS.map((s, i) => (
          <React.Fragment key={s.label}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: (step >= i) ? '#EDE9FE' : '#F9FAFB',
              border: `1.5px solid ${(step >= i) ? '#7C3AED' : '#E5E7EB'}`,
              color: (step >= i) ? '#5B21B6' : '#9CA3AF',
              padding: '7px 14px', borderRadius: 9999,
              fontSize: 12, fontWeight: 600,
              transition: 'all 0.3s ease',
              boxShadow: (step >= i) ? '0 0 12px rgba(124,58,237,0.2)' : 'none',
            }}>
              <span>{s.icon}</span> {s.label}
            </div>
            {i < PIPELINE_STEPS.length - 1 && (
              <div style={{
                width: 20, height: 2, flexShrink: 0,
                background: step > i ? '#7C3AED' : '#E5E7EB',
                transition: 'background 0.3s ease',
                margin: '0 2px',
              }} />
            )}
          </React.Fragment>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>

        {/* LEFT — Input panel */}
        <div>
          <Card>
            <CardTitle icon="💬">Message Analyzer</CardTitle>

            {/* Textarea */}
            <div style={{ position: 'relative', marginBottom: '1.2rem' }}>
              <textarea
                value={text}
                onChange={e => setText(e.target.value.slice(0, 600))}
                rows={6}
                placeholder="Type or paste any message here to analyze for cyberbullying, hate speech, or offensive content…"
                style={{
                  width: '100%', resize: 'vertical',
                  background: '#F5F3FF',
                  border: '2px solid transparent',
                  borderRadius: 12, padding: '14px 16px',
                  fontSize: 14, color: '#111827',
                  fontFamily: 'inherit', lineHeight: 1.6,
                  outline: 'none', transition: 'all 0.25s',
                  minHeight: 140,
                }}
                onFocus={e => { e.target.style.borderColor = '#7C3AED'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 4px rgba(124,58,237,0.08)'; }}
                onBlur={e => { e.target.style.borderColor = 'transparent'; e.target.style.background = '#F5F3FF'; e.target.style.boxShadow = 'none'; }}
              />
              <span style={{
                position: 'absolute', bottom: 10, right: 12,
                fontSize: 11, color: text.length > 500 ? '#EF4444' : '#9CA3AF',
              }}>
                {text.length}/600
              </span>
            </div>

            {/* Model selector */}
            <div style={{ marginBottom: '1.2rem' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                Select AI Model
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {MODELS.map(m => (
                  <button
                    key={m.key}
                    onClick={() => setModel(m.key)}
                    style={{
                      background: model === m.key ? '#EDE9FE' : '#F9FAFB',
                      border: `2px solid ${model === m.key ? '#7C3AED' : '#E5E7EB'}`,
                      borderRadius: 12, padding: '10px 12px',
                      cursor: 'pointer', textAlign: 'left',
                      transition: 'all 0.2s ease',
                      boxShadow: model === m.key ? '0 0 0 3px rgba(124,58,237,0.1)' : 'none',
                      fontFamily: 'inherit',
                      position: 'relative', overflow: 'hidden',
                    }}
                  >
                    {m.tag && (
                      <span style={{
                        position: 'absolute', top: 0, right: 0,
                        background: '#7C3AED', color: '#fff',
                        fontSize: 9, fontWeight: 700,
                        padding: '2px 6px', borderRadius: '0 10px 0 6px',
                      }}>{m.tag}</span>
                    )}
                    <div style={{ fontSize: 18, marginBottom: 3 }}>{m.icon}</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: model === m.key ? '#5B21B6' : '#374151' }}>{m.name}</div>
                    <div style={{ fontSize: 10, color: '#9CA3AF', marginTop: 1 }}>{m.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Analyze button */}
            <button
              onClick={() => analyze()}
              disabled={loading || !text.trim()}
              style={{
                width: '100%', padding: '13px 20px',
                background: loading || !text.trim()
                  ? '#D1D5DB'
                  : 'linear-gradient(135deg, #7C3AED, #EC4899)',
                color: '#fff', border: 'none',
                borderRadius: 12, fontSize: 15,
                fontWeight: 700, cursor: loading || !text.trim() ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                transition: 'all 0.25s ease',
                boxShadow: loading || !text.trim() ? 'none' : '0 4px 20px rgba(124,58,237,0.35)',
              }}
            >
              {loading ? (
                <><Spinner size={18} color="#fff" /> Analyzing…</>
              ) : (
                <><span>🔍</span> Analyze Message</>
              )}
            </button>

            {/* Divider */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '1.2rem 0' }}>
              <div style={{ flex: 1, height: 1, background: '#E5E7EB' }} />
              <span style={{ fontSize: 12, color: '#9CA3AF', fontWeight: 500 }}>or try an example</span>
              <div style={{ flex: 1, height: 1, background: '#E5E7EB' }} />
            </div>

            {/* Example buttons */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {EXAMPLES.map(ex => (
                <button
                  key={ex.label}
                  onClick={() => handleExample(ex)}
                  style={{
                    background: ex.cls === 'safe' ? '#ECFDF5' : ex.cls === 'warn' ? '#FFFBEB' : '#FEF2F2',
                    border: `1px solid ${ex.cls === 'safe' ? '#A7F3D0' : ex.cls === 'warn' ? '#FDE68A' : '#FECACA'}`,
                    color: ex.cls === 'safe' ? '#065F46' : ex.cls === 'warn' ? '#92400E' : '#991B1B',
                    padding: '7px 13px', borderRadius: 9999,
                    fontSize: 12, fontWeight: 600, cursor: 'pointer',
                    fontFamily: 'inherit', transition: 'all 0.2s',
                  }}
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </Card>

          {/* How it works */}
          <Card style={{ marginTop: '1.5rem' }}>
            <CardTitle icon="⚙️">How It Works</CardTitle>
            <div style={{ fontSize: 13, color: '#4B5563', lineHeight: 1.7 }}>
              {[
                { step: '01', title: 'Text Cleaning', desc: 'Remove URLs, mentions, hashtags, HTML entities, RT prefix. Strip punctuation and stopwords.' },
                { step: '02', title: 'TF-IDF Features', desc: '25,000 unigram + bigram features with sublinear TF scaling for ML models.' },
                { step: '03', title: 'Model Inference', desc: 'BERT = soft-vote ensemble (LR+SVM+NB) + lexical toxicity booster. Individual ML models also available.' },
                { step: '04', title: 'Action Decision', desc: null },
              ].map(item => (
                <div key={item.step} style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
                  <div style={{
                    background: '#EDE9FE', color: '#7C3AED',
                    borderRadius: 9999, width: 26, height: 26,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 800, flexShrink: 0,
                  }}>{item.step}</div>
                  <div>
                    <div style={{ fontWeight: 600, color: '#111827', marginBottom: 2 }}>{item.title}</div>
                    {item.desc ? (
                      <div style={{ color: '#6B7280', fontSize: 12 }}>{item.desc}</div>
                    ) : (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                        {[
                          ['safe', '0–30%', 'Allow'],
                          ['warn', '30–70%', 'Warn'],
                          ['toxic', '70–100%', 'Block'],
                        ].map(([cls, range, action]) => (
                          <span key={cls} style={{
                            background: cls === 'safe' ? '#D1FAE5' : cls === 'warn' ? '#FEF3C7' : '#FEE2E2',
                            color: cls === 'safe' ? '#065F46' : cls === 'warn' ? '#92400E' : '#991B1B',
                            padding: '2px 8px', borderRadius: 9999,
                            fontSize: 11, fontWeight: 600,
                          }}>{range} → {action}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* RIGHT — Result panel */}
        <div>
          {loading && (
            <Card>
              <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                <div style={{ fontSize: 36, marginBottom: 16 }}>🧠</div>
                <div style={{ fontWeight: 700, fontSize: 16, color: '#374151', marginBottom: 8 }}>
                  Analyzing with {MODELS.find(m => m.key === model)?.name}…
                </div>
                <div style={{ fontSize: 13, color: '#9CA3AF', marginBottom: 24 }}>
                  Running through the detection pipeline
                </div>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <Spinner size={32} color="#7C3AED" />
                </div>
              </div>
            </Card>
          )}

          {result && !loading && (
            <>
              <div style={{ marginBottom: '1.2rem', fontWeight: 700, fontSize: 15, color: '#374151' }}>
                📋 Analysis Result
              </div>
              <ResultCard
                result={result}
                onBlock={() => toast.error('Comment blocked')}
                onReport={() => toast('Reported to moderators', { icon: '📢' })}
              />

              {/* Clean text preview */}
              {result.clean_text && (
                <Card style={{ marginTop: '1.2rem' }}>
                  <CardTitle icon="🔧">Preprocessed Text</CardTitle>
                  <div style={{
                    background: '#F8F7FF', borderRadius: 10,
                    padding: '12px 14px',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: 13, color: '#374151', lineHeight: 1.6,
                    border: '1px solid #EDE9FE',
                    wordBreak: 'break-word',
                  }}>
                    {result.clean_text || <em style={{ color: '#9CA3AF' }}>Empty after cleaning</em>}
                  </div>
                  <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 8 }}>
                    Stopwords removed · URLs stripped · Lowercased · Punctuation removed
                  </div>
                </Card>
              )}
            </>
          )}

          {!result && !loading && (
            <Card style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>🛡️</div>
              <div style={{ fontWeight: 700, fontSize: 18, color: '#374151', marginBottom: 8 }}>
                Ready to Analyze
              </div>
              <div style={{ fontSize: 14, color: '#9CA3AF', lineHeight: 1.7, maxWidth: 300, margin: '0 auto' }}>
                Enter any text on the left and click Analyze, or use one of the example buttons to see the system in action.
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}