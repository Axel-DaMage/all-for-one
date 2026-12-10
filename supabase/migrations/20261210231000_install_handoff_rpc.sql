-- ============================================================================
-- all-for-one — install-handoff RPC
-- Backend helper for the `install-handoff` edge function: records one install
-- run (installations row) plus its audit event (events row) atomically.
--
-- Security posture (consistent with 20261210220000_init_all_for_one.sql):
--   * security definer so the backend can write rows for anonymous installs
--     (installations.user_id stays NULL by design).
--   * EXECUTE is granted to service_role ONLY — never anon/authenticated.
--   * Accepts strictly non-sensitive metadata: target, mode, telemetry_opt_in,
--     user_agent, locale. No auth tokens, emails, IPs or secrets are stored.
--   * search_path is pinned to '' and every object is schema-qualified to
--     prevent search-path hijacking on the definer role.
-- Idempotent: create or replace — safe to re-apply.
-- ============================================================================

create or replace function public.record_install_handoff(
  p_target           text,
  p_mode             text    default 'normal',
  p_telemetry_opt_in boolean default false,
  p_user_agent       text    default null,
  p_locale           text    default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_installation_id uuid;
begin
  -- Enum validation mirrors the CHECK constraints on public.installations and
  -- fails fast with a client-error code before touching any table.
  if p_target is null or p_target not in ('cli', 'web', 'ai_app', 'provider', 'gem') then
    raise exception 'invalid target: %', coalesce(p_target, '<null>')
      using errcode = '22023';
  end if;

  p_mode := coalesce(p_mode, 'normal');
  if p_mode not in ('normal', 'turbo', 'autonomous') then
    raise exception 'invalid mode: %', p_mode
      using errcode = '22023';
  end if;

  p_telemetry_opt_in := coalesce(p_telemetry_opt_in, false);

  -- Length caps + empty-string normalization keep the endpoint abuse-resistant
  -- without rejecting legitimate clients.
  p_user_agent := nullif(left(coalesce(p_user_agent, ''), 512), '');
  p_locale     := nullif(left(coalesce(p_locale, ''), 64), '');

  insert into public.installations (target, mode, telemetry_opt_in, metadata)
  values (
    p_target,
    p_mode,
    p_telemetry_opt_in,
    jsonb_build_object(
      'source',     'install-handoff',
      'user_agent', p_user_agent,
      'locale',     p_locale
    )
  )
  returning id into v_installation_id;

  insert into public.events (installation_id, event_type, payload)
  values (
    v_installation_id,
    'install_handoff',
    jsonb_build_object(
      'target',           p_target,
      'mode',             p_mode,
      'telemetry_opt_in', p_telemetry_opt_in
    )
  );

  return v_installation_id;
end;
$$;

-- Lock down EXECUTE: the only legitimate caller is the backend (service_role),
-- reached through the install-handoff edge function. Public/anon/authenticated
-- callers get nothing — anonymous clients never touch this function directly.
revoke all on function public.record_install_handoff(text, text, boolean, text, text) from public;
revoke all on function public.record_install_handoff(text, text, boolean, text, text) from anon;
revoke all on function public.record_install_handoff(text, text, boolean, text, text) from authenticated;
grant execute on function public.record_install_handoff(text, text, boolean, text, text) to service_role;
