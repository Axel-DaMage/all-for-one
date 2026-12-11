// ============================================================================
// all-for-one — install-handoff edge function (Deno / Supabase Edge Functions)
//
// Public install-handoff generator and receiver for the web/CLI installer.
// Accepts ONLY non-sensitive metadata { target, mode, telemetry_opt_in,
// user_agent, locale }, records the install via the service-role-only RPC
// `public.record_install_handoff`, and returns a generic actionable Markdown
// handoff for the receiving agent.
//
// Security:
//   * SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are injected by the Supabase
//     edge runtime — they are read from env here and are NEVER hardcoded or
//     returned to the client.
//   * Gateway JWT verification is disabled for this function
//     ([functions.install-handoff] verify_jwt = false in supabase/config.toml)
//     because installs are anonymous by design; the service role never leaves
//     this handler.
//   * Unknown body fields are stripped; errors return generic codes and the
//     PostgREST detail is only logged server-side.
//   * Generated handoffs must never contain personal paths, operator-specific
//     configuration, project credentials, access tokens, or secrets.
//
// Deploy order: apply the migration FIRST, then deploy the function:
//   supabase db push
//   supabase functions deploy install-handoff --no-verify-jwt
// ============================================================================

const PRODUCT = "all-for-one";
const VERSION = "0.1.0";
const ALLOWED_TARGETS = new Set(["cli", "web", "ai_app", "provider", "gem"]);
const ALLOWED_MODES = new Set(["normal", "turbo", "autonomous"]);

// The payload is non-sensitive and carries no credentials, so a permissive CORS
// policy is acceptable and keeps the web installer frictionless.
const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

function asTrimmedString(value: unknown, maxLen: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : null;
}

function buildInstallHandoff({
  target,
  mode,
  telemetryOptIn,
  locale,
}: {
  target: string;
  mode: string;
  telemetryOptIn: boolean;
  locale: string | null;
}): string {
  const spanish = locale?.toLowerCase().startsWith("es") === true;
  const generatedAt = new Date().toISOString();

  if (spanish) {
    return `# HANDOFF — bootstrap de agente all-for-one

> Generado por ${PRODUCT} v${VERSION} mediante el endpoint install-handoff el ${generatedAt}.
> Target: \`${target}\` · Autonomía: \`${mode}\` · Telemetría: \`${telemetryOptIn ? "opt-in" : "desactivada"}\`

## Misión

Prepara un workspace operable por agentes de IA usando all-for-one. Trabaja local-first, infiere el contexto del proyecto en la máquina donde ejecutas y produce artefactos verificables. Nunca copies configuración específica de otra máquina u operador.

## Límites de privacidad y seguridad

- Nunca imprimas, commitees ni transmitas secretos, tokens, keys, archivos \`.env*\` o contenido de configuraciones MCP locales.
- Nunca expongas \`service_role\` ni secret keys de Supabase en browser, CLI, Markdown o git.
- Audita cada skill o MCP antes de instalarlo. Instala solo cuando el veredicto sea CLEAN.
- Preserva el conocimiento existente del proyecto: fusiona actualizaciones de \`AGENTS.md\` y crea respaldo antes de sobrescribir.
- Acciones administrativas, destructivas, productivas o de infraestructura requieren aprobación explícita del operador.

## Ejecuta en el workspace destino

1. Lee primero las instrucciones existentes: \`AGENTS.md\`, README, triggers/handoffs y reglas específicas del proyecto.
2. Detecta el contexto local real en vez de asumirlo: raíz del workspace, OS, package manager, stack, framework, test runner, git remote, skills instaladas y rutas de configuración MCP.
3. Genera o actualiza un \`AGENTS.md\` específico del proyecto desde ese contexto detectado. Debe describir reglas operativas, comandos de verificación, gates de seguridad y límites de ownership.
4. Busca skills/MCPs relevantes para el stack, audita sus bundles e instrucciones, instala solo candidatos limpios y reporta cada veredicto.
5. Configura providers de IA únicamente mediante variables de entorno o un secret manager local. No hardcodees provider keys.
6. Mantén la telemetría desactivada salvo opt-in explícito. Si existe opt-in, emite solo metadata sanitizada de instalación/eventos: nunca prompts, secretos, datos personales ni rutas locales.
7. Verifica con los checks mínimos significativos del proyecto: syntax/build/typecheck, smoke tests y doctor/diagnóstico cuando estén disponibles.
8. Reporta archivos modificados, comandos ejecutados y resultados, veredictos de skills/MCPs, riesgos restantes y bloqueos.

## Contrato de finalización

La tarea termina solo cuando el workspace destino tiene una spec operativa específica, tooling auditado, cero secretos commiteados y al menos una verificación smoke/build/typecheck exitosa.

Este handoff intencionalmente no contiene rutas personales, vaults del operador, credenciales de proyecto, access tokens ni configuración local de máquina. Detecta esos valores localmente y manténlos fuera de git.
`;
  }

  return `# HANDOFF — all-for-one agent bootstrap

> Generated by ${PRODUCT} v${VERSION} through the install-handoff endpoint at ${generatedAt}.
> Target: \`${target}\` · Autonomy: \`${mode}\` · Telemetry: \`${telemetryOptIn ? "opt-in" : "off"}\`

## Mission

Bootstrap an AI-agent-ready workspace with all-for-one. Work local-first, infer project context on the machine where you run, and produce verifiable artifacts. Never copy machine-specific configuration from another environment or operator.

## Privacy and security boundaries

- Never print, commit, or transmit secrets, tokens, keys, \`.env*\` files, or local MCP configuration contents.
- Never expose Supabase \`service_role\` or secret keys in browser, CLI output, Markdown, or git.
- Audit every skill or MCP before installation. Install only when the verdict is CLEAN.
- Preserve existing project knowledge: merge \`AGENTS.md\` updates and back up before overwriting.
- Administrative, destructive, production, or infrastructure-changing actions require explicit operator approval.

## Execute in the target workspace

1. Read existing instructions first: \`AGENTS.md\`, README files, trigger/handoff files, and project-specific rules.
2. Detect the real local context instead of assuming it: workspace root, OS, package manager, stack, framework, test runner, git remote, installed skills, and MCP configuration paths.
3. Generate or update a project-specific \`AGENTS.md\` from that detected context. It must describe operating rules, verification commands, safety gates, and ownership boundaries.
4. Search for stack-relevant skills/MCPs, audit their bundles and instructions, install only clean candidates, and report every verdict.
5. Configure AI providers through environment variables or a local secret manager only. Do not hardcode provider keys.
6. Keep telemetry off unless explicit opt-in is present. When opted in, emit only sanitized install/event metadata — never prompts, secrets, personal data, or local paths.
7. Verify with the project's smallest meaningful checks: syntax/build/typecheck, smoke tests, and doctor/diagnostics when available.
8. Report files changed, commands run and results, skill/MCP audit verdicts, remaining risks, and blockers.

## Completion contract

The job is complete only when the target workspace has a project-specific operating spec, audited tooling, no committed secrets, and at least one successful smoke/build/typecheck verification.

This handoff intentionally contains no personal paths, operator-specific vaults, project credentials, access tokens, or machine-local configuration. Detect those values locally and keep them out of git.
`;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return json({ ok: false, error: "method_not_allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("install-handoff: missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    return json({ ok: false, error: "server_misconfigured" }, 500);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400);
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return json({ ok: false, error: "invalid_body" }, 400);
  }
  const input = body as Record<string, unknown>;

  // Whitelisted, non-sensitive fields only — every other key is dropped.
  const target = asTrimmedString(input.target, 32);
  const mode = asTrimmedString(input.mode, 32) ?? "normal";
  // Privacy posture: telemetry is opt-in — anything but literal `true` is false.
  const telemetryOptIn = input.telemetry_opt_in === true;
  // Prefer the explicit field; fall back to the request header for CLI clients.
  const userAgent =
    asTrimmedString(input.user_agent, 512) ??
    asTrimmedString(req.headers.get("user-agent"), 512);
  const locale = asTrimmedString(input.locale, 64);

  if (target === null || !ALLOWED_TARGETS.has(target)) {
    return json({ ok: false, error: "invalid_target" }, 400);
  }
  if (!ALLOWED_MODES.has(mode)) {
    return json({ ok: false, error: "invalid_mode" }, 400);
  }

  const handoff = buildInstallHandoff({
    target,
    mode,
    telemetryOptIn,
    locale,
  });

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/record_install_handoff`, {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_target: target,
        p_mode: mode,
        p_telemetry_opt_in: telemetryOptIn,
        p_user_agent: userAgent,
        p_locale: locale,
      }),
    });

    if (!res.ok) {
      // Generic code to the client; details stay in function logs only.
      console.error("install-handoff: rpc failed", res.status, await res.text());
      return json({ ok: false, error: "handoff_failed" }, 502);
    }

    // A scalar-returning RPC responds with the raw JSON value (the uuid).
    const installationId = (await res.json()) as string;
    return json({ ok: true, installation_id: installationId, handoff });
  } catch (err) {
    console.error("install-handoff: unexpected error", err);
    return json({ ok: false, error: "internal_error" }, 500);
  }
});
