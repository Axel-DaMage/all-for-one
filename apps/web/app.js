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

const I18N = {
  es: {
    "meta.description":
      "all-for-one: installer local-first para entornos de agentes IA con Supabase, skills, MCPs y self-healing.",
    "skip.link": "Saltar al contenido",
    "aria.nav": "Principal",
    "aria.brand": "all-for-one inicio",
    "aria.lang": "Cambiar a inglés",
    "aria.theme": "Invertir modo blanco y negro",
    "aria.heroActions": "Acciones principales",
    "aria.terminal": "Ejemplo de terminal instalando all-for-one",
    "aria.metricsGrid": "Métricas del prototipo",
    "aria.chart": "Gráfico minimalista de latencia por modelo",
    "nav.install": "Instalar",
    "nav.agents": "Agentes",
    "nav.metrics": "Métricas",
    "hero.eyebrow": "local-first · supabase · agent infrastructure",
    "hero.copy":
      "Un installer y control plane para dejar cualquier CLI, app de IA, Gem, web o provider custom listo para trabajar con agentes autónomos.",
    "hero.cta": "Instalar",
    "hero.terminal":
      "$ npx all-for-one install\n→ target: auto\n→ mode: turbo\n→ telemetry: opt-in\n→ providers: auto\n✓ skills auditadas\n✓ MCPs configurados\n✓ AGENTS.md generado",
    "install.eyebrow": "instalación estúpidamente simple",
    "install.title": "Cero preguntas. Decisiones autónomas.",
    "install.desc":
      "La web y la terminal no preguntan nada: la IA infiere toda la configuración desde el proyecto.",
    "install.cardTitle": "Installer preview",
    "install.cardCopy":
      "Un solo botón. El agente detecta target, modo, providers y tooling automáticamente.",
    "install.button": "Instalar automáticamente",
    "install.outputTitle": "Plan generado",
    "install.outputHint": "Pulsa el botón para generar el plan local.",
    "agents.eyebrow": "agent operating system",
    "agents.title": "Todo lo invisible, automatizado.",
    "card.specs.title": "Specs primero",
    "card.specs.body":
      "Genera AGENTS.md, tareas atómicas y decisiones trazables antes de escribir código.",
    "card.skills.title": "Skills + MCPs",
    "card.skills.body":
      "Busca, audita e instala tooling relevante sin instalar nada sospechoso.",
    "card.heal.title": "Self-healing",
    "card.heal.body":
      "Diagnostica procesos, puertos, logs, memoria y disco; recupera servicios conservadoramente.",
    "card.rank.title": "Model ranking",
    "card.rank.body":
      "Benchmarks de latencia, costo y éxito para elegir el modelo correcto en modo real.",
    "card.supa.title": "Supabase metrics",
    "card.supa.body":
      "Telemetría opt-in, instalaciones, eventos y métricas agregadas para mejora continua.",
    "card.gpl.title": "GPL-3.0",
    "card.gpl.body":
      "Open source por defecto, pensado para CLIs, apps, webs/Gems y providers personalizados.",
    "metrics.eyebrow": "métricas minimalistas",
    "metrics.title": "Señal sin ruido.",
    "metric.installs": "instalaciones",
    "metric.skills": "skills auditadas",
    "metric.mcps": "MCPs activos",
    "metric.latency": "latencia mediana (ms)",
    "chart.caption": "Model ranking: low → medium → high → max lightning.",
    "footer.copy":
      "GPL-3.0 · construido para agentes, humanos y sistemas que se recuperan solos.",
  },
  en: {
    "meta.description":
      "all-for-one: local-first installer for AI agent environments with Supabase, skills, MCPs and self-healing.",
    "skip.link": "Skip to content",
    "aria.nav": "Main",
    "aria.brand": "all-for-one home",
    "aria.lang": "Switch to Spanish",
    "aria.theme": "Invert black and white mode",
    "aria.heroActions": "Main actions",
    "aria.terminal": "Terminal example installing all-for-one",
    "aria.metricsGrid": "Prototype metrics",
    "aria.chart": "Minimalist chart of latency per model",
    "nav.install": "Install",
    "nav.agents": "Agents",
    "nav.metrics": "Metrics",
    "hero.eyebrow": "local-first · supabase · agent infrastructure",
    "hero.copy":
      "An installer and control plane to get any CLI, AI app, Gem, web or custom provider ready to work with autonomous agents.",
    "hero.cta": "Install",
    "hero.terminal":
      "$ npx all-for-one install\n→ target: auto\n→ mode: turbo\n→ telemetry: opt-in\n→ providers: auto\n✓ skills audited\n✓ MCPs configured\n✓ AGENTS.md generated",
    "install.eyebrow": "stupidly simple install",
    "install.title": "Zero questions. Autonomous decisions.",
    "install.desc":
      "The web and the terminal ask nothing: the AI infers the entire configuration from the project.",
    "install.cardTitle": "Installer preview",
    "install.cardCopy":
      "One button. The agent detects target, mode, providers and tooling automatically.",
    "install.button": "Install automatically",
    "install.outputTitle": "Generated plan",
    "install.outputHint": "Press the button to generate the local plan.",
    "agents.eyebrow": "agent operating system",
    "agents.title": "Everything invisible, automated.",
    "card.specs.title": "Specs first",
    "card.specs.body":
      "Generates AGENTS.md, atomic tasks and traceable decisions before writing code.",
    "card.skills.title": "Skills + MCPs",
    "card.skills.body":
      "Finds, audits and installs relevant tooling without installing anything suspicious.",
    "card.heal.title": "Self-healing",
    "card.heal.body":
      "Diagnoses processes, ports, logs, memory and disk; recovers services conservatively.",
    "card.rank.title": "Model ranking",
    "card.rank.body":
      "Latency, cost and success benchmarks to pick the right model in real mode.",
    "card.supa.title": "Supabase metrics",
    "card.supa.body":
      "Opt-in telemetry, installs, events and aggregated metrics for continuous improvement.",
    "card.gpl.title": "GPL-3.0",
    "card.gpl.body":
      "Open source by default, built for CLIs, apps, webs/Gems and custom providers.",
    "metrics.eyebrow": "minimalist metrics",
    "metrics.title": "Signal without noise.",
    "metric.installs": "installations",
    "metric.skills": "skills audited",
    "metric.mcps": "MCPs active",
    "metric.latency": "ms median latency",
    "chart.caption": "Model ranking: low → medium → high → max lightning.",
    "footer.copy":
      "GPL-3.0 · built for agents, humans and systems that heal themselves.",
  },
};

const savedLang = localStorage.getItem("afo-lang");
let currentLang = I18N[savedLang] ? savedLang : "es";
const langToggle = document.querySelector("#lang-toggle");

const applyLang = (lang) => {
  const dict = I18N[lang] || I18N.es;
  currentLang = I18N[lang] ? lang : "es";
  root.lang = currentLang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const value = dict[el.dataset.i18n];
    if (value != null) el.textContent = value;
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    const value = dict[el.dataset.i18nAria];
    if (value != null) el.setAttribute("aria-label", value);
  });
  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription && dict["meta.description"]) {
    metaDescription.setAttribute("content", dict["meta.description"]);
  }
  localStorage.setItem("afo-lang", currentLang);
};

langToggle?.addEventListener("click", () => {
  applyLang(currentLang === "es" ? "en" : "es");
});

applyLang(currentLang);

const installButton = document.querySelector("#install-auto");
const output = document.querySelector("#plan-output code");

installButton?.addEventListener("click", () => {
  output.textContent = [
    "target: auto",
    "mode: turbo",
    "telemetry: opt-in",
    "providers: auto",
    "skills/mcps: auto-audit",
    "procede: enabled",
  ].join("\n");
  output.removeAttribute("data-i18n");
});

const metrics = document.querySelectorAll(".metric-value");
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
const animateMetric = (node) => {
  const end = Number(node.dataset.value || 0);
  if (reduceMotion) {
    node.textContent = String(end);
    return;
  }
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
