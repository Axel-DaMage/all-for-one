const root = document.documentElement;
const toggle = document.querySelector("#theme-toggle");
const savedTheme = localStorage.getItem("afo-theme");

if (savedTheme) root.dataset.theme = savedTheme;
toggle?.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));

toggle?.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  localStorage.setItem("afo-theme", next);
  toggle.setAttribute("aria-pressed", String(next === "dark"));
});

const form = document.querySelector("#installer-preview");
const output = document.querySelector("#plan-output code");

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const providers = data.getAll("provider");
  const plan = [
    `target: ${data.get("target")}`,
    `mode: ${data.get("mode")}`,
    `telemetry: ${data.get("telemetry") ? "opt-in" : "disabled"}`,
    `providers: ${providers.length ? providers.join(", ") : "none"}`,
    `skills/mcps: audit -> install -> verify`,
    `procede: ${data.get("procede") ? "enabled" : "disabled"}`,
    "",
    "next: generate AGENTS.md + local install plan",
  ].join("\n");
  output.textContent = plan;
});

const metrics = document.querySelectorAll(".metric-value");
const animateMetric = (node) => {
  const end = Number(node.dataset.value || 0);
  const start = performance.now();
  const duration = 900;
  const frame = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    node.textContent = String(Math.round(end * progress));
    if (progress < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateMetric(entry.target);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.4 },
  );
  metrics.forEach((metric) => observer.observe(metric));
} else {
  metrics.forEach(animateMetric);
}
