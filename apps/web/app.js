const PROJECT_REF = "ibfdpfvumlhrgbaayjqi";
const PROJECT_URL = `https://${PROJECT_REF}.supabase.co`;
const REPO_URL = "https://github.com/Axel-DaMage/all-for-one";
const VAULT_PATH =
  "/home/d4mag3/Documents/notas/ObsidianNotes/Sinc/all-for-one";

const HANDOFF = {
  es: `# HANDOFF — all-for-one · instalación automatizada

> Handoff autocontenido para cualquier agente (Devin, CLI, web). Ejecuta la instalación completa sin preguntas: lee contexto, instala skills/MCPs, genera AGENTS.md, verifica smoke y reporta en Obsidian.

## 0. Sesión
- session_id: <elige-un-id-corto>
- Modo: turbo · local-first · sin PRs durante hackathon
- Commits atómicos locales; acciones administrativas/destructivas requieren la palabra clave \`Procede\`.

## 1. Contexto del repo
- Proyecto: \`all-for-one\` — installer y control plane local-first para entornos de agentes IA.
- Repo remoto: ${REPO_URL}
- Monorepo npm workspaces: \`packages/{core,cli,hermes}\`, \`apps/web\` estático, \`supabase/\` (migrations + seed), \`ops/scripts\`.
- Requisitos: Node.js >= 20, bash, python3 (solo para servir la web). Sin dependencias externas.
- Al entrar: lee \`AGENTS.md\` y \`TRIGGER_ALL_FOR_ONE.md\` en la raíz antes de escribir código.

## 2. Objetivos
1. Dejar el entorno instalado y verificado end-to-end.
2. Instalar/auditar skills y MCPs requeridos (nunca instalar sin auditoría).
3. Generar/verificar \`AGENTS.md\` del proyecto destino.
4. Ejecutar smoke completo y reportar en Obsidian.

## 3. Supabase (sin secretos)
- project_ref: \`${PROJECT_REF}\` · org \`builder-day\` · region \`sa-east-1\`
- URL: ${PROJECT_URL}
- Frontend/CLI usan solo anon key vía env local; \`service_role\` jamás en frontend.
- NUNCA commitear: \`.env*\`, \`.devin/mcp_config.local.json\`, tokens ni keys. Sin credenciales, trabaja con mocks.

## 4. Archivos a crear/verificar
- \`AGENTS.md\`, \`TRIGGER_ALL_FOR_ONE.md\` (raíz)
- \`supabase/migrations/*.sql\`, \`supabase/seed/seed.sql\`, \`supabase/config.toml\`
- \`.devin/skills/supabase/SKILL.md\` (skill ya auditada)
- \`.devin/mcp_config.local.json\` (LOCAL ONLY — fuera de git)
- \`packages/core/index.js\`, \`packages/core/skill-mcp-installer.js\`
- \`packages/cli/bin.js\`, \`packages/hermes/{index.js,auto_benchmark_models.js,curated_models.json}\`
- \`ops/scripts/{smoke.sh,build-web.sh}\`
- \`apps/web/{index.html,styles.css,app.js}\`

## 5. Pasos de instalación
1. Abre el repo y lee \`AGENTS.md\` + \`TRIGGER_ALL_FOR_ONE.md\`.
2. Skills: audita cada skill antes de instalar (inventario de archivos, patrones peligrosos, prompt injection, dominios externos, source_repo). Instala solo si veredicto CLEAN, en \`.devin/skills/\`. La skill \`supabase\` ya está auditada.
3. MCPs: configura \`.devin/mcp_config.local.json\` en scope local con el MCP de Supabase apuntando al project_ref de arriba. No commitear.
4. Ejecuta el installer: \`node packages/cli/bin.js install --yes\` (equivale a \`npm run cli -- install --yes\`). Detecta target, modo, providers y tooling automáticamente.
5. AGENTS.md: el installer usa \`generateAgentsMd\` de \`packages/core\`; verifica que \`AGENTS.md\` exista, describa reglas del proyecto y quede actualizado.
6. Smoke: \`npm run smoke\` y \`node --check apps/web/app.js\`.
7. Web: \`npm run build:web\` → \`npm run web\` → \`curl -sI http://localhost:4173\` debe responder 200.

## 6. Verificación (definition of done)
- [ ] \`npm run smoke\` → \`[smoke] ALL OK\`
- [ ] \`node --check apps/web/app.js\` sin errores
- [ ] \`public/\` generado por \`build:web\`
- [ ] \`AGENTS.md\` presente y coherente con el proyecto
- [ ] Ningún secreto en git (\`.env*\`, \`mcp_config.local.json\` fuera del índice)

## 7. Reporte en Obsidian
- Vault canónico: \`${VAULT_PATH}\` (si no existe en esta máquina, crea la estructura equivalente y repórtalo).
- Crea \`agents/<session_id>.md\` con el resumen de tu sesión.
- Append-only en \`30_FEED.md\` tras cada micro-tarea:

\`\`\`md
## [YYYY-MM-DD HH:mm] sesion=<id> etapa=<n> estado=<done|blocked|progress>
- Hecho:
- Siguiente:
- Bloqueos:
- Archivos tocados:
\`\`\`

- Bloqueo real → márcalo \`BLOQUEANTE\` en \`20_PREGUNTAS.md\` y repórtalo.
`,
  en: `# HANDOFF — all-for-one · automated install

> Self-contained handoff for any agent (Devin, CLI, web). Runs the full install with zero questions: read context, install skills/MCPs, generate AGENTS.md, verify smoke, report in Obsidian.

## 0. Session
- session_id: <pick-a-short-id>
- Mode: turbo · local-first · no PRs during hackathon
- Atomic local commits; administrative/destructive actions require the keyword \`Procede\`.

## 1. Repo context
- Project: \`all-for-one\` — local-first installer and control plane for AI agent environments.
- Remote repo: ${REPO_URL}
- npm workspaces monorepo: \`packages/{core,cli,hermes}\`, static \`apps/web\`, \`supabase/\` (migrations + seed), \`ops/scripts\`.
- Requirements: Node.js >= 20, bash, python3 (only to serve the web). No external dependencies.
- On entry: read \`AGENTS.md\` and \`TRIGGER_ALL_FOR_ONE.md\` at the root before writing code.

## 2. Objectives
1. Leave the environment installed and verified end-to-end.
2. Install/audit required skills and MCPs (never install without audit).
3. Generate/verify the target project's \`AGENTS.md\`.
4. Run the full smoke suite and report in Obsidian.

## 3. Supabase (no secrets)
- project_ref: \`${PROJECT_REF}\` · org \`builder-day\` · region \`sa-east-1\`
- URL: ${PROJECT_URL}
- Frontend/CLI use only the anon key via local env; \`service_role\` never in the frontend.
- NEVER commit: \`.env*\`, \`.devin/mcp_config.local.json\`, tokens or keys. Without credentials, work with mocks.

## 4. Files to create/verify
- \`AGENTS.md\`, \`TRIGGER_ALL_FOR_ONE.md\` (root)
- \`supabase/migrations/*.sql\`, \`supabase/seed/seed.sql\`, \`supabase/config.toml\`
- \`.devin/skills/supabase/SKILL.md\` (already audited skill)
- \`.devin/mcp_config.local.json\` (LOCAL ONLY — keep out of git)
- \`packages/core/index.js\`, \`packages/core/skill-mcp-installer.js\`
- \`packages/cli/bin.js\`, \`packages/hermes/{index.js,auto_benchmark_models.js,curated_models.json}\`
- \`ops/scripts/{smoke.sh,build-web.sh}\`
- \`apps/web/{index.html,styles.css,app.js}\`

## 5. Install steps
1. Open the repo and read \`AGENTS.md\` + \`TRIGGER_ALL_FOR_ONE.md\`.
2. Skills: audit every skill before installing (file inventory, dangerous patterns, prompt injection, external domains, source_repo). Install only on CLEAN verdict, into \`.devin/skills/\`. The \`supabase\` skill is already audited.
3. MCPs: configure \`.devin/mcp_config.local.json\` in local scope with the Supabase MCP pointing at the project_ref above. Do not commit.
4. Run the installer: \`node packages/cli/bin.js install --yes\` (same as \`npm run cli -- install --yes\`). It auto-detects target, mode, providers and tooling.
5. AGENTS.md: the installer uses \`generateAgentsMd\` from \`packages/core\`; verify \`AGENTS.md\` exists, describes project rules and stays current.
6. Smoke: \`npm run smoke\` and \`node --check apps/web/app.js\`.
7. Web: \`npm run build:web\` → \`npm run web\` → \`curl -sI http://localhost:4173\` must return 200.

## 6. Verification (definition of done)
- [ ] \`npm run smoke\` → \`[smoke] ALL OK\`
- [ ] \`node --check apps/web/app.js\` clean
- [ ] \`public/\` generated by \`build:web\`
- [ ] \`AGENTS.md\` present and coherent with the project
- [ ] No secrets in git (\`.env*\`, \`mcp_config.local.json\` out of the index)

## 7. Obsidian report
- Canonical vault: \`${VAULT_PATH}\` (if missing on this machine, create the equivalent structure and report it).
- Create \`agents/<session_id>.md\` with your session summary.
- Append-only entry in \`30_FEED.md\` after each micro-task:

\`\`\`md
## [YYYY-MM-DD HH:mm] sesion=<id> etapa=<n> estado=<done|blocked|progress>
- Hecho:
- Siguiente:
- Bloqueos:
- Archivos tocados:
\`\`\`

- Real blocker → mark it \`BLOQUEANTE\` in \`20_PREGUNTAS.md\` and report it.
`,
};

const root = document.documentElement;
root.classList.add("js");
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
      "all-for-one: instala y configura entornos de agentes IA en minutos, con Supabase, auditoría de skills/MCPs, handoffs accionables y self-healing local-first.",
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
    "nav.global": "Global",
    "hero.title": "Automatiza el futuro",
    "hero.eyebrow": "local-first · supabase · agent infrastructure",
    "hero.copy":
      "Instala y configura cualquier CLI, app de IA, Gem, web o provider custom en minutos: auditoría de skills/MCPs, handoffs accionables, Supabase y self-healing local-first.",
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
    "install.button": "Generar handoff de instalación",
    "install.outputTitle": "Handoff generado",
    "install.outputHint":
      "Pulsa el botón para generar el handoff Markdown. Pégalo a cualquier agente (Devin, CLI, web) para instalar all-for-one.",
    "aria.handoffActions": "Acciones del handoff",
    "handoff.copy": "Copiar Markdown",
    "handoff.download": "Descargar .md",
    "handoff.ready": "Handoff generado. Cópialo o descárgalo.",
    "handoff.copied": "Copiado al portapapeles.",
    "handoff.copyFail":
      "No se pudo copiar automáticamente; selecciona el texto del handoff.",
    "handoff.downloaded": "Descargado all-for-one-handoff.md",
    "demo.eyebrow": "demo visible",
    "demo.title": "Lo que instala, se ve.",
    "demo.desc": "Artefactos reales que el agente genera o actualiza en el repo.",
    "demo.tree.title": "Entorno instalado",
    "demo.tree.body": "Skills, MCPs y memoria operativa quedan listos en carpetas predecibles.",
    "demo.gitignore.title": "Secretos fuera de git",
    "demo.gitignore.body": "Actualiza .gitignore para que tokens y estado local nunca se publiquen.",
    "demo.standard.title": "Estandarización agente",
    "demo.standard.body": "Convierte cualquier repo en un workspace operable por agentes.",
    "demo.healing.title": "Diagnóstico + ranking",
    "demo.healing.body": "Self-healing y selección de modelos con telemetría opt-in.",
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
    "metrics.cta": "Ver métricas globales mock",
    "footer.copy":
      "GPL-3.0 · construido para agentes, humanos y sistemas que se recuperan solos.",
  },
  en: {
    "meta.description":
      "all-for-one: install and configure AI agent environments in minutes with Supabase, audited skills/MCPs, actionable handoffs, and local-first self-healing.",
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
    "nav.global": "Global",
    "hero.title": "Automate the future",
    "hero.eyebrow": "local-first · supabase · agent infrastructure",
    "hero.copy":
      "Install and configure any CLI, AI app, Gem, web or custom provider in minutes: audited skills/MCPs, actionable handoffs, Supabase, and local-first self-healing.",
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
    "install.button": "Generate install handoff",
    "install.outputTitle": "Generated handoff",
    "install.outputHint":
      "Press the button to generate the Markdown handoff. Paste it into any agent (Devin, CLI, web) to install all-for-one.",
    "aria.handoffActions": "Handoff actions",
    "handoff.copy": "Copy Markdown",
    "handoff.download": "Download .md",
    "handoff.ready": "Handoff generated. Copy it or download it.",
    "handoff.copied": "Copied to clipboard.",
    "handoff.copyFail":
      "Could not copy automatically; select the handoff text manually.",
    "handoff.downloaded": "Downloaded all-for-one-handoff.md",
    "demo.eyebrow": "visible demo",
    "demo.title": "What it installs is visible.",
    "demo.desc": "Real artifacts the agent generates or updates in the repo.",
    "demo.tree.title": "Installed environment",
    "demo.tree.body": "Skills, MCPs and operating memory land in predictable folders.",
    "demo.gitignore.title": "Secrets out of git",
    "demo.gitignore.body": "Updates .gitignore so tokens and local state are never published.",
    "demo.standard.title": "Agent standardization",
    "demo.standard.body": "Turns any repo into a workspace operable by agents.",
    "demo.healing.title": "Diagnostics + ranking",
    "demo.healing.body": "Self-healing and model selection with opt-in telemetry.",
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
    "metrics.cta": "View mock global metrics",
    "footer.copy":
      "GPL-3.0 · built for agents, humans and systems that heal themselves.",
  },
};

const savedLang = localStorage.getItem("afo-lang");
let currentLang = I18N[savedLang] ? savedLang : "es";
const langToggle = document.querySelector("#lang-toggle");

const installButton = document.querySelector("#install-auto");
const copyButton = document.querySelector("#copy-handoff");
const downloadButton = document.querySelector("#download-handoff");
const output = document.querySelector("#plan-output code");
const handoffStatus = document.querySelector("#handoff-status");

let currentHandoff = "";
const t = (key) => (I18N[currentLang] || I18N.es)[key] || key;
const setStatus = (key) => {
  if (handoffStatus) handoffStatus.textContent = key ? t(key) : "";
};
const renderHandoff = () => {
  currentHandoff = HANDOFF[currentLang] || HANDOFF.es;
  if (output) {
    output.textContent = currentHandoff;
    output.removeAttribute("data-i18n");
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
  if (currentHandoff) renderHandoff();
  localStorage.setItem("afo-lang", currentLang);
};

langToggle?.addEventListener("click", () => {
  applyLang(currentLang === "es" ? "en" : "es");
  typeTerminal();
});

applyLang(currentLang);

installButton?.addEventListener("click", () => {
  renderHandoff();
  copyButton?.removeAttribute("disabled");
  downloadButton?.removeAttribute("disabled");
  setStatus("handoff.ready");
});

copyButton?.addEventListener("click", async () => {
  if (!currentHandoff) return;
  try {
    await navigator.clipboard.writeText(currentHandoff);
    setStatus("handoff.copied");
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = currentHandoff;
      area.setAttribute("readonly", "");
      area.style.position = "absolute";
      area.style.left = "-9999px";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
      setStatus("handoff.copied");
    } catch {
      setStatus("handoff.copyFail");
    }
  }
});

downloadButton?.addEventListener("click", () => {
  if (!currentHandoff) return;
  const blob = new Blob([currentHandoff], {
    type: "text/markdown;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "all-for-one-handoff.md";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setStatus("handoff.downloaded");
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

/* --- Hero terminal typing effect -------------------------------------
   Uses the rendered i18n text as the single source of truth: applyLang()
   always writes the full string first, then typeTerminal() replays it.
   The .terminal-card wrapper is role="img" with an aria-label, so the
   animated text stays presentational for assistive tech. */
const terminalCode = document.querySelector('[data-i18n="hero.terminal"]');
const terminalPre = terminalCode?.closest("pre");
const terminalCaret = document.createElement("span");
terminalCaret.className = "typing-caret";
terminalCaret.setAttribute("aria-hidden", "true");
terminalCaret.textContent = "▌";

let typingTimer = null;
let caretTimer = null;

const blinkCaret = () => {
  if (reduceMotion || caretTimer) return;
  caretTimer = setInterval(() => {
    terminalCaret.style.visibility =
      terminalCaret.style.visibility === "hidden" ? "visible" : "hidden";
  }, 530);
};

const typeTerminal = () => {
  if (!terminalCode) return;
  if (typingTimer) {
    clearTimeout(typingTimer);
    typingTimer = null;
  }
  if (caretTimer) {
    clearInterval(caretTimer);
    caretTimer = null;
  }
  terminalCaret.style.visibility = "visible";
  terminalCaret.remove();
  const text = terminalCode.textContent;

  if (reduceMotion) {
    terminalCode.textContent = text;
    terminalCode.appendChild(terminalCaret);
    return;
  }

  // Lock the block height so the terminal does not collapse while typing.
  if (terminalPre && !terminalPre.style.minHeight) {
    terminalPre.style.minHeight = `${terminalPre.offsetHeight}px`;
  }

  terminalCode.textContent = "";
  let index = 0;
  const step = () => {
    index += 1;
    terminalCode.textContent = text.slice(0, index);
    terminalCode.appendChild(terminalCaret);
    if (index < text.length) {
      typingTimer = setTimeout(step, text.charAt(index - 1) === "\n" ? 260 : 24);
    } else {
      typingTimer = null;
      blinkCaret();
    }
  };
  typingTimer = setTimeout(step, 300);
};

typeTerminal();

/* --- Reveal on scroll -------------------------------------------------
   Progressive enhancement: elements keep .reveal and get .is-visible when
   they enter the viewport. Works without CSS; a stylesheet can animate the
   transition later. Reduced motion (or no IO support) shows everything. */
const revealTargets = document.querySelectorAll(
  ".section-heading, .card, .metric",
);
revealTargets.forEach((el) => el.classList.add("reveal"));

if ("IntersectionObserver" in window && !reduceMotion) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
  );
  revealTargets.forEach((el) => {
    const siblings = el.parentElement ? el.parentElement.children : [el];
    const index = Math.max(
      Array.prototype.indexOf.call(siblings, el),
      0,
    );
    el.style.transitionDelay = `${index * 60}ms`;
    revealObserver.observe(el);
  });
} else {
  revealTargets.forEach((el) => el.classList.add("is-visible"));
}
