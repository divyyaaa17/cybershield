import axios from 'axios';

// Axios instance — proxied to http://localhost:8000 via package.json
const api = axios.create({
  baseURL: 'http://localhost:8000',
  timeout: 60000, // 60s — first load may need model training time
  headers: { 'Content-Type': 'application/json' },
});

// ── Health ────────────────────────────────────────────────────
export const fetchHealth = () => api.get('/health').then(r => r.data);

// ── Metrics ───────────────────────────────────────────────────
export const fetchMetrics = () => api.get('/models/metrics').then(r => r.data);

// ── Dataset stats ─────────────────────────────────────────────
export const fetchDatasetStats = () => api.get('/dataset/stats').then(r => r.data);

// ── Single prediction ─────────────────────────────────────────
export const predictSingle = (text, model = 'bert') =>
  api.post('/predict', { text, model }).then(r => r.data);

// ── Batch prediction ──────────────────────────────────────────
export const predictBatch = (texts, model = 'bert') =>
  api.post('/predict/batch', { texts, model }).then(r => r.data);

export default api;