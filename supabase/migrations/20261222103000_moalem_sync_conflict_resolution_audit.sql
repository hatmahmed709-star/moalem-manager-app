-- Keep the conflict payloads immutable while allowing the owning user to
-- close an unresolved conflict with a constrained resolution label.
revoke update on table public.moalem_sync_conflicts from authenticated;
grant update (resolved_at, resolution) on table public.moalem_sync_conflicts to authenticated;

drop policy if exists "Users can resolve own sync conflicts" on public.moalem_sync_conflicts;
create policy "Users can resolve own sync conflicts"
  on public.moalem_sync_conflicts
  for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    and resolved_at is null
  )
  with check (
    (select auth.uid()) = user_id
    and resolved_at is not null
    and resolution in ('local', 'cloud')
  );

create or replace function public.sync_moalem_app_state(
  p_payload jsonb,
  p_expected_revision bigint,
  p_device_id text default null,
  p_payload_sha256 text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_revision bigint;
  v_server_payload jsonb;
  v_conflict_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Payload must be a JSON object' using errcode = '22023';
  end if;
  if p_expected_revision is null or p_expected_revision < 0 then
    raise exception 'Expected revision must be zero or greater' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));

  select revision, payload
    into v_revision, v_server_payload
    from public.moalem_app_state
    where user_id = v_user_id
    for update;

  if not found then
    if p_expected_revision <> 0 then
      insert into public.moalem_sync_conflicts
        (user_id, device_id, base_revision, server_revision, local_payload, server_payload)
      values
        (v_user_id, left(p_device_id, 128), p_expected_revision, 0, p_payload, null)
      returning id into v_conflict_id;
      return jsonb_build_object('status', 'conflict', 'revision', 0, 'server_payload', null, 'conflict_id', v_conflict_id);
    end if;

    insert into public.moalem_app_state
      (user_id, payload, revision, device_id, payload_sha256)
    values
      (v_user_id, p_payload, 1, left(p_device_id, 128), left(p_payload_sha256, 64));

    return jsonb_build_object('status', 'synced', 'revision', 1, 'updated_at', now());
  end if;

  if v_revision <> p_expected_revision then
    insert into public.moalem_sync_conflicts
      (user_id, device_id, base_revision, server_revision, local_payload, server_payload)
    values
      (v_user_id, left(p_device_id, 128), p_expected_revision, v_revision, p_payload, v_server_payload)
    returning id into v_conflict_id;
    return jsonb_build_object('status', 'conflict', 'revision', v_revision, 'server_payload', v_server_payload, 'conflict_id', v_conflict_id);
  end if;

  update public.moalem_app_state
    set payload = p_payload,
        revision = v_revision + 1,
        device_id = left(p_device_id, 128),
        payload_sha256 = left(p_payload_sha256, 64),
        updated_at = now()
    where user_id = v_user_id;

  return jsonb_build_object('status', 'synced', 'revision', v_revision + 1, 'updated_at', now());
end;
$function$;

revoke all on function public.sync_moalem_app_state(jsonb, bigint, text, text) from public, anon;
grant execute on function public.sync_moalem_app_state(jsonb, bigint, text, text) to authenticated;
