const API_BASE = "http://localhost:8000";

function getSession() {
  return JSON.parse(localStorage.getItem("cybershield_session") || "null");
}

function setSession(account) {
  localStorage.setItem("cybershield_session", JSON.stringify(account));
}

function logout() {
  localStorage.removeItem("cybershield_session");
  window.location.href = "index.html";
}

function requireRole(role) {
  const session = getSession();
  if (!session || session.role !== role) {
    window.location.href = "login.html";
    return null;
  }
  return session;
}

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || "Request failed");
  }
  return data;
}

function toast(message) {
  let el = document.querySelector(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3200);
}

function actionClass(action) {
  if (action === "Allow") return "safe";
  if (action === "Warn") return "warn";
  return "block";
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : new Date().toLocaleString();
}
