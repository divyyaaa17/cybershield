const session = requireRole("user"), histTable = document.querySelector("#historyTable");
async function loadHistory() {
  try {
    const d = await api(`/history/${session.id}`);
    histTable.innerHTML = d.history.map(r => `<tr><td>${r.message}</td><td>${r.prediction}</td><td>${(r.toxicity_score * 100).toFixed(1)}%</td><td>${r.action}</td><td>${formatDate(r.created_at)}</td></tr>`).join("") || `<tr><td colspan="5">No prediction history yet.</td></tr>`;
  } catch (err) { toast(err.message); }
}
document.querySelector("#clearHistory").addEventListener("click", async () => {
  if (confirm("Clear all history?")) {
    try {
      await api(`/history/${session.id}`, { method: "DELETE" });
      toast("History cleared"); loadHistory();
    } catch (err) { toast(err.message); }
  }
});
loadHistory();
