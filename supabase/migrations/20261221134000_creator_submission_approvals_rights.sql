do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'campaign_manifests_id_owner_key'
      and conrelid = 'public.campaign_manifests'::pg_catalog.regclass
  ) then
    alter table public.campaign_manifests
      add constraint campaign_manifests_id_owner_key unique (id, owner_id);
  end if;
end
$$;

create table public.creator_invites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  campaign_manifest_id uuid not null,
  slot_id text not null check (char_length(slot_id) between 1 and 128),
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  constraint creator_invites_campaign_owner_fkey
    foreign key (campaign_manifest_id, owner_id)
    references public.campaign_manifests (id, owner_id) on delete cascade,
  constraint creator_invites_expiry_check check (expires_at > created_at),
  constraint creator_invites_id_campaign_slot_owner_key
    unique (id, campaign_manifest_id, slot_id, owner_id)
);

create index creator_invites_owner_created_idx
  on public.creator_invites (owner_id, created_at desc);
create index creator_invites_expiry_idx
  on public.creator_invites (expires_at)
  where revoked_at is null;

alter table public.creator_invites enable row level security;
revoke all on table public.creator_invites from public, anon;
grant select, insert, update, delete on table public.creator_invites to authenticated;

create policy creator_invites_select_own
  on public.creator_invites for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy creator_invites_insert_own
  on public.creator_invites for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy creator_invites_update_own
  on public.creator_invites for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy creator_invites_delete_own
  on public.creator_invites for delete to authenticated
  using ((select auth.uid()) = owner_id);

create table public.creator_submissions (
  id uuid primary key default gen_random_uuid(),
  invite_id uuid not null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  campaign_manifest_id uuid not null,
  slot_id text not null,
  creator_name text not null check (char_length(creator_name) between 1 and 100),
  file_url text not null check (file_url ~ '^https://'),
  source_provider text not null check (source_provider in ('google_drive', 'dropbox', 'frame_io', 'other')),
  notes text not null default '' check (char_length(notes) <= 2000),
  rights_acknowledged boolean not null default false,
  status text not null default 'submitted'
    check (status in ('submitted', 'in_review', 'revision_requested', 'approved', 'rejected')),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint creator_submissions_invite_scope_fkey
    foreign key (invite_id, campaign_manifest_id, slot_id, owner_id)
    references public.creator_invites (id, campaign_manifest_id, slot_id, owner_id)
    on delete cascade,
  constraint creator_submissions_id_owner_key unique (id, owner_id)
);

create index creator_submissions_owner_created_idx
  on public.creator_submissions (owner_id, created_at desc);
create index creator_submissions_invite_created_idx
  on public.creator_submissions (invite_id, created_at desc);

alter table public.creator_submissions enable row level security;
revoke all on table public.creator_submissions from public, anon;
grant select on table public.creator_submissions to authenticated;

create policy creator_submissions_select_own
  on public.creator_submissions for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy creator_submissions_update_own
  on public.creator_submissions for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create table public.approval_events (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  actor_id uuid not null references auth.users (id),
  action text not null
    check (action in ('in_review', 'revision_requested', 'approved', 'rejected')),
  previous_status text not null
    check (previous_status in ('submitted', 'in_review', 'revision_requested', 'approved', 'rejected')),
  new_status text not null
    check (new_status in ('submitted', 'in_review', 'revision_requested', 'approved', 'rejected')),
  comment text not null default '' check (char_length(comment) <= 2000),
  created_at timestamptz not null default pg_catalog.now(),
  constraint approval_events_submission_owner_fkey
    foreign key (submission_id, owner_id)
    references public.creator_submissions (id, owner_id) on delete cascade
);

create index approval_events_submission_created_idx
  on public.approval_events (submission_id, created_at);

alter table public.approval_events enable row level security;
revoke all on table public.approval_events from public, anon;
grant select on table public.approval_events to authenticated;

create policy approval_events_select_own
  on public.approval_events for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy approval_events_insert_own
  on public.approval_events for insert to authenticated
  with check ((select auth.uid()) = owner_id and (select auth.uid()) = actor_id);

create table public.rights_grants (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique,
  owner_id uuid not null references auth.users (id) on delete cascade,
  usage_type text not null default 'pending'
    check (usage_type in ('pending', 'none', 'organic', 'paid', 'both')),
  allowed_platforms text[] not null default '{}'
    check (cardinality(allowed_platforms) <= 30),
  territories text[] not null default '{}'
    check (cardinality(territories) <= 100),
  start_date date,
  end_date date,
  exclusive_use boolean not null default false,
  whitelisting_allowed boolean not null default false,
  evidence_url text check (evidence_url is null or evidence_url ~ '^https://'),
  status text not null default 'pending'
    check (status in ('pending', 'recorded', 'not_granted')),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint rights_grants_submission_owner_fkey
    foreign key (submission_id, owner_id)
    references public.creator_submissions (id, owner_id) on delete cascade,
  constraint rights_grants_date_range_check
    check (start_date is null or end_date is null or end_date >= start_date),
  constraint rights_grants_recorded_scope_check
    check (
      status <> 'recorded'
      or (
        usage_type in ('organic', 'paid', 'both')
        and cardinality(allowed_platforms) > 0
        and cardinality(territories) > 0
        and start_date is not null
        and end_date is not null
        and evidence_url is not null
      )
    )
);

create index rights_grants_owner_status_idx
  on public.rights_grants (owner_id, status, end_date);

alter table public.rights_grants enable row level security;
revoke all on table public.rights_grants from public, anon;
grant select, insert, update, delete on table public.rights_grants to authenticated;

create policy rights_grants_select_own
  on public.rights_grants for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy rights_grants_insert_own
  on public.rights_grants for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy rights_grants_update_own
  on public.rights_grants for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy rights_grants_delete_own
  on public.rights_grants for delete to authenticated
  using ((select auth.uid()) = owner_id);

create or replace function private.set_handoff_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create trigger set_creator_submissions_updated_at
  before update on public.creator_submissions
  for each row execute function private.set_handoff_updated_at();

create trigger set_rights_grants_updated_at
  before update on public.rights_grants
  for each row execute function private.set_handoff_updated_at();

create or replace function public.decide_creator_submission(
  p_submission_id uuid,
  p_new_status text,
  p_comment text default ''
)
returns public.creator_submissions
language plpgsql
security definer
set search_path = ''
as $
declare
  v_owner_id uuid := auth.uid();
  v_previous_status text;
  v_submission public.creator_submissions;
  v_comment text := coalesce(p_comment, '');
begin
  if v_owner_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_new_status not in ('in_review', 'revision_requested', 'approved', 'rejected') then
    raise exception 'Unsupported review decision' using errcode = '22023';
  end if;

  if pg_catalog.char_length(v_comment) > 2000 then
    raise exception 'Review comment is too long' using errcode = '22023';
  end if;

  select status into v_previous_status
  from public.creator_submissions
  where id = p_submission_id and owner_id = v_owner_id
  for update;

  if not found then
    raise exception 'Submission not found' using errcode = 'P0002';
  end if;

  if (v_previous_status in ('approved', 'rejected'))
     or (v_previous_status = 'revision_requested' and p_new_status not in ('in_review', 'rejected'))
     or (v_previous_status = 'in_review' and p_new_status not in ('revision_requested', 'approved', 'rejected'))
     or (v_previous_status = 'submitted' and p_new_status not in ('in_review', 'revision_requested', 'approved', 'rejected')) then
    raise exception 'Invalid submission status transition' using errcode = '22023';
  end if;

  update public.creator_submissions
  set status = p_new_status
  where id = p_submission_id and owner_id = v_owner_id
  returning * into v_submission;

  insert into public.approval_events (
    submission_id, owner_id, actor_id, action, previous_status, new_status, comment
  ) values (
    p_submission_id, v_owner_id, v_owner_id, p_new_status, v_previous_status, p_new_status, v_comment
  );

  return v_submission;
end;
$$;

revoke all on function public.decide_creator_submission(uuid, text, text) from public, anon;
grant execute on function public.decide_creator_submission(uuid, text, text) to authenticated;
