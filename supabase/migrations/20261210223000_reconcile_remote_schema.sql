-- Reconcile the already-created remote prototype schema with the reviewed
-- security-conscious schema. Non-destructive for table data.
-- The dependent metrics view is removed first and recreated at the end.
-- Idempotent: safe to run against a partially or fully reconciled remote.

drop view if exists public.public_metrics;

-- installations.user_id now points at profiles and becomes nullable-by-design.
alter table public.installations
  drop constraint if exists installations_user_id_fkey;
alter table public.installations
  add constraint installations_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete set null;

-- installations.mode carries the reviewed default.
alter table public.installations
  alter column mode set default 'normal';

-- Benchmarks use decimal latency and a generic payload column.
alter table public.model_benchmarks
  alter column latency_ms type numeric(10,2);
alter table public.model_benchmarks
  alter column latency_ms drop not null;
alter table public.model_benchmarks
  alter column success set default true;
alter table public.model_benchmarks
  alter column score type numeric(6,3);

-- metadata -> payload rename, guarded so it is a no-op once applied.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'model_benchmarks'
      and column_name = 'metadata'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'model_benchmarks'
      and column_name = 'payload'
  ) then
    alter table public.model_benchmarks rename column metadata to payload;
  end if;
end $$;

-- Skill audit taxonomy: malicious is a valid audit verdict; global is a valid scope.
alter table public.skill_installs
  drop constraint if exists skill_installs_verdict_check;
alter table public.skill_installs
  add constraint skill_installs_verdict_check
  check (verdict in ('clean', 'suspicious', 'malicious', 'rejected'));

alter table public.skill_installs
  drop constraint if exists skill_installs_scope_check;
alter table public.skill_installs
  add constraint skill_installs_scope_check
  check (scope in ('project', 'global'));

-- Benchmark submissions are authenticated-only and contain no user ownership.
drop policy if exists model_benchmarks_select_authenticated on public.model_benchmarks;
drop policy if exists model_benchmarks_select_auth on public.model_benchmarks;
drop policy if exists model_benchmarks_insert_auth on public.model_benchmarks;

create policy "model_benchmarks_select_auth" on public.model_benchmarks
  for select to authenticated using (true);
create policy "model_benchmarks_insert_auth" on public.model_benchmarks
  for insert to authenticated with check (true);

-- Drift repair: indexes declared by the reviewed schema but missing remotely.
create index if not exists installations_created_at_idx     on public.installations (created_at desc);
create index if not exists events_event_type_idx            on public.events (event_type);
create index if not exists model_benchmarks_created_at_idx  on public.model_benchmarks (created_at desc);
create index if not exists model_benchmarks_provider_model_idx on public.model_benchmarks (provider, model);
create index if not exists skill_installs_skill_idx         on public.skill_installs (skill);
create index if not exists mcp_installs_server_idx          on public.mcp_installs (server);

-- Explicit table privileges: anon denied; authenticated constrained by RLS.
-- The remote prototype kept Supabase's broad default grants (DELETE/TRUNCATE/
-- UPDATE for authenticated, which bypass the reviewed intent and, for TRUNCATE,
-- bypass RLS entirely), so privileges are reset before re-granting the minimum.
revoke all on public.profiles from anon;
revoke all on public.installations from anon;
revoke all on public.events from anon;
revoke all on public.model_benchmarks from anon;
revoke all on public.skill_installs from anon;
revoke all on public.mcp_installs from anon;

revoke all on public.profiles from authenticated;
revoke all on public.installations from authenticated;
revoke all on public.events from authenticated;
revoke all on public.model_benchmarks from authenticated;
revoke all on public.skill_installs from authenticated;
revoke all on public.mcp_installs from authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert on public.installations to authenticated;
grant select, insert on public.events to authenticated;
grant select, insert on public.model_benchmarks to authenticated;
grant select, insert on public.skill_installs to authenticated;
grant select, insert on public.mcp_installs to authenticated;

create view public.public_metrics
with (security_invoker = true) as
select
  (select count(*) from public.profiles) as total_users,
  (select count(*) from public.installations) as total_installations,
  (select count(*) from public.installations where telemetry_opt_in) as telemetry_opt_ins,
  (select count(*) from public.skill_installs) as total_skill_installs,
  (select count(*) from public.mcp_installs) as total_mcp_installs,
  (select count(*) from public.model_benchmarks) as total_benchmarks,
  (select round(avg(latency_ms), 2) from public.model_benchmarks where success) as avg_latency_ms;

-- Reset view privileges to select-for-authenticated only; anon fully denied.
revoke all on public.public_metrics from anon;
revoke all on public.public_metrics from authenticated;
revoke all on public.public_metrics from public;
grant select on public.public_metrics to authenticated;
