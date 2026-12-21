import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ALLOWED_ORIGINS = new Set([
  "https://mvp-1-ashen-seven.vercel.app",
  "http://localhost:5173",
]);

interface InviteRow {
  readonly id: string;
  readonly owner_id: string;
  readonly campaign_manifest_id: string;
  readonly slot_id: string;
  readonly expires_at: string;
  readonly revoked_at: string | null;
  readonly last_used_at: string | null;
  readonly campaign_manifests: {
    readonly name: string;
    readonly manifest: { readonly slots?: readonly Record<string, unknown>[] };
  } | null;
}

interface SubmissionInput {
  readonly action: "preview" | "submit";
  readonly token: string;
  readonly creatorName?: string;
  readonly fileUrl?: string;
  readonly sourceProvider?: "google_drive" | "dropbox" | "frame_io" | "other";
  readonly notes?: string;
  readonly rightsAcknowledged?: boolean;
}

function response(
  status: number,
  body: Record<string, unknown>,
  origin: string | null,
): Response {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, max-age=0",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type");
    headers.set("Access-Control-Max-Age", "600");
  }
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
}

function isValidToken(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    throw new Error("The creator submission service is not configured.");
  }
  const headers = new Headers(init.headers);
  headers.set("apikey", SERVICE_ROLE_KEY);
  headers.set("Authorization", "Bearer " + SERVICE_ROLE_KEY);
  headers.set("Accept", "application/json");
  return await fetch(SUPABASE_URL + "/rest/v1/" + path, { ...init, headers });
}

async function readInvite(token: string): Promise<InviteRow | null> {
  const tokenHash = await sha256(token);
  const query = "creator_invites?token_hash=eq." + tokenHash +
    "&select=id,owner_id,campaign_manifest_id,slot_id,expires_at,revoked_at,last_used_at,campaign_manifests(name,manifest)";
  const result = await adminFetch(query, { method: "GET" });
  if (!result.ok) throw new Error("The invitation could not be checked.");
  const rows = await result.json() as InviteRow[];
  const invite = rows[0] ?? null;
  if (!invite || invite.revoked_at || Date.parse(invite.expires_at) <= Date.now()) return null;
  if (!invite.campaign_manifests) return null;
  return invite;
}

function inviteSlot(invite: InviteRow): Record<string, unknown> | null {
  const slots = invite.campaign_manifests?.manifest?.slots;
  if (!Array.isArray(slots)) return null;
  return slots.find((slot) => slot.id === invite.slot_id) ?? null;
}

function safeExternalUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || !url.hostname.includes(".")) return null;
    const hostname = url.hostname.toLowerCase();
    if (
      hostname === "localhost" || hostname.endsWith(".localhost") ||
      hostname === "127.0.0.1" || hostname === "0.0.0.0" ||
      hostname.startsWith("10.") || hostname.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
    ) return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function submit(invite: InviteRow, body: SubmissionInput, origin: string | null): Promise<Response> {
  const creatorName = typeof body.creatorName === "string" ? body.creatorName.trim() : "";
  const notes = typeof body.notes === "string" ? body.notes.trim() : "";
  const provider = body.sourceProvider;
  const fileUrl = safeExternalUrl(body.fileUrl);

  if (!creatorName || creatorName.length > 100) {
    return response(400, { error: "Enter a creator name between 1 and 100 characters." }, origin);
  }
  if (!fileUrl) return response(400, { error: "Enter a valid HTTPS media link." }, origin);
  if (!["google_drive", "dropbox", "frame_io", "other"].includes(provider ?? "")) {
    return response(400, { error: "Choose a supported file provider." }, origin);
  }
  if (notes.length > 2000) return response(400, { error: "Notes must be 2,000 characters or fewer." }, origin);
  if (body.rightsAcknowledged !== true) {
    return response(400, { error: "Confirm that you have authority to submit this asset and its usage information." }, origin);
  }

  const existingResponse = await adminFetch(
    "creator_submissions?invite_id=eq." + invite.id + "&select=id,status&order=created_at.desc&limit=1",
    { method: "GET" },
  );
  if (!existingResponse.ok) throw new Error("Existing submissions could not be checked.");
  const existing = await existingResponse.json() as Array<{ id: string; status: string }>;
  if (existing[0] && existing[0].status !== "revision_requested") {
    return response(409, { error: "A submission already exists for this invitation. Wait for the reviewer's revision request before replacing it." }, origin);
  }

  const now = new Date();
  const cooldown = new Date(now.getTime() - 30_000).toISOString();
  const throttlePath = "creator_invites?id=eq." + invite.id +
    "&revoked_at=is.null&expires_at=gt." + encodeURIComponent(now.toISOString()) +
    "&or=(last_used_at.is.null,last_used_at.lt." + encodeURIComponent(cooldown) + ")";
  const throttleResponse = await adminFetch(throttlePath, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", "Prefer": "return=representation" },
    body: JSON.stringify({ last_used_at: now.toISOString() }),
  });
  if (!throttleResponse.ok) throw new Error("The invitation could not be updated.");
  const throttleRows = await throttleResponse.json() as Array<{ id: string }>;
  if (throttleRows.length === 0) {
    return response(429, { error: "Please wait before submitting again." }, origin);
  }

  const submissionResponse = await adminFetch("creator_submissions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Prefer": "return=representation" },
    body: JSON.stringify([{
      invite_id: invite.id,
      owner_id: invite.owner_id,
      campaign_manifest_id: invite.campaign_manifest_id,
      slot_id: invite.slot_id,
      creator_name: creatorName,
      file_url: fileUrl,
      source_provider: provider,
      notes,
      rights_acknowledged: true,
      status: "submitted",
    }]),
  });
  if (!submissionResponse.ok) {
    return response(400, { error: "The submission could not be recorded. Check the link and try again." }, origin);
  }
  const rows = await submissionResponse.json() as Array<{ id: string; status: string }>;
  const submission = rows[0];
  if (!submission) throw new Error("The submission service did not return its receipt.");

  const grantResponse = await adminFetch("rights_grants", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Prefer": "return=minimal" },
    body: JSON.stringify([{
      submission_id: submission.id,
      owner_id: invite.owner_id,
      usage_type: "pending",
      allowed_platforms: [],
      territories: [],
      status: "pending",
    }]),
  });
  if (!grantResponse.ok) {
    // The submission is already saved; do not pretend it was rolled back.
    return response(201, {
      submissionId: submission.id,
      status: submission.status,
      rightsRecord: "pending-setup",
      message: "Submission received. The rights record needs owner follow-up.",
    }, origin);
  }

  return response(201, {
    submissionId: submission.id,
    status: submission.status,
    rightsRecord: "pending",
    message: "Submission received. The campaign owner will review it.",
  }, origin);
}

Deno.serve(async (request: Request): Promise<Response> => {
  const origin = request.headers.get("Origin");
  if (request.method === "OPTIONS") return response(204, {}, origin);
  if (request.method !== "POST") return response(405, { error: "Use POST for creator portal requests." }, origin);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return response(403, { error: "This origin is not allowed." }, null);
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return response(415, { error: "Send a JSON request." }, origin);
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 16_384) {
    return response(413, { error: "Request is too large." }, origin);
  }

  try {
    const reader = request.body?.getReader();
    if (!reader) return response(400, { error: "Request body is required." }, origin);
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      totalBytes += part.value.byteLength;
      if (totalBytes > 16_384) {
        await reader.cancel();
        return response(413, { error: "Request is too large." }, origin);
      }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const body = JSON.parse(new TextDecoder().decode(bytes)) as SubmissionInput;
    if (!body || !isValidToken(body.token) || !["preview", "submit"].includes(body.action)) {
      return response(400, { error: "The invitation or request is invalid." }, origin);
    }

    const invite = await readInvite(body.token);
    if (!invite) return response(404, { error: "This invitation is invalid, expired or revoked." }, origin);
    const slot = inviteSlot(invite);
    if (!slot) return response(404, { error: "The requested deliverable is no longer available." }, origin);

    if (body.action === "preview") {
      return response(200, {
        campaignName: invite.campaign_manifests?.name ?? "Campaign",
        slot: {
          name: typeof slot.name === "string" ? slot.name : "Deliverable",
          kind: typeof slot.kind === "string" ? slot.kind : "media",
          requiredCount: typeof slot.requiredCount === "number" ? slot.requiredCount : 1,
          aspectRatio: typeof slot.aspectRatio === "string" ? slot.aspectRatio : null,
          minWidth: typeof slot.minWidth === "number" ? slot.minWidth : null,
          minHeight: typeof slot.minHeight === "number" ? slot.minHeight : null,
          minDurationSeconds: typeof slot.minDurationSeconds === "number" ? slot.minDurationSeconds : null,
          maxDurationSeconds: typeof slot.maxDurationSeconds === "number" ? slot.maxDurationSeconds : null,
          targetIntegratedLufs: typeof slot.targetIntegratedLufs === "number" ? slot.targetIntegratedLufs : null,
          maxSamplePeakDbfs: typeof slot.maxSamplePeakDbfs === "number" ? slot.maxSamplePeakDbfs : null,
        },
      }, origin);
    }

    return await submit(invite, body, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The creator portal request failed.";
    return response(500, { error: message }, origin);
  }
});
