-- ============================================================================
-- all-for-one — initial schema
-- Hackathon prototype. Security-conscious defaults:
--   * RLS enabled on every exposed table (deny-by-default).
--   * No public (anon) access to any user data.
--   * Authenticated users can only select/insert rows they own.
--   * Telemetry is strictly opt-in; no secrets are ever stored.
-- The backend uses service_role (bypasses RLS) and stays invisible to users.
-- Remote project: all-for-one (ibfdpfvumlhrgbaayjqi, sa-east-1). License GPL-3.0.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- profiles — optional 1:1 mirror of auth.users. Pseudonymized on purpose:
-- only a GitHub username is stored, never emails or secrets.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  github_username text,
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- installations — one row per install run (web or CLI).
-- user_id is nullable: anonymous telemetry may arrive without auth and is
-- written by the backend (service_role). NULL rows are invisible to all
-- authenticated users, which is the intended privacy posture.
-- ---------------------------------------------------------------------------
create table public.installations (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid references public.profiles (id) on delete set null,
  target           text not null check (target in ('cli', 'web', 'ai_app', 'provider', 'gem')),
  mode             text not null default 'normal' check (mode in ('normal', 'turbo', 'autonomous')),
  telemetry_opt_in boolean not null default false,
  metadata         jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now()
);

create index installations_user_id_idx    on public.installations (user_id);
create index installations_created_at_idx on public.installations (created_at desc);

-- ---------------------------------------------------------------------------
-- events — telemetry/audit events belonging to an installation.
-- ---------------------------------------------------------------------------
create table public.events (
  id              uuid primary key default gen_random_uuid(),
  installation_id uuid not null references public.installations (id) on delete cascade,
  event_type      text not null,
  payload         jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now()
);

create index events_installation_id_idx on public.events (installation_id);
create index events_event_type_idx      on public.events (event_type);
create index events_created_at_idx      on public.events (created_at desc);

-- ---------------------------------------------------------------------------
-- model_benchmarks — anonymous global benchmark results (no user data).
-- ---------------------------------------------------------------------------
create table public.model_benchmarks (
  id            uuid primary key default gen_random_uuid(),
  model         text not null,
  provider      text not null,
  latency_ms    numeric(10,2),
  success       boolean not null default true,
  cost_estimate numeric(12,6),
  score         numeric(6,3),
  payload       jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);

create index model_benchmarks_provider_model_idx on public.model_benchmarks (provider, model);
create index model_benchmarks_created_at_idx     on public.model_benchmarks (created_at desc);

-- ---------------------------------------------------------------------------
-- skill_installs — audited skill installs tied to an installation.
-- ---------------------------------------------------------------------------
create table public.skill_installs (
  id              uuid primary key default gen_random_uuid(),
  installation_id uuid not null references public.installations (id) on delete cascade,
  skill           text not null,
  verdict         text not null default 'clean'
                  check (verdict in ('clean', 'suspicious', 'malicious', 'rejected')),
  scope           text not null default 'project' check (scope in ('project', 'global')),
  created_at      timestamptz not null default now()
);

create index skill_installs_installation_id_idx on public.skill_installs (installation_id);
create index skill_installs_skill_idx           on public.skill_installs (skill);

-- ---------------------------------------------------------------------------
-- mcp_installs — MCP servers configured by an installation.
-- ---------------------------------------------------------------------------
create table public.mcp_installs (
  id              uuid primary key default gen_random_uuid(),
  installation_id uuid not null references public.installations (id) on delete cascade,
  server          text not null,
  transport       text not null default 'stdio' check (transport in ('stdio', 'http', 'sse')),
  enabled         boolean not null default true,
  created_at      timestamptz not null default now()
);

create index mcp_installs_installation_id_idx on public.mcp_installs (installation_id);
create index mcp_installs_server_idx          on public.mcp_installs (server);

-- ---------------------------------------------------------------------------
-- Row Level Security — enabled everywhere; deny-by-default for anon and for
-- any authenticated user on rows they do not own.
-- ---------------------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.installations    enable row level security;
alter table public.events           enable row level security;
alter table public.model_benchmarks enable row level security;
alter table public.skill_installs   enable row level security;
alter table public.mcp_installs     enable row level security;

revoke all on public.profiles from anon;
revoke all on public.installations from anon;
revoke all on public.events from anon;
revoke all on public.model_benchmarks from anon;
revoke all on public.skill_installs from anon;
revoke all on public.mcp_installs from anon;

grant select, insert, update on public.profiles to authenticated;
grant select, insert on public.installations to authenticated;
grant select, insert on public.events to authenticated;
grant select, insert on public.model_benchmarks to authenticated;
grant select, insert on public.skill_installs to authenticated;
grant select, insert on public.mcp_installs to authenticated;

-- profiles: owner-only read/insert/update of their own row.
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- installations: owner-only select/insert. No update/delete: append-only audit.
create policy "installations_select_own" on public.installations
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "installations_insert_own" on public.installations
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- events: reachable only through an installation owned by the caller.
create policy "events_select_own" on public.events
  for select to authenticated
  using (exists (
    select 1 from public.installations i
    where i.id = events.installation_id
      and i.user_id = (select auth.uid())
  ));

create policy "events_insert_own" on public.events
  for insert to authenticated
  with check (exists (
    select 1 from public.installations i
    where i.id = events.installation_id
      and i.user_id = (select auth.uid())
  ));

-- model_benchmarks: anonymous product data (no user_id). Readable/writable by
-- authenticated clients only; still denied to anon.
create policy "model_benchmarks_select_auth" on public.model_benchmarks
  for select to authenticated
  using (true);

create policy "model_benchmarks_insert_auth" on public.model_benchmarks
  for insert to authenticated
  with check (true);

-- skill_installs / mcp_installs: owner of the parent installation only.
create policy "skill_installs_select_own" on public.skill_installs
  for select to authenticated
  using (exists (
    select 1 from public.installations i
    where i.id = skill_installs.installation_id
      and i.user_id = (select auth.uid())
  ));

create policy "skill_installs_insert_own" on public.skill_installs
  for insert to authenticated
  with check (exists (
    select 1 from public.installations i
    where i.id = skill_installs.installation_id
      and i.user_id = (select auth.uid())
  ));

create policy "mcp_installs_select_own" on public.mcp_installs
  for select to authenticated
  using (exists (
    select 1 from public.installations i
    where i.id = mcp_installs.installation_id
      and i.user_id = (select auth.uid())
  ));

create policy "mcp_installs_insert_own" on public.mcp_installs
  for insert to authenticated
  with check (exists (
    select 1 from public.installations i
    where i.id = mcp_installs.installation_id
      and i.user_id = (select auth.uid())
  ));

-- ---------------------------------------------------------------------------
-- public_metrics — aggregate-only, anonymous counters. Single-row view.
-- security_invoker=true (Postgres 15+): the view runs with the *caller's*
-- privileges and RLS, so it never widens access to base tables.
--   * service_role / postgres  -> global aggregates (intended backend usage).
--   * authenticated            -> aggregates over only the rows they can see.
--   * anon                     -> intentionally NOT granted.
-- If the public landing later needs anonymous aggregate reads, serve it via
-- the backend/edge function with service_role — do not relax these policies.
-- ---------------------------------------------------------------------------
create view public.public_metrics
with (security_invoker = true) as
select
  (select count(*) from public.profiles)                                   as total_users,
  (select count(*) from public.installations)                              as total_installations,
  (select count(*) from public.installations where telemetry_opt_in)       as telemetry_opt_ins,
  (select count(*) from public.skill_installs)                             as total_skill_installs,
  (select count(*) from public.mcp_installs)                               as total_mcp_installs,
  (select count(*) from public.model_benchmarks)                           as total_benchmarks,
  (select round(avg(latency_ms), 2)
     from public.model_benchmarks where success)                           as avg_latency_ms;

grant select on public.public_metrics to authenticated;
-- Intentionally denied to anon: public access is disabled by default.
-- (Supabase default privileges would otherwise grant SELECT on new public
-- objects to anon; this explicit revoke makes the deny unambiguous.)
revoke select on public.public_metrics from anon;
