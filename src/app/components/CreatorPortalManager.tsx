import { useCallback, useEffect, useMemo, useState } from "react";
import type { CampaignManifest } from "../../domain/types";
import { supabase } from "../../infrastructure/supabase/client";
import type { Database } from "../../infrastructure/supabase/database.types";

type InviteRow = Database["public"]["Tables"]["creator_invites"]["Row"];
type SubmissionRow = Database["public"]["Tables"]["creator_submissions"]["Row"];
type ReviewAction = "in_review" | "revision_requested" | "approved" | "rejected";
type RightsRow = Database["public"]["Tables"]["rights_grants"]["Row"];
type ApprovalEvent = Database["public"]["Tables"]["approval_events"]["Row"];

interface CreatorPortalManagerProps {
  readonly manifest: CampaignManifest;
  readonly userId: string;
  readonly campaignId: string | null;
  readonly ensureCampaignSaved: () => Promise<string | null>;
}

function toHex(value: Uint8Array): string {
  return Array.from(value, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function createInviteToken(): Promise<{ raw: string; hash: string }> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const raw = toHex(bytes);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  return { raw, hash: toHex(new Uint8Array(digest)) };
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "date unavailable" : date.toLocaleString();
}

function isExpired(invite: InviteRow): boolean {
  return invite.revoked_at !== null || Date.parse(invite.expires_at) <= Date.now();
}

function statusLabel(status: SubmissionRow["status"]): string {
  return {
    submitted: "Submitted",
    in_review: "In review",
    revision_requested: "Revision requested",
    approved: "Approved",
    rejected: "Rejected",
  }[status];
}

function RightsEditor(props: {
  readonly userId: string;
  readonly submission: SubmissionRow;
  readonly initial: RightsRow | undefined;
  readonly onSaved: () => void;
}) {
  const [usageType, setUsageType] = useState<RightsRow["usage_type"]>(props.initial?.usage_type ?? "pending");
  const [platforms, setPlatforms] = useState((props.initial?.allowed_platforms ?? []).join(", "));
  const [territories, setTerritories] = useState((props.initial?.territories ?? []).join(", "));
  const [startDate, setStartDate] = useState(props.initial?.start_date ?? "");
  const [endDate, setEndDate] = useState(props.initial?.end_date ?? "");
  const [evidenceUrl, setEvidenceUrl] = useState(props.initial?.evidence_url ?? "");
  const [exclusive, setExclusive] = useState(props.initial?.exclusive_use ?? false);
  const [whitelisting, setWhitelisting] = useState(props.initial?.whitelisting_allowed ?? false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setUsageType(props.initial?.usage_type ?? "pending");
    setPlatforms((props.initial?.allowed_platforms ?? []).join(", "));
    setTerritories((props.initial?.territories ?? []).join(", "));
    setStartDate(props.initial?.start_date ?? "");
    setEndDate(props.initial?.end_date ?? "");
    setEvidenceUrl(props.initial?.evidence_url ?? "");
    setExclusive(props.initial?.exclusive_use ?? false);
    setWhitelisting(props.initial?.whitelisting_allowed ?? false);
  }, [props.initial]);

  const save = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const allowedPlatforms = usageType === "none"
        ? []
        : platforms.split(",").map((value) => value.trim()).filter(Boolean).slice(0, 30);
      const allowedTerritories = usageType === "none"
        ? []
        : territories.split(",").map((value) => value.trim()).filter(Boolean).slice(0, 100);
      let validEvidence: string | null = evidenceUrl.trim() || null;
      if (validEvidence) {
        const parsed = new URL(validEvidence);
        if (parsed.protocol !== "https:") throw new Error("Evidence link must use HTTPS.");
      }
      const validScope = usageType !== "pending" && usageType !== "none" &&
        allowedPlatforms.length > 0 && allowedTerritories.length > 0 &&
        Boolean(startDate) && Boolean(endDate) && Boolean(validEvidence);
      const status: RightsRow["status"] = usageType === "none"
        ? "not_granted"
        : validScope ? "recorded" : "pending";

      const { error: saveError } = await supabase
        .from("rights_grants")
        .upsert({
          submission_id: props.submission.id,
          owner_id: props.userId,
          usage_type: usageType,
          allowed_platforms: allowedPlatforms,
          territories: allowedTerritories,
          start_date: usageType === "none" ? null : startDate || null,
          end_date: usageType === "none" ? null : endDate || null,
          exclusive_use: usageType === "none" ? false : exclusive,
          whitelisting_allowed: usageType === "none" ? false : whitelisting,
          evidence_url: usageType === "none" ? null : validEvidence,
          status,
        }, { onConflict: "submission_id" });
      if (saveError) throw saveError;
      setMessage(status === "recorded"
        ? "Rights scope recorded. This is a record, not legal clearance."
        : status === "not_granted"
          ? "No usage grant recorded."
          : "Rights remain pending; required scope/evidence is incomplete.");
      props.onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Rights details could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="rights-editor">
      <summary>
        Rights record · <strong>{props.initial?.status === "recorded" && props.initial.end_date && props.initial.end_date < new Date().toISOString().slice(0, 10)
          ? "Expired"
          : props.initial?.status === "recorded" ? "Scope recorded" : props.initial?.status === "not_granted" ? "Not granted" : "Pending"}</strong>
      </summary>
      <div className="rights-editor-fields">
        <label className="portal-field">
          <span>Permitted usage</span>
          <select value={usageType} onChange={(event) => setUsageType(event.currentTarget.value as RightsRow["usage_type"])}>
            <option value="pending">Pending confirmation</option>
            <option value="none">No usage grant</option>
            <option value="organic">Organic only</option>
            <option value="paid">Paid media only</option>
            <option value="both">Organic + paid</option>
          </select>
        </label>
        {usageType !== "none" && (
          <>
            <label className="portal-field">
              <span>Platforms (comma-separated)</span>
              <input value={platforms} onChange={(event) => setPlatforms(event.currentTarget.value)} placeholder="Instagram, TikTok, YouTube" />
            </label>
            <label className="portal-field">
              <span>Territories (comma-separated)</span>
              <input value={territories} onChange={(event) => setTerritories(event.currentTarget.value)} placeholder="Worldwide, United States" />
            </label>
            <label className="portal-field">
              <span>Usage starts</span>
              <input type="date" value={startDate} onChange={(event) => setStartDate(event.currentTarget.value)} />
            </label>
            <label className="portal-field">
              <span>Usage ends</span>
              <input type="date" value={endDate} min={startDate || undefined} onChange={(event) => setEndDate(event.currentTarget.value)} />
            </label>
            <label className="portal-field portal-field-wide">
              <span>Evidence / signed grant reference (HTTPS)</span>
              <input type="url" value={evidenceUrl} onChange={(event) => setEvidenceUrl(event.currentTarget.value)} placeholder="https://…" />
            </label>
            <label className="portal-checkbox">
              <input type="checkbox" checked={exclusive} onChange={(event) => setExclusive(event.currentTarget.checked)} />
              <span>Exclusive usage grant</span>
            </label>
            <label className="portal-checkbox">
              <input type="checkbox" checked={whitelisting} onChange={(event) => setWhitelisting(event.currentTarget.checked)} />
              <span>Paid whitelisting / handle authorization included</span>
            </label>
          </>
        )}
        <p className="portal-muted portal-field-wide">A recorded entry reflects the scope and evidence supplied by the owner. ReelManifest does not inspect contracts or provide legal clearance.</p>
        <div className="portal-actions portal-field-wide">
          <button className="button button-subtle" type="button" disabled={busy} onClick={() => void save()}>
            {busy ? "Saving…" : "Save rights record"}
          </button>
          {message && <span className="portal-feedback" role="status">{message}</span>}
          {error && <span className="portal-error" role="alert">{error}</span>}
        </div>
      </div>
    </details>
  );
}

export function CreatorPortalManager(props: CreatorPortalManagerProps) {
  const [campaignIdOverride, setCampaignIdOverride] = useState<string | null>(null);
  const campaignId = props.campaignId ?? campaignIdOverride;

  useEffect(() => {
    // A selected/new brief must not inherit the previous brief's portal records.
    setCampaignIdOverride(props.campaignId);
  }, [props.campaignId, props.manifest.id]);
  const [invites, setInvites] = useState<readonly InviteRow[]>([]);
  const [submissions, setSubmissions] = useState<readonly SubmissionRow[]>([]);
  const [events, setEvents] = useState<readonly ApprovalEvent[]>([]);
  const [rights, setRights] = useState<readonly RightsRow[]>([]);
  const [slotId, setSlotId] = useState(props.manifest.slots[0]?.id ?? "");
  const [expiryDays, setExpiryDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [newInviteLink, setNewInviteLink] = useState<string | null>(null);

  const slotsById = useMemo(
    () => new Map(props.manifest.slots.map((slot) => [slot.id, slot])),
    [props.manifest.slots],
  );

  useEffect(() => {
    if (props.manifest.slots.length === 0) {
      setSlotId("");
      return;
    }
    if (!props.manifest.slots.some((slot) => slot.id === slotId)) {
      setSlotId(props.manifest.slots[0]?.id ?? "");
    }
  }, [props.manifest.slots, slotId]);

  const refresh = useCallback(async (): Promise<void> => {
    if (!campaignId) {
      setInvites([]);
      setSubmissions([]);
      setEvents([]);
      setRights([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [inviteResult, submissionResult] = await Promise.all([
        supabase.from("creator_invites")
          .select("id,owner_id,campaign_manifest_id,slot_id,token_hash,expires_at,revoked_at,last_used_at,created_at")
          .eq("campaign_manifest_id", campaignId)
          .order("created_at", { ascending: false })
          .limit(50),
        supabase.from("creator_submissions")
          .select("id,invite_id,owner_id,campaign_manifest_id,slot_id,creator_name,file_url,source_provider,notes,rights_acknowledged,status,created_at,updated_at")
          .eq("campaign_manifest_id", campaignId)
          .order("created_at", { ascending: false })
          .limit(100),
      ]);
      if (inviteResult.error) throw inviteResult.error;
      if (submissionResult.error) throw submissionResult.error;
      setInvites(inviteResult.data ?? []);
      setSubmissions(submissionResult.data ?? []);

      const ids = (submissionResult.data ?? []).map((submission) => submission.id);
      if (ids.length === 0) {
        setEvents([]);
        setRights([]);
      } else {
        const [eventResult, rightsResult] = await Promise.all([
          supabase.from("approval_events")
            .select("id,submission_id,owner_id,actor_id,action,previous_status,new_status,comment,created_at")
            .in("submission_id", ids)
            .order("created_at", { ascending: false })
            .limit(500),
          supabase.from("rights_grants")
            .select("id,submission_id,owner_id,usage_type,allowed_platforms,territories,start_date,end_date,exclusive_use,whitelisting_allowed,evidence_url,status,created_at,updated_at")
            .in("submission_id", ids),
        ]);
        if (eventResult.error) throw eventResult.error;
        if (rightsResult.error) throw rightsResult.error;
        setEvents(eventResult.data ?? []);
        setRights(rightsResult.data ?? []);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Creator handoff records could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [campaignId]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function createInvite(): Promise<void> {
    if (busy || props.manifest.slots.length === 0) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    setNewInviteLink(null);
    try {
      let savedId = campaignId;
      if (!savedId) savedId = await props.ensureCampaignSaved();
      else {
        const saved = await props.ensureCampaignSaved();
        if (!saved) throw new Error("Save the current brief before creating an invite.");
        savedId = saved;
      }
      if (!savedId) throw new Error("Save the current brief before creating an invite.");
      setCampaignIdOverride(savedId);

      const { raw, hash } = await createInviteToken();
      const expiry = new Date(Date.now() + expiryDays * 86_400_000).toISOString();
      const { error: insertError } = await supabase.from("creator_invites").insert({
        owner_id: props.userId,
        campaign_manifest_id: savedId,
        slot_id: slotId,
        token_hash: hash,
        expires_at: expiry,
      });
      if (insertError) throw insertError;

      const url = new URL("/creator.html", window.location.origin);
      url.hash = raw;
      setNewInviteLink(url.toString());
      setNotice("Invite created. Copy the link now; its raw token is not stored and cannot be recovered later.");
      await refresh();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Creator invite could not be created.");
    } finally {
      setBusy(false);
    }
  }

  async function revokeInvite(inviteId: string): Promise<void> {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { error: revokeError } = await supabase.from("creator_invites")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", inviteId)
        .is("revoked_at", null);
      if (revokeError) throw revokeError;
      setNotice("Invite revoked.");
      await refresh();
    } catch (revokeError) {
      setError(revokeError instanceof Error ? revokeError.message : "Invite could not be revoked.");
    } finally {
      setBusy(false);
    }
  }

  async function decide(submissionId: string, action: ReviewAction, comment: string): Promise<void> {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { error: decisionError } = await supabase.rpc("decide_creator_submission", {
        p_submission_id: submissionId,
        p_new_status: action,
        p_comment: comment.slice(0, 2000),
      });
      if (decisionError) throw decisionError;
      setNotice("Review decision recorded in the approval history.");
      await refresh();
    } catch (decisionError) {
      setError(decisionError instanceof Error ? decisionError.message : "Review decision could not be recorded.");
    } finally {
      setBusy(false);
    }
  }

  async function copyInvite(): Promise<void> {
    if (!newInviteLink) return;
    try {
      await navigator.clipboard.writeText(newInviteLink);
      setNotice("Creator invite link copied.");
    } catch {
      setError("The link could not be copied automatically. Select and copy the link field.");
    }
  }

  return (
    <section className="creator-portal-manager" aria-labelledby="creator-portal-title">
      <div className="creator-portal-heading">
        <div>
          <span className="section-index">06 / SUBMISSIONS, APPROVALS & RIGHTS</span>
          <h3 id="creator-portal-title">Creator handoff desk</h3>
          <p>Invite creators to one brief slot, review their submission, and keep usage scope attached to the exact deliverable.</p>
        </div>
        <span className="portal-status">OWNER CONTROLLED</span>
      </div>

      <div className="portal-create-invite">
        <label className="portal-field">
          <span>Deliverable slot</span>
          <select value={slotId} onChange={(event) => setSlotId(event.currentTarget.value)} disabled={props.manifest.slots.length === 0}>
            {props.manifest.slots.map((slot) => <option key={slot.id} value={slot.id}>{slot.name}</option>)}
          </select>
        </label>
        <label className="portal-field">
          <span>Invite expires in</span>
          <select value={expiryDays} onChange={(event) => setExpiryDays(Number(event.currentTarget.value))}>
            <option value={1}>1 day</option>
            <option value={7}>7 days</option>
            <option value={14}>14 days</option>
            <option value={30}>30 days</option>
          </select>
        </label>
        <button className="button button-accent" type="button" disabled={busy || props.manifest.slots.length === 0} onClick={() => void createInvite()}>
          {busy ? "Working…" : campaignId ? "Create creator invite" : "Save brief + create invite"}
        </button>
      </div>

      {!campaignId && <p className="portal-muted">Invites require a cloud-saved brief. Creating the first invite saves the current brief to your private vault.</p>}
      {newInviteLink && (
        <div className="portal-new-link">
          <label className="portal-field">
            <span>New creator link · copy it now</span>
            <input readOnly value={newInviteLink} onFocus={(event) => event.currentTarget.select()} />
          </label>
          <button className="button button-subtle" type="button" onClick={() => void copyInvite()}>Copy link</button>
        </div>
      )}

      {invites.length > 0 && (
        <div className="portal-list-block">
          <div className="portal-list-heading"><strong>Invitation links</strong><span>{invites.length} recorded</span></div>
          <div className="portal-invite-list">
            {invites.map((invite) => (
              <div className="portal-invite-row" key={invite.id}>
                <div>
                  <strong>{slotsById.get(invite.slot_id)?.name ?? "Brief slot"}</strong>
                  <span>Expires {formatDate(invite.expires_at)} · {invite.revoked_at ? "Revoked" : Date.parse(invite.expires_at) <= Date.now() ? "Expired" : "Active"}</span>
                </div>
                {!isExpired(invite) && (
                  <button className="button button-subtle" type="button" disabled={busy} onClick={() => void revokeInvite(invite.id)}>Revoke</button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="portal-list-heading"><strong>Creator submissions</strong><span>{loading ? "Loading…" : submissions.length + " received"}</span></div>
      {submissions.length === 0 ? (
        <p className="portal-empty">No creator submissions for this saved brief yet.</p>
      ) : (
        <div className="portal-submission-list">
          {submissions.map((submission) => (
            <SubmissionReview
              key={submission.id}
              submission={submission}
              slotName={slotsById.get(submission.slot_id)?.name ?? "Brief slot"}
              events={events.filter((event) => event.submission_id === submission.id)}
              rights={rights.find((grant) => grant.submission_id === submission.id)}
              userId={props.userId}
              busy={busy}
              onDecide={decide}
              onRightsSaved={refresh}
            />
          ))}
        </div>
      )}

      {(error || notice) && <p className={error ? "portal-error" : "portal-feedback"} role={error ? "alert" : "status"}>{error ?? notice}</p>}
    </section>
  );
}

function SubmissionReview(props: {
  readonly submission: SubmissionRow;
  readonly slotName: string;
  readonly events: readonly ApprovalEvent[];
  readonly rights: RightsRow | undefined;
  readonly userId: string;
  readonly busy: boolean;
  readonly onDecide: (id: string, action: ReviewAction, comment: string) => Promise<void>;
  readonly onRightsSaved: () => void;
}) {
  const [comment, setComment] = useState("");

  return (
    <article className="portal-submission">
      <div className="portal-submission-head">
        <div>
          <span className="portal-submission-slot">{props.slotName}</span>
          <strong>{props.submission.creator_name}</strong>
          <span>Received {formatDate(props.submission.created_at)} · {props.submission.source_provider.replaceAll("_", " ")}</span>
        </div>
        <span className={"portal-pill " + props.submission.status}>{statusLabel(props.submission.status)}</span>
      </div>
      <a className="portal-source-link" href={props.submission.file_url} target="_blank" rel="noopener noreferrer">Open submitted file link ↗</a>
      {props.submission.notes && <p className="portal-submission-notes">{props.submission.notes}</p>}
      <p className="portal-muted">{props.submission.rights_acknowledged ? "Creator submitted a rights-authority acknowledgement." : "Creator has not acknowledged rights authority."}</p>
      <p className={"portal-rights-warning " + (props.rights?.status === "recorded" && (!props.rights.end_date || props.rights.end_date >= new Date().toISOString().slice(0, 10)) ? "recorded" : props.rights?.status === "not_granted" ? "missing" : "pending")}>
        {props.rights?.status === "recorded" && props.rights.end_date && props.rights.end_date < new Date().toISOString().slice(0, 10)
          ? "Usage rights EXPIRED on " + props.rights.end_date + ". New permission is required."
          : props.rights?.status === "recorded"
            ? "Rights scope recorded through " + (props.rights.end_date ?? "an unspecified end date") + ". Verify the source evidence before use."
            : props.rights?.status === "not_granted"
              ? "No usage grant recorded. Do not use this asset commercially."
              : "Usage rights are not cleared in this record. Creative approval does not grant usage permission."}
      </p>

      <div className="portal-review-actions">
        <label className="portal-field">
          <span>Review comment</span>
          <textarea value={comment} maxLength={2000} onChange={(event) => setComment(event.currentTarget.value)} placeholder="Feedback, missing items or approval note…" />
        </label>
        <div className="portal-button-row">
          <button className="button button-subtle" type="button" disabled={props.busy || props.submission.status === "approved" || props.submission.status === "rejected" || props.submission.status === "in_review"} onClick={() => void props.onDecide(props.submission.id, "in_review", comment)}>Mark in review</button>
          <button className="button button-subtle" type="button" disabled={props.busy || props.submission.status === "approved" || props.submission.status === "rejected" || props.submission.status === "revision_requested"} onClick={() => void props.onDecide(props.submission.id, "revision_requested", comment)}>Request revision</button>
          <button className="button button-accent" type="button" disabled={props.busy || props.submission.status === "approved" || props.submission.status === "rejected" || props.submission.status === "revision_requested"} onClick={() => void props.onDecide(props.submission.id, "approved", comment)}>Approve</button>
          <button className="button button-danger" type="button" disabled={props.busy || props.submission.status === "approved" || props.submission.status === "rejected"} onClick={() => void props.onDecide(props.submission.id, "rejected", comment)}>Reject</button>
        </div>
      </div>

      <RightsEditor userId={props.userId} submission={props.submission} initial={props.rights} onSaved={props.onRightsSaved} />

      <details className="portal-history">
        <summary>Approval history · {props.events.length} event(s)</summary>
        {props.events.length === 0 ? <span>No approval decisions recorded yet.</span> : (
          <ol>
            {props.events.map((event) => (
              <li key={event.id}>
                <strong>{event.action.replaceAll("_", " ")}</strong>
                <span>{formatDate(event.created_at)}</span>
                {event.comment && <p>{event.comment}</p>}
              </li>
            ))}
          </ol>
        )}
      </details>
    </article>
  );
}
