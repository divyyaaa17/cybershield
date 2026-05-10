// ── Score → label info ────────────────────────────────────────
export function getResultInfo(score) {
  if (score < 0.30) {
    return {
      label:      'Safe',
      cls:        'safe',
      action:     'allow',
      actionText: 'Allow Post',
      icon:       '✅',
      emoji:      '🟢',
      color:      '#059669',
      bgColor:    '#ECFDF5',
      borderColor:'#A7F3D0',
      barClass:   'bar-safe',
    };
  }
  if (score < 0.70) {
    return {
      label:      'Warning',
      cls:        'warn',
      action:     'warn',
      actionText: 'Warn User',
      icon:       '⚠️',
      emoji:      '🟡',
      color:      '#D97706',
      bgColor:    '#FFFBEB',
      borderColor:'#FDE68A',
      barClass:   'bar-warn',
    };
  }
  return {
    label:      'Toxic',
    cls:        'toxic',
    action:     'block',
    actionText: 'Block Post',
    icon:       '🚫',
    emoji:      '🔴',
    color:      '#DC2626',
    bgColor:    '#FEF2F2',
    borderColor:'#FECACA',
    barClass:   'bar-toxic',
  };
}

// ── Format percentage ─────────────────────────────────────────
export const pct = (v) => `${Math.round(v * 100)}%`;
export const pctNum = (v) => Math.round(v * 100);
export const pctOne = (v) => (v * 100).toFixed(1);

// ── Time ──────────────────────────────────────────────────────
export const timeNow = () =>
  new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

// ── Avatar colours ────────────────────────────────────────────
export const AVATAR_COLORS = [
  '#7C3AED','#EC4899','#059669','#D97706','#2563EB',
  '#DC2626','#0891B2','#7C3AED','#BE185D','#047857',
];

export const avatarColor = (i) => AVATAR_COLORS[i % AVATAR_COLORS.length];

// ── Model display names ───────────────────────────────────────
export const MODEL_LABELS = {
  bert: 'BERT (Ensemble)',
  lr:   'Logistic Regression',
  svm:  'SVM',
  nb:   'Naive Bayes',
};

// ── Sample feed for demo ──────────────────────────────────────
export const SAMPLE_COMMENTS = [
  "You are such a talented artist, keep creating amazing things!",
  "Nobody asked for your opinion, just shut up you absolute idiot",
  "I don't fully agree with your post but I see where you're coming from",
  "Kill yourself you worthless piece of garbage, everyone hates you",
  "Amazing photo! Where was this taken? The lighting is beautiful",
  "You're so ugly, no wonder you have literally zero friends lol",
  "Interesting perspective, though I see it a bit differently",
  "I will make your life hell if you post that again, watch yourself",
  "Great job on the project! Super impressive work, keep it up!",
  "Everyone in school thinks you're a complete loser and a freak",
  "This post really made my day better, thank you for sharing!",
  "You should just disappear, the world would be better without you",
];

// ── Truncate text ─────────────────────────────────────────────
export const truncate = (text, max = 80) =>
  text.length > max ? text.slice(0, max) + '…' : text;