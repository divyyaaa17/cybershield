const session = requireRole("user");
const historySelect = document.querySelector("#historySelect");
const reportBox = document.querySelector("#reportBox");
let latestReport = null;

async function loadHistoryOptions() {
  try {
    const data = await api(`/history/${session.id}`);
    historySelect.innerHTML = data.history.map((row) => `
      <option value="${row.id}">${row.message.slice(0, 80)} - ${row.action}</option>
    `).join("");
  } catch (error) {
    toast(error.message);
  }
}

document.querySelector("#reportForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!historySelect.value) {
    toast("No history record selected.");
    return;
  }
  try {
    const data = await api("/reports", {
      method: "POST",
      body: JSON.stringify({ user_id: session.id, history_id: historySelect.value }),
    });
    latestReport = data.report;
    reportBox.classList.add("show");
    reportBox.innerHTML = `
      <h3>Generated Report</h3>
      <p><strong>Message:</strong> ${latestReport.message}</p>
      <p><strong>Toxicity Score:</strong> ${(latestReport.toxicity_score * 100).toFixed(1)}%</p>
      <p><strong>Prediction:</strong> ${latestReport.prediction}</p>
      <p><strong>Action:</strong> ${latestReport.action}</p>
      <p><strong>Best Algorithm:</strong> ${latestReport.best_algorithm}</p>
    `;
  } catch (error) {
    toast(error.message);
  }
});

document.querySelector("#downloadReport").addEventListener("click", () => {
  if (!latestReport) {
    toast("Generate a report first.");
    return;
  }
  const text = [
    "CyberShield Detection Report",
    `Message: ${latestReport.message}`,
    `Toxicity Score: ${(latestReport.toxicity_score * 100).toFixed(1)}%`,
    `Prediction Result: ${latestReport.prediction}`,
    `Final Action Taken: ${latestReport.action}`,
    `Best Algorithm: ${latestReport.best_algorithm}`,
    "Model Comparison:",
    ...latestReport.model_comparison.map((row) =>
      `${row.algorithm}: Accuracy ${row.accuracy}, Precision ${row.precision}, Recall ${row.recall}, F1 ${row.f1_score}`
    ),
  ].join("\n");
  const blob = new Blob([text], { type: "text/plain" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "cybershield-report.txt";
  link.click();
});

loadHistoryOptions();
