const roleButtons = document.querySelectorAll("[data-role]");
const roleInput = document.querySelector("#role");

roleButtons.forEach((button) => {
  button.addEventListener("click", () => {
    roleInput.value = button.dataset.role;
    roleButtons.forEach((item) => item.classList.remove("btn"));
    button.classList.add("btn");
  });
});

const loginForm = document.querySelector("#loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(loginForm).entries());
    try {
      const data = await api("/auth/login", { method: "POST", body: JSON.stringify(body) });
      setSession(data.account);
      toast("Login successful");
      window.location.href = data.account.role === "admin" ? "admin.html" : "detect.html";
    } catch (error) {
      toast(error.message);
    }
  });
}

const signupForm = document.querySelector("#signupForm");
if (signupForm) {
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(signupForm).entries());
    try {
      const data = await api("/auth/signup", { method: "POST", body: JSON.stringify(body) });
      setSession(data.account);
      toast("Signup successful");
      window.location.href = data.account.role === "admin" ? "admin.html" : "detect.html";
    } catch (error) {
      toast(error.message);
    }
  });
}
