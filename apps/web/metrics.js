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

const MOCK = {
  tokens: { consumed: 482_400_000, saved: 1_238_000_000 },
  models: [
    { name: "claude-sonnet-4.5", value: 1840 },
    { name: "gpt-5-codex", value: 1210 },
    { name: "gemini-2.5-pro", value: 940 },
    { name: "llama-4-maverick", value: 610 },
    { name: "deepseek-v3.2", value: 420 },
  ],
  providers: [
    { name: "Anthropic", value: 1900 },
    { name: "OpenAI", value: 1330 },
    { name: "Google", value: 980 },
    { name: "Cognition", value: 540 },
    { name: "custom/self-hosted", value: 260 },
  ],
  countries: [
    { code: "CL", value: 1480 },
    { code: "US", value: 960 },
    { code: "BR", value: 720 },
    { code: "AR", value: 430 },
    { code: "MX", value: 380 },
    { code: "DE", value: 260 },
    { code: "ES", value: 240 },
    { code: "IN", value: 210 },
    { code: "JP", value: 180 },
  ],
};

const I18N = {
  es: {
    "meta.description":
      "all-for-one · métricas globales mock: modelos, proveedores, países y tokens. Datos demo, agregados anonimizados y opt-in.",
    "skip.link": "Saltar al contenido",
    "aria.nav": "Principal",
    "aria.brand": "all-for-one inicio",
    "aria.lang": "Cambiar a inglés",
    "aria.theme": "Invertir modo blanco y negro",
    "aria.kpiGrid": "Indicadores globales",
    "aria.metricsGrid": "Métricas del prototipo",
    "aria.chart": "Gráfico minimalista de latencia por modelo",
    "aria.modelsChart": "Modelos más usados por ejecuciones",
    "aria.providersChart": "Proveedores más usados por ejecuciones",
    "nav.back": "← Volver",
    "head.eyebrow": "métricas globales · supabase",
    badge: "mock · datos demo",
    "metrics.eyebrow": "métricas minimalistas",
    "metrics.title": "Señal sin ruido.",
    "metrics.desc":
      "Indicadores del prototipo y ranking de modelos. Valores de demostración, sin telemetría real todavía.",
    "metric.installs": "instalaciones",
    "metric.skills": "skills auditadas",
    "metric.mcps": "MCPs activos",
    "metric.latency": "latencia mediana (ms)",
    "chart.caption": "Model ranking: low → medium → high → max lightning.",
    "head.copy":
      "Vista agregada del uso de all-for-one: modelos, proveedores, países y tokens. Todos los valores son ficticios mientras el pipeline real de telemetría se conecta a Supabase.",
    "tokens.eyebrow": "tokens",
    "tokens.title": "Consumo y ahorro teórico.",
    "token.consumed": "consumidos",
    "token.saved": "ahorrados (teórico)",
    "tokens.caption":
      "Ahorro teórico: tokens evitados al enrutar cada tarea al modelo más barato que cumple el score mínimo.",
    "kpi.consumed": "tokens consumidos",
    "kpi.saved": "tokens ahorrados (teórico)",
    "kpi.runs": "ejecuciones",
    "kpi.countries": "países",
    "models.eyebrow": "ranking",
    "models.title": "Modelos más usados.",
    "providers.eyebrow": "routing",
    "providers.title": "Proveedores más usados.",
    "countries.eyebrow": "geo",
    "countries.title": "Países.",
    "table.country": "país",
    "table.runs": "ejecuciones",
    "table.share": "share",
    "privacy.title": "Privacidad primero",
    "privacy.copy":
      "Toda la telemetría es opt-in y solo se publican agregados anonimizados: nunca prompts, secretos ni datos personales. Esta página muestra datos de demostración.",
    "footer.copy": "GPL-3.0 · demo data · agregados anonimizados opt-in.",
    "footer.back": "← Volver a all-for-one",
  },
  en: {
    "meta.description":
      "all-for-one · mock global metrics: models, providers, countries and tokens. Demo data, anonymized opt-in aggregates.",
    "skip.link": "Skip to content",
    "aria.nav": "Main",
    "aria.brand": "all-for-one home",
    "aria.lang": "Switch to Spanish",
    "aria.theme": "Invert black and white mode",
    "aria.kpiGrid": "Global indicators",
    "aria.metricsGrid": "Prototype metrics",
    "aria.chart": "Minimalist chart of latency per model",
    "aria.modelsChart": "Most used models by runs",
    "aria.providersChart": "Most used providers by runs",
    "nav.back": "← Back",
    "head.eyebrow": "global metrics · supabase",
    badge: "mock · demo data",
    "metrics.eyebrow": "minimalist metrics",
    "metrics.title": "Signal without noise.",
    "metrics.desc":
      "Prototype indicators and model ranking. Demo values, no real telemetry yet.",
    "metric.installs": "installations",
    "metric.skills": "skills audited",
    "metric.mcps": "MCPs active",
    "metric.latency": "ms median latency",
    "chart.caption": "Model ranking: low → medium → high → max lightning.",
    "head.copy":
      "Aggregated view of all-for-one usage: models, providers, countries and tokens. All values are fictional while the real telemetry pipeline is wired to Supabase.",
    "tokens.eyebrow": "tokens",
    "tokens.title": "Consumption and theoretical savings.",
    "token.consumed": "consumed",
    "token.saved": "saved (theoretical)",
    "tokens.caption":
      "Theoretical savings: tokens avoided by routing each task to the cheapest model that meets the minimum score.",
    "kpi.consumed": "tokens consumed",
    "kpi.saved": "tokens saved (theoretical)",
    "kpi.runs": "runs",
    "kpi.countries": "countries",
    "models.eyebrow": "ranking",
    "models.title": "Most used models.",
    "providers.eyebrow": "routing",
    "providers.title": "Most used providers.",
    "countries.eyebrow": "geo",
    "countries.title": "Countries.",
    "table.country": "country",
    "table.runs": "runs",
    "table.share": "share",
    "privacy.title": "Privacy first",
    "privacy.copy":
      "All telemetry is opt-in and only anonymized aggregates are published: never prompts, secrets or personal data. This page shows demo data.",
    "footer.copy": "GPL-3.0 · demo data · anonymized opt-in aggregates.",
    "footer.back": "← Back to all-for-one",
  },
};

const savedLang = localStorage.getItem("afo-lang");
let currentLang = I18N[savedLang] ? savedLang : "es";
const langToggle = document.querySelector("#lang-toggle");

const numberFmt = () =>
  new Intl.NumberFormat(currentLang, { maximumFractionDigits: 0 });
const compactFmt = () =>
  new Intl.NumberFormat(currentLang, {
    notation: "compact",
    maximumFractionDigits: 1,
  });
const pctFmt = () =>
  new Intl.NumberFormat(currentLang, {
    style: "percent",
    maximumFractionDigits: 1,
  });

const regionNames = () => {
  try {
    return new Intl.DisplayNames([currentLang], { type: "region" });
  } catch {
    return null;
  }
};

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
  renderCountries();
  setTokenNumbers();
  setKpiFinals();
};

langToggle?.addEventListener("click", () => {
  applyLang(currentLang === "es" ? "en" : "es");
});

const toneFor = (i) => (i === 0 ? "red" : i % 2 ? "blue" : "fg");

const renderBars = (listEl, items) => {
  if (!listEl) return;
  const max = Math.max(...items.map((item) => item.value));
  listEl.replaceChildren(
    ...items.map((item, i) => {
      const li = document.createElement("li");
      li.className = "chart-row";
      const name = document.createElement("span");
      name.className = "chart-name";
      name.textContent = item.name;
      const track = document.createElement("span");
      track.className = "chart-track";
      track.setAttribute("aria-hidden", "true");
      const fill = document.createElement("span");
      fill.className = `chart-fill tone-${toneFor(i)}`;
      fill.style.setProperty(
        "--w",
        `${Math.max(4, Math.round((item.value / max) * 100))}%`,
      );
      track.append(fill);
      const num = document.createElement("span");
      num.className = "chart-num";
      num.textContent = numberFmt().format(item.value);
      li.append(name, track, num);
      return li;
    }),
  );
};

const renderCountries = () => {
  const tbody = document.querySelector("#table-countries");
  if (!tbody) return;
  const names = regionNames();
  const total = MOCK.countries.reduce((acc, item) => acc + item.value, 0);
  tbody.replaceChildren(
    ...MOCK.countries.map((item, i) => {
      const tr = document.createElement("tr");
      const country = document.createElement("td");
      country.textContent = `${item.code} · ${names?.of(item.code) ?? item.code}`;
      const runs = document.createElement("td");
      runs.className = "num";
      runs.textContent = numberFmt().format(item.value);
      const share = document.createElement("td");
      const cell = document.createElement("div");
      cell.className = "share-cell";
      const pct = document.createElement("span");
      pct.className = "share-pct";
      pct.textContent = pctFmt().format(item.value / total);
      const track = document.createElement("span");
      track.className = "chart-track";
      track.setAttribute("aria-hidden", "true");
      const fill = document.createElement("span");
      fill.className = `chart-fill tone-${toneFor(i)}`;
      fill.style.setProperty(
        "--w",
        `${Math.max(4, Math.round((item.value / total) * 100))}%`,
      );
      track.append(fill);
      cell.append(pct, track);
      share.append(cell);
      tr.append(country, runs, share);
      return tr;
    }),
  );
};

const setTokenNumbers = () => {
  const fmt = compactFmt();
  const consumed = document.querySelector("#tokens-consumed-num");
  const saved = document.querySelector("#tokens-saved-num");
  if (consumed) consumed.textContent = fmt.format(MOCK.tokens.consumed);
  if (saved) saved.textContent = fmt.format(MOCK.tokens.saved);
};

const kpiNodes = document.querySelectorAll(".metric-value");
const formatKpi = (node, value) =>
  node.dataset.format === "compact"
    ? compactFmt().format(value)
    : numberFmt().format(value);

const setKpiFinals = () => {
  kpiNodes.forEach((node) => {
    if (!node.dataset.done) return;
    node.textContent = formatKpi(node, Number(node.dataset.value || 0));
  });
};

const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
const animateMetric = (node) => {
  const end = Number(node.dataset.value || 0);
  node.dataset.done = "1";
  if (reduceMotion) {
    node.textContent = formatKpi(node, end);
    return;
  }
  const start = performance.now();
  const duration = 900;
  const frame = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    node.textContent = formatKpi(node, Math.round(end * progress));
    if (progress < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};

renderBars(document.querySelector("#chart-models"), MOCK.models);
renderBars(document.querySelector("#chart-providers"), MOCK.providers);
applyLang(currentLang);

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
  kpiNodes.forEach((metric) => observer.observe(metric));
} else {
  kpiNodes.forEach(animateMetric);
}
