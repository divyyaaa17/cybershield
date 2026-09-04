const session = requireRole("user");
const renderProfile = (acc) => {
  document.querySelector("#profileBox").innerHTML = `<p><strong>Name:</strong> ${acc.name}</p><p><strong>Email:</strong> ${acc.email}</p><p><strong>Role:</strong> ${acc.role}</p><p><strong>Joined:</strong> ${formatDate(acc.created_at)}</p>`;
  document.querySelector("#profileName").value = acc.name;
  document.querySelector("#profileEmail").value = acc.email;
};
document.querySelector("#profileForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const d = await api(`/users/${session.id}`, { method: "PUT", body: JSON.stringify(Object.fromEntries(new FormData(e.target).entries())) });
    setSession(d.account); renderProfile(d.account); toast("Profile updated");
  } catch (err) { toast(err.message); }
});
renderProfile(session);
