const session = requireRole("user");
const table = document.querySelector("#historyTable");

async function loadHistory() {
  try {
    const data = await api(`/history/${session.id}`);
    table.innerHTML = data.history.map((row) => `
      <tr>
        <td>${row.message}</td>
        <td>${row.prediction}</td>
        <td>${(row.toxicity_score * 100).toFixed(1)}%</td>
        <td>${row.action}</td>
        <td>${formatDate(row.created_at)}</td>
      </tr>
    `).join("") || `<tr><td colspan="5">No prediction history yet.</td></tr>`;
  } catch (error) {
    toast(error.message);
  }
}

document.querySelector("#clearHistory").addEventListener("click", async () => {
  if (!confirm("Clear all history?")) return;
  try {
    await api(`/history/${session.id}`, { method: "DELETE" });
    toast("History cleared");
    loadHistory();
  } catch (error) {
    toast(error.message);
  }
});

loadHistory();
