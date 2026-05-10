const session = requireRole("user");

function renderProfile(account) {
  document.querySelector("#profileBox").innerHTML = `
    <p><strong>Name:</strong> ${account.name}</p>
    <p><strong>Email:</strong> ${account.email}</p>
    <p><strong>Role:</strong> ${account.role}</p>
    <p><strong>Joined:</strong> ${formatDate(account.created_at)}</p>
  `;
  document.querySelector("#profileName").value = account.name;
  document.querySelector("#profileEmail").value = account.email;
}

document.querySelector("#profileForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = Object.fromEntries(new FormData(event.target).entries());
  try {
    const data = await api(`/users/${session.id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    });
    setSession(data.account);
    renderProfile(data.account);
    toast("Profile updated");
  } catch (error) {
    toast(error.message);
  }
});

renderProfile(session);
