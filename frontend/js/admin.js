requireRole("admin");
async function loadDashboard() {
  try {
    const d = await api("/admin/dashboard");
    document.querySelector("#stats").innerHTML = `
      <div class="card"><p>Total Users Logged In</p><div class="metric">${d.users_logged_in}</div></div>
      <div class="card"><p>User Accounts</p><div class="metric">${d.total_users}</div></div>
      <div class="card"><p>Toxic Messages</p><div class="metric">${d.toxic_messages_detected}</div></div>
      <div class="card"><p>Total Detections</p><div class="metric">${d.detection_statistics.total}</div></div>
    `;
    const setHtml = (sel, arr, fn, empty) => document.querySelector(sel).innerHTML = arr.map(fn).join("") || empty;
    setHtml("#usersTable", d.users, u => `<tr><td>${u.name}</td><td>${u.email}</td><td>${formatDate(u.created_at)}</td></tr>`, `<tr><td colspan="3">No users yet.</td></tr>`);
    setHtml("#searchTable", d.user_searches, r => `<tr><td>${r.user_id}</td><td>${r.message}</td><td>${r.prediction}</td><td>${r.action}</td><td>${formatDate(r.created_at)}</td></tr>`, `<tr><td colspan="5">No searches yet.</td></tr>`);
    setHtml("#activityTable", d.recent_activity, r => `<tr><td>${r.user_id}</td><td>${r.activity}</td><td>${r.role || "user"}</td><td>${formatDate(r.created_at)}</td></tr>`, `<tr><td colspan="4">No activity yet.</td></tr>`);
    setHtml("#modelTable", d.model_comparison, r => `<tr><td>${r.algorithm}</td><td>${r.accuracy}</td><td>${r.precision}</td><td>${r.recall}</td><td>${r.f1_score}</td></tr>`, "");
    document.querySelector("#bestAlgorithm").textContent = d.best_algorithm;
  } catch (err) { toast(err.message); }
}
loadDashboard();
