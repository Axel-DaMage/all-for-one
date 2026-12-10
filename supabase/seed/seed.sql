-- ============================================================================
-- all-for-one — seed data. LOCAL / DEV / DEMO ONLY. Never run in production.
--
-- Notes:
--   * All UUIDs are fixed so demo queries and screenshots are deterministic.
--   * Rows are intentionally anonymous (user_id IS NULL): they simulate
--     telemetry written by the backend (service_role). Under RLS, no
--     authenticated user can read them — that is expected and safe.
--   * profiles are NOT seeded: they require real rows in auth.users. In local
--     dev, sign up via Supabase Auth first, then link installations if needed.
--   * Seed runs as the postgres superuser during `supabase db reset`, which
--     bypasses RLS — the inserts below do not weaken any policy.
-- ============================================================================

insert into public.installations (id, user_id, target, mode, telemetry_opt_in, metadata, created_at) values
  ('a11f0001-0000-4000-8000-000000000001', null, 'cli', 'turbo', true,
   '{"os":"linux","arch":"x86_64","cli_version":"0.1.0"}'::jsonb,
   now() - interval '2 days'),
  ('a11f0001-0000-4000-8000-000000000002', null, 'web', 'normal', false,
   '{"source":"landing"}'::jsonb,
   now() - interval '1 day');

insert into public.events (id, installation_id, event_type, payload, created_at) values
  ('e11f0001-0000-4000-8000-000000000001', 'a11f0001-0000-4000-8000-000000000001',
   'install_started', '{}'::jsonb, now() - interval '2 days'),
  ('e11f0001-0000-4000-8000-000000000002', 'a11f0001-0000-4000-8000-000000000001',
   'skill_audit', '{"skill":"supabase","verdict":"clean"}'::jsonb,
   now() - interval '2 days' + interval '30 seconds'),
  ('e11f0001-0000-4000-8000-000000000003', 'a11f0001-0000-4000-8000-000000000001',
   'install_finished', '{"duration_ms":84210}'::jsonb,
   now() - interval '2 days' + interval '90 seconds'),
  ('e11f0001-0000-4000-8000-000000000004', 'a11f0001-0000-4000-8000-000000000002',
   'install_started', '{}'::jsonb, now() - interval '1 day');

insert into public.skill_installs (id, installation_id, skill, verdict, scope, created_at) values
  ('511f0001-0000-4000-8000-000000000001', 'a11f0001-0000-4000-8000-000000000001',
   'supabase', 'clean', 'project', now() - interval '2 days'),
  ('511f0001-0000-4000-8000-000000000002', 'a11f0001-0000-4000-8000-000000000001',
   'skill-installer', 'clean', 'global', now() - interval '2 days');

insert into public.mcp_installs (id, installation_id, server, transport, enabled, created_at) values
  ('9c9f0001-0000-4000-8000-000000000001', 'a11f0001-0000-4000-8000-000000000001',
   'supabase', 'http', true, now() - interval '2 days');

insert into public.model_benchmarks (id, model, provider, latency_ms, success, cost_estimate, score, created_at) values
  ('b33f0001-0000-4000-8000-000000000001', 'swe-2',        'cognition', 1820.40, true,  0.012000, 8.700, now() - interval '1 day'),
  ('b33f0001-0000-4000-8000-000000000002', 'gpt-5.1',      'openai',    1410.10, true,  0.018500, 9.100, now() - interval '1 day'),
  ('b33f0001-0000-4000-8000-000000000003', 'claude-opus-4.5',  'anthropic', 2215.75, true,  0.024000, 9.300, now() - interval '1 day'),
  ('b33f0001-0000-4000-8000-000000000004', 'gemini-3-pro', 'google',    1980.00, false, null,     null,  now() - interval '1 day');
