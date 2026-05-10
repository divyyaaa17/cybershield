const session = requireRole("user");
const detectForm = document.querySelector("#detectForm");
const resultBox = document.querySelector("#resultBox");
const modelTable = document.querySelector("#modelTable");

async function loadModelComparison() {
  try {
    const data = await api("/models/comparison");
    modelTable.innerHTML = data.comparison.map((row) => `
      <tr>
        <td>${row.algorithm}</td>
        <td>${(row.accuracy * 100).toFixed(1)}%</td>
        <td>${(row.precision * 100).toFixed(1)}%</td>
        <td>${(row.recall * 100).toFixed(1)}%</td>
        <td>${(row.f1_score * 100).toFixed(1)}%</td>
      </tr>
    `).join("");
    document.querySelector("#bestModel").textContent = `${data.best_algorithm}. ${data.explanation}`;
  } catch (error) {
    toast(error.message);
  }
}

detectForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = document.querySelector("#message").value.trim();
  const model = document.querySelector("#model").value;
  if (!message) {
    toast("Please enter a message.");
    return;
  }
  try {
    const data = await api("/predict", {
      method: "POST",
      body: JSON.stringify({ user_id: session.id, message, model }),
    });
    const cls = actionClass(data.action);
    resultBox.className = `panel result show ${cls}`;
    resultBox.innerHTML = `
      <h3>${data.prediction} Message</h3>
      <p><strong>Toxicity Score:</strong> ${data.score_percent}%</p>
      <p><strong>Action Taken:</strong> ${data.action}</p>
      <div class="progress"><span style="width:${data.score_percent}%; background:var(--${cls === "block" ? "danger" : cls});"></span></div>
      <p><strong>Best Algorithm:</strong> ${data.best_algorithm}</p>
      <p>${data.explanation}</p>
    `;
    if (data.action === "Warn") {
      alert("Warning: This message may be harmful. Please reconsider.");
    }
    if (data.action === "Block") {
      alert("Message blocked due to harmful content.");
    }
  } catch (error) {
    toast(error.message);
  }
});

loadModelComparison();
