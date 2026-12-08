// Switching between the dusk and day pond
const root = document.documentElement;
const toggle = document.querySelector("[data-theme-toggle]");

function label() {
  const light = root.dataset.theme === "light";
  toggle.setAttribute("aria-label", light ? "Switch to dusk theme" : "Switch to day theme");
}

toggle.addEventListener("click", () => {
  const next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  try { localStorage.setItem("theme", next); } catch {}
  label();
  document.dispatchEvent(new Event("themechange"));
});

label();
