import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  resolve(process.cwd(), "supabase/migrations/20261220221627_create_campaign_manifests.sql"),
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
