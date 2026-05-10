requireRole("admin");

async function loadAdminDashboard() {
  try {
    const data = await api("/admin/dashboard");
    document.querySelector("#stats").innerHTML = `
      <div class="card"><p>Total Users Logged In</p><div class="metric">${data.users_logged_in}</div></div>
      <div class="card"><p>User Accounts</p><div class="metric">${data.total_users}</div></div>
      <div class="card"><p>Toxic Messages</p><div class="metric">${data.toxic_messages_detected}</div></div>
      <div class="card"><p>Total Detections</p><div class="metric">${data.detection_statistics.total}</div></div>
    `;
    document.querySelector("#usersTable").innerHTML = data.users.map((user) => `
      <tr><td>${user.name}</td><td>${user.email}</td><td>${formatDate(user.created_at)}</td></tr>
    `).join("") || `<tr><td colspan="3">No users yet.</td></tr>`;
    document.querySelector("#searchTable").innerHTML = data.user_searches.map((row) => `
      <tr><td>${row.user_id}</td><td>${row.message}</td><td>${row.prediction}</td><td>${row.action}</td><td>${formatDate(row.created_at)}</td></tr>
    `).join("") || `<tr><td colspan="5">No searches yet.</td></tr>`;
    document.querySelector("#activityTable").innerHTML = data.recent_activity.map((row) => `
      <tr><td>${row.user_id}</td><td>${row.activity}</td><td>${row.role || "user"}</td><td>${formatDate(row.created_at)}</td></tr>
    `).join("") || `<tr><td colspan="4">No activity yet.</td></tr>`;
    document.querySelector("#modelTable").innerHTML = data.model_comparison.map((row) => `
      <tr><td>${row.algorithm}</td><td>${row.accuracy}</td><td>${row.precision}</td><td>${row.recall}</td><td>${row.f1_score}</td></tr>
    `).join("");
    document.querySelector("#bestAlgorithm").textContent = data.best_algorithm;
  } catch (error) {
    toast(error.message);
  }
}

loadAdminDashboard();
