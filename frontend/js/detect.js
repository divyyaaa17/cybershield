const session = requireRole("user"), detForm = document.querySelector("#detectForm"), resBox = document.querySelector("#resultBox"), mTable = document.querySelector("#modelTable");
async function loadModels() {
  try {
    const d = await api("/models/comparison");
    mTable.innerHTML = d.comparison.map(r => `<tr><td>${r.algorithm}</td><td>${(r.accuracy * 100).toFixed(1)}%</td><td>${(r.precision * 100).toFixed(1)}%</td><td>${(r.recall * 100).toFixed(1)}%</td><td>${(r.f1_score * 100).toFixed(1)}%</td></tr>`).join("");
    document.querySelector("#bestModel").textContent = `${d.best_algorithm}. ${d.explanation}`;
  } catch (err) { toast(err.message); }
}
if (detForm) detForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = document.querySelector("#message").value.trim(), model = document.querySelector("#model").value;
  if (!msg) return toast("Please enter a message.");
  try {
    const d = await api("/predict", { method: "POST", body: JSON.stringify({ user_id: session.id, message: msg, model }) });
    const cls = actionClass(d.action);
    resBox.className = `panel result show ${cls}`;
    resBox.innerHTML = `<h3>${d.prediction} Message</h3><p><strong>Toxicity Score:</strong> ${d.score_percent}%</p><p><strong>Action Taken:</strong> ${d.action}</p><div class="progress"><span style="width:${d.score_percent}%; background:var(--${cls === "block" ? "danger" : cls});"></span></div><p><strong>Best Algorithm:</strong> ${d.best_algorithm}</p><p>${d.explanation}</p>`;
    if (d.action === "Warn") alert("Warning: This message may be harmful. Please reconsider.");
    if (d.action === "Block") alert("Message blocked due to harmful content.");
  } catch (err) { toast(err.message); }
});
loadModels();
