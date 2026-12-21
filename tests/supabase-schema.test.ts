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
      expect(handoffMigration).toMatch(new RegExp("alter table public\\\\." + table + " enable row level security", "i"));
      expect(handoffMigration).toMatch(new RegExp("revoke all on table public\\\\." + table + " from public, anon", "i"));
    }
    expect(handoffMigration).toMatch(/auth\\.uid\\(\\)[\\s\\S]*owner_id/i);
    expect(handoffMigration).not.toMatch(/grant[\\s\\S]{0,120}\\bto anon\\b/i);
  });

  it("stores only a one-way invitation token hash and scopes the invite to one owner brief slot", () => {
    expect(handoffMigration).toMatch(/token_hash text not null unique check \\(token_hash ~ '\\^\[a-f0-9\]\{64\}\$'\\)/i);
    expect(handoffMigration).toMatch(/foreign key \\(campaign_manifest_id, owner_id\\)[\\s\\S]*references public\\.campaign_manifests \\(id, owner_id\\)/i);
    expect(handoffMigration).toMatch(/foreign key \\(invite_id, campaign_manifest_id, slot_id, owner_id\\)/i);
  });

  it("prevents clients from changing submission status or inserting approval history directly", () => {
    expect(handoffMigration).toMatch(/grant select on table public\\.creator_submissions to authenticated/i);
    expect(handoffMigration).not.toMatch(/grant update[\\s\\S]{0,80}creator_submissions/i);
    expect(handoffMigration).toMatch(/grant select on table public\\.approval_events to authenticated/i);
    expect(handoffMigration).not.toMatch(/grant select,\\s*insert on table public\\.approval_events/i);
  });

  it("uses an owner-checked atomic RPC with strict search path and legal state transitions", () => {
    expect(handoffMigration).toMatch(/security definer[\\s\\S]*set search_path = ''/i);
    expect(handoffMigration).toMatch(/v_owner_id uuid := auth\\.uid\\(\\)/i);
    expect(handoffMigration).toMatch(/for update/i);
    expect(handoffMigration).toMatch(/insert into public\\.approval_events/i);
    expect(handoffMigration).toMatch(/invalid submission status transition/i);
    expect(handoffMigration).toMatch(/revoke all on function public\\.decide_creator_submission[\\s\\S]*from public, anon/i);
  });

  it("requires scope, territory, date range and an HTTPS evidence reference before a right is marked recorded", () => {
    expect(handoffMigration).toMatch(/rights_grants_recorded_scope_check[\\s\\S]*status <> 'recorded'[\\s\\S]*allowed_platforms[\\s\\S]*territories[\\s\\S]*start_date[\\s\\S]*end_date[\\s\\S]*evidence_url/i);
  });
});
