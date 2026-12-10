// ============================================================================
// all-for-one — install-handoff edge function (Deno / Supabase Edge Functions)
//
// Minimal public handoff receiver for the web/CLI installer. Accepts ONLY
// non-sensitive metadata { target, mode, telemetry_opt_in, user_agent, locale }
// and records the install via the service-role-only RPC
// `public.record_install_handoff` (see migration
// 20261210231000_install_handoff_rpc.sql), which writes one `installations`
// row plus one `events` row atomically.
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
//
// Deploy order: apply the migration FIRST, then deploy the function:
//   supabase db push
//   supabase functions deploy install-handoff --no-verify-jwt
// ============================================================================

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
    return json({ ok: true, installation_id: installationId });
  } catch (err) {
    console.error("install-handoff: unexpected error", err);
    return json({ ok: false, error: "internal_error" }, 500);
  }
});
