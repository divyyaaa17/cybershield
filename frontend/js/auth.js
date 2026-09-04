const roleBtns = document.querySelectorAll("[data-role]"), roleIn = document.querySelector("#role");
roleBtns.forEach(b => b.addEventListener("click", () => {
  roleIn.value = b.dataset.role;
  roleBtns.forEach(btn => btn.classList.remove("btn"));
  b.classList.add("btn");
}));

const handleAuth = (formId, path, msg) => {
  const f = document.querySelector(formId);
  if (f) f.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const d = await api(path, { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(f).entries())) });
      setSession(d.account); toast(msg);
      window.location.href = d.account.role === "admin" ? "admin.html" : "detect.html";
    } catch (err) { toast(err.message); }
  });
};
handleAuth("#loginForm", "/auth/login", "Login successful");
handleAuth("#signupForm", "/auth/signup", "Signup successful");
