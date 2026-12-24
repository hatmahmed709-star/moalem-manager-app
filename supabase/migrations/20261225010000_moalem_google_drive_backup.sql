-- Google Drive backup metadata and encrypted OAuth refresh-token storage.
-- OAuth tokens are encrypted by the Edge Function before they reach this table.
-- The application role has no direct access; only trusted service-role code may read/write.

create table if not exists public.moalem_drive_connections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  refresh_token_ciphertext text not null,
  refresh_token_iv text not null,
  token_key_version smallint not null default 1 check (token_key_version > 0),
  granted_scopes text[] not null default '{}'::text[],
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.moalem_drive_backups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  drive_file_id text not null unique,
  file_name text not null,
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  encrypted_sha256 text not null check (encrypted_sha256 ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);

create index if not exists moalem_drive_backups_user_created_idx
  on public.moalem_drive_backups (user_id, created_at desc);

alter table public.moalem_drive_connections enable row level security;
alter table public.moalem_drive_backups enable row level security;

-- No policies are intentionally created for anon/authenticated.
-- Never expose refresh-token ciphertext or Drive file metadata to the browser client.
revoke all on table public.moalem_drive_connections from anon, authenticated;
revoke all on table public.moalem_drive_backups from anon, authenticated;
grant all on table public.moalem_drive_connections to service_role;
grant all on table public.moalem_drive_backups to service_role;
