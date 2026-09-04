const API_BASE = window.location.port === "8000" ? "" : "http://localhost:8000";
const getSession = () => JSON.parse(localStorage.getItem("cybershield_session") || "null");
const setSession = (acc) => localStorage.setItem("cybershield_session", JSON.stringify(acc));
const logout = () => { localStorage.removeItem("cybershield_session"); window.location.href = "index.html"; };
const requireRole = (role) => {
  const s = getSession();
  if (!s || s.role !== role) { window.location.href = "login.html"; return null; }
  return s;
};
async function api(path, opt = {}) {
  const res = await fetch(`${API_BASE}${path}`, { headers: { "Content-Type": "application/json", ...(opt.headers || {}) }, ...opt });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || "Request failed");
  return data;
}
function toast(msg) {
  let el = document.querySelector(".toast") || document.createElement("div");
  if (!el.parentNode) { el.className = "toast"; document.body.appendChild(el); }
  el.textContent = msg; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3200);
}
const actionClass = (act) => act === "Allow" ? "safe" : act === "Warn" ? "warn" : "block";
const formatDate = (val) => new Date(val || Date.now()).toLocaleString();
