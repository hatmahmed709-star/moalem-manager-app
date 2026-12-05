create table if not exists public.moalem_app_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  revision bigint not null default 1 check (revision > 0),
  device_id text,
  payload_sha256 text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.moalem_sync_conflicts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id text,
  base_revision bigint not null default 0,
  server_revision bigint not null,
  local_payload jsonb not null check (jsonb_typeof(local_payload) = 'object'),
  server_payload jsonb,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolution text
);

alter table public.moalem_app_state enable row level security;
alter table public.moalem_sync_conflicts enable row level security;

grant select, insert, update on public.moalem_app_state to authenticated;
grant select, insert on public.moalem_sync_conflicts to authenticated;

drop policy if exists "Users can read own app state" on public.moalem_app_state;
create policy "Users can read own app state"
  on public.moalem_app_state for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own app state" on public.moalem_app_state;
create policy "Users can insert own app state"
  on public.moalem_app_state for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own app state" on public.moalem_app_state;
create policy "Users can update own app state"
  on public.moalem_app_state for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can read own sync conflicts" on public.moalem_sync_conflicts;
create policy "Users can read own sync conflicts"
  on public.moalem_sync_conflicts for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can create own sync conflicts" on public.moalem_sync_conflicts;
create policy "Users can create own sync conflicts"
  on public.moalem_sync_conflicts for insert to authenticated
  with check ((select auth.uid()) = user_id);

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
        (v_user_id, left(p_device_id, 128), p_expected_revision, 0, p_payload, null);
      return jsonb_build_object('status', 'conflict', 'revision', 0, 'server_payload', null);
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
      (v_user_id, left(p_device_id, 128), p_expected_revision, v_revision, p_payload, v_server_payload);
    return jsonb_build_object('status', 'conflict', 'revision', v_revision, 'server_payload', v_server_payload);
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
