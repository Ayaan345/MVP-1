create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.campaign_manifests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  manifest jsonb not null,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint campaign_manifests_name_length
    check (char_length(name) between 1 and 140 and name = btrim(name)),
  constraint campaign_manifests_manifest_shape
    check (
      jsonb_typeof(manifest) = 'object'
      and manifest ->> 'version' = '1'
      and jsonb_typeof(manifest -> 'slots') = 'array'
      and pg_catalog.octet_length(manifest::text) <= 1048576
    )
);

create index campaign_manifests_owner_updated_idx
  on public.campaign_manifests (owner_id, updated_at desc);

alter table public.campaign_manifests enable row level security;

revoke all on table public.campaign_manifests from public, anon;
grant select, insert, update, delete
  on table public.campaign_manifests to authenticated;

create policy campaign_manifests_select_own
  on public.campaign_manifests
  for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy campaign_manifests_insert_own
  on public.campaign_manifests
  for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy campaign_manifests_update_own
  on public.campaign_manifests
  for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy campaign_manifests_delete_own
  on public.campaign_manifests
  for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

create or replace function private.set_campaign_manifests_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create trigger set_campaign_manifests_updated_at
  before update on public.campaign_manifests
  for each row
  execute function private.set_campaign_manifests_updated_at();
