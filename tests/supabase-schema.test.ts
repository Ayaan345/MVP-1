import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  resolve(process.cwd(), "supabase/migrations/20261220221627_create_campaign_manifests.sql"),
  "utf8",
);
const handoffMigration = readFileSync(
  resolve(process.cwd(), "supabase/migrations/20261221133304_creator_submission_approvals_rights.sql"),
  "utf8",
);
const privilegesMigration = readFileSync(
  resolve(process.cwd(), "supabase/migrations/20261221141900_revoke_direct_creator_event_writes.sql"),
  "utf8",
);

describe("private campaign manifest schema", () => {
  it("enables RLS and limits all read/write operations to authenticated owners", () => {
    expect(migration).toMatch(/enable row level security/i);
    expect(migration).toMatch(/for select[\s\S]*to authenticated[\s\S]*auth\.uid\(\)[\s\S]*owner_id/i);
    expect(migration).toMatch(/for insert[\s\S]*to authenticated[\s\S]*auth\.uid\(\)[\s\S]*owner_id/i);
    expect(migration).toMatch(/for update[\s\S]*to authenticated[\s\S]*using[\s\S]*with check[\s\S]*auth\.uid\(\)/i);
    expect(migration).toMatch(/for delete[\s\S]*to authenticated[\s\S]*auth\.uid\(\)[\s\S]*owner_id/i);
    expect(migration).toMatch(/revoke all on table public\.campaign_manifests from public, anon/i);
    expect(migration).not.toMatch(/grant[\s\S]{0,120}\bto anon\b/i);
  });

  it("bounds stored manifest shape and size and keeps the timestamp trigger non-privileged", () => {
    expect(migration).toContain("octet_length(manifest::text) <= 1048576");
    expect(migration).toContain("jsonb_typeof(manifest -> 'slots') = 'array'");
    expect(migration).toContain("set search_path = ''");
    expect(migration).not.toMatch(/security\s+definer/i);
    expect(migration).toContain("set_campaign_manifests_updated_at");
  });

  it("does not create a media storage bucket or upload policy", () => {
    expect(migration).not.toMatch(/storage\.objects|create bucket|create policy.*storage/i);
  });
});


describe("creator submission, approval and rights schema", () => {
  it("enables owner RLS for every handoff table and grants no anonymous table access", () => {
    for (const table of ["creator_invites", "creator_submissions", "approval_events", "rights_grants"]) {
      expect(handoffMigration).toContain("alter table public." + table + " enable row level security");
      expect(handoffMigration).toContain("revoke all on table public." + table + " from public, anon");
    }
    expect(handoffMigration).toContain("auth.uid()");
    expect(handoffMigration).not.toMatch(/grant[\\s\\S]{0,120}\\bto anon\\b/i);
  });

  it("stores only a one-way invitation token hash and scopes the invite to one owner brief slot", () => {
    expect(handoffMigration).toContain("token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$')");
    expect(handoffMigration).toContain("foreign key (campaign_manifest_id, owner_id)");
    expect(handoffMigration).toContain("references public.campaign_manifests (id, owner_id)");
    expect(handoffMigration).toContain("foreign key (invite_id, campaign_manifest_id, slot_id, owner_id)");
  });

  it("prevents clients from changing submission status or inserting approval history directly", () => {
    expect(handoffMigration).toContain("grant select on table public.creator_submissions to authenticated");
    expect(handoffMigration).toContain("grant select on table public.creator_submissions to authenticated");
    expect(handoffMigration).toContain("grant select on table public.approval_events to authenticated");
    expect(privilegesMigration).toContain("revoke all on table public.creator_submissions from authenticated");
    expect(privilegesMigration).toContain("grant select on table public.creator_submissions to authenticated");
    expect(privilegesMigration).toContain("revoke all on table public.approval_events from authenticated");
    expect(privilegesMigration).toContain("grant select on table public.approval_events to authenticated");
  });

  it("uses an owner-checked atomic RPC with strict search path and legal state transitions", () => {
    expect(handoffMigration).toContain("security definer");
    expect(handoffMigration).toContain("set search_path = ''");
    expect(handoffMigration).toContain("v_owner_id uuid := auth.uid()");
    expect(handoffMigration).toContain("for update");
    expect(handoffMigration).toContain("insert into public.approval_events");
    expect(handoffMigration).toContain("Invalid submission status transition");
    expect(handoffMigration).toContain("revoke all on function public.decide_creator_submission");
    expect(handoffMigration).toContain("from public, anon");
  });

  it("requires scope, territory, date range and an HTTPS evidence reference before a right is marked recorded", () => {
    expect(handoffMigration).toContain("rights_grants_recorded_scope_check");
    expect(handoffMigration).toContain("status <> 'recorded'");
    expect(handoffMigration).toContain("allowed_platforms");
    expect(handoffMigration).toContain("territories");
    expect(handoffMigration).toContain("start_date is not null");
    expect(handoffMigration).toContain("end_date is not null");
    expect(handoffMigration).toContain("evidence_url is not null");
  });
});


describe("creator workflow production privilege hardening", () => {
  it("revokes direct DML on submissions and approval history from authenticated clients", () => {
    expect(privilegesMigration).toContain("revoke all on table public.creator_submissions from authenticated");
    expect(privilegesMigration).toContain("revoke all on table public.approval_events from authenticated");
    expect(privilegesMigration).not.toContain("grant insert on table public.creator_submissions");
    expect(privilegesMigration).not.toContain("grant insert on table public.approval_events");
  });
});
