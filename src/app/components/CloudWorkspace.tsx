import { useEffect, useState, type FormEvent } from "react";
import type { CampaignManifest } from "../../domain/types";
import { useCloudWorkspace, type SavedCampaign } from "../hooks/useCloudWorkspace";
import { CreatorPortalManager } from "./CreatorPortalManager";

interface CloudWorkspaceProps {
  readonly manifest: CampaignManifest;
  readonly hasLocalAssets: boolean;
  readonly inspectionActive: boolean;
  readonly onLoadManifest: (input: unknown) => boolean;
  readonly onSignOut: () => void;
}

type AuthMode = "sign-in" | "sign-up" | "recovery-request";

function formatUpdatedAt(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "date unavailable"
    : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function CloudWorkspace(props: CloudWorkspaceProps) {
  const cloud = useCloudWorkspace();
  const [authMode, setAuthMode] = useState<AuthMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(null);
  const [pendingLoadId, setPendingLoadId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<string | null>(null);

  useEffect(() => {
    setActiveCampaignId(null);
    setPendingLoadId(null);
    setPendingDeleteId(null);
  }, [cloud.user?.id]);

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || cloud.busy) return;
    if (authMode === "recovery-request") {
      await cloud.requestPasswordReset(normalizedEmail, window.location.origin);
      return;
    }
    if (password.length < 8) return;
    if (authMode === "sign-up" && !termsAccepted) return;

    if (authMode === "sign-in") {
      await cloud.signIn(normalizedEmail, password);
    } else {
      await cloud.signUp(normalizedEmail, password, window.location.origin);
    }
  }

  async function handlePasswordUpdate(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (password.length < 8 || password !== confirmPassword || cloud.busy) return;
    await cloud.updatePassword(password);
    setPassword("");
    setConfirmPassword("");
  }

  async function handleSignOut(): Promise<void> {
    const signedOut = await cloud.signOut();
    if (signedOut) {
      props.onSignOut();
      setActiveCampaignId(null);
      setPendingLoadId(null);
    }
  }

  async function ensurePortalCampaign(): Promise<string | null> {
    const saved = await cloud.saveCampaign(props.manifest, activeCampaignId ?? undefined);
    if (!saved) return null;
    setActiveCampaignId(saved.id);
    setLocalNotice(null);
    return saved.id;
  }

  async function handleSaveAsNew(): Promise<void> {
    const saved = await cloud.saveCampaign(props.manifest);
    if (saved) {
      setActiveCampaignId(saved.id);
      setLocalNotice(null);
    }
  }

  async function handleUpdate(): Promise<void> {
    if (!activeCampaignId) return;
    const saved = await cloud.saveCampaign(props.manifest, activeCampaignId);
    if (saved) setLocalNotice(null);
  }

  function handleLoad(record: SavedCampaign): void {
    if (props.inspectionActive || cloud.busy) return;
    if (props.hasLocalAssets && pendingLoadId !== record.id) {
      setPendingLoadId(record.id);
      setLocalNotice("Loading a saved brief clears the current local file package. Confirm again to continue.");
      return;
    }

    const loaded = props.onLoadManifest(record.manifest);
    if (!loaded) {
      setLocalNotice("This saved brief failed validation and was not loaded.");
      return;
    }

    setActiveCampaignId(record.id);
    setPendingLoadId(null);
    setLocalNotice("Brief loaded. The local file package was cleared; select the matching files to run a new audit.");
  }

  async function handleDelete(recordId: string): Promise<void> {
    if (pendingDeleteId !== recordId) {
      setPendingDeleteId(recordId);
      return;
    }

    const deleted = await cloud.deleteCampaign(recordId);
    if (deleted && activeCampaignId === recordId) setActiveCampaignId(null);
    setPendingDeleteId(null);
  }

  const canSave = props.manifest.slots.length > 0 && !props.inspectionActive && !cloud.busy;

  return (
    <section className="cloud-workspace" aria-labelledby="cloud-workspace-title">
      <div className="cloud-workspace-header">
        <div>
          <span className="section-index">05 / OPTIONAL CLOUD</span>
          <h2 id="cloud-workspace-title">Private campaign vault</h2>
        </div>
        <span className="cloud-workspace-status">
          {cloud.user ? "ACCOUNT CONNECTED" : "LOCAL-FIRST BY DEFAULT"}
        </span>
      </div>

      <div className="cloud-workspace-body">
        <div className="cloud-workspace-explainer">
          <p>
            Sign in to save and reuse campaign briefs. Only the campaign name and delivery
            specification are synced. Received files, filenames, metadata, assignments and
            audit reports stay in this browser.
          </p>
        </div>

        {!cloud.authReady ? (
          <p className="cloud-workspace-muted" role="status">Checking account session…</p>
        ) : cloud.recoveryRequired ? (
          <form className="cloud-auth-form recovery-form" onSubmit={(event) => void handlePasswordUpdate(event)}>
            <p className="cloud-workspace-muted recovery-intro">Choose a new password for your ReelManifest account.</p>
            <label className="cloud-field">
              <span>New password</span>
              <input type="password" autoComplete="new-password" minLength={8} required value={password}
                onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
            </label>
            <label className="cloud-field">
              <span>Confirm new password</span>
              <input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter it again" />
            </label>
            {confirmPassword && password !== confirmPassword && <p className="cloud-field-error" role="alert">Passwords do not match.</p>}
            <div className="cloud-auth-actions">
              <button className="button button-accent" type="submit" disabled={cloud.busy || password.length < 8 || password !== confirmPassword}>
                {cloud.busy ? "Updating…" : "Update password"}
              </button>
            </div>
          </form>
        ) : cloud.user ? (
          <>
            <div className="cloud-account-row">
              <span>Signed in as <strong>{cloud.user.email ?? "account"}</strong></span>
              <button className="button button-subtle" type="button" disabled={cloud.busy} onClick={() => void handleSignOut()}>
                Sign out
              </button>
            </div>

            <div className="cloud-save-actions">
              <button className="button button-accent" type="button" disabled={!canSave} onClick={() => void handleSaveAsNew()}>
                Save as new brief
              </button>
              <button className="button button-dark" type="button" disabled={!canSave || !activeCampaignId} onClick={() => void handleUpdate()}>
                Update selected brief
              </button>
              {!canSave && <span className="cloud-workspace-muted">Add at least one deliverable slot and finish inspection before saving.</span>}
            </div>

            <div className="cloud-library-heading">
              <strong>Saved briefs</strong>
              <span>{cloud.loadingCampaigns ? "Loading…" : cloud.campaigns.length + " / 30"}</span>
            </div>

            {cloud.campaigns.length === 0 && !cloud.loadingCampaigns ? (
              <div className="cloud-empty-state">No saved briefs yet. Save the current campaign specification to start your private library.</div>
            ) : (
              <ul className="cloud-campaign-list">
                {cloud.campaigns.map((record) => (
                  <li className="cloud-campaign-row" key={record.id}>
                    <div className="cloud-campaign-copy">
                      <strong>{record.name}</strong>
                      <span>Updated {formatUpdatedAt(record.updated_at)}{activeCampaignId === record.id ? " · Selected" : ""}</span>
                    </div>
                    <div className="cloud-campaign-actions">
                      <button className="button button-subtle" type="button" disabled={cloud.busy || props.inspectionActive} onClick={() => handleLoad(record)}>
                        {pendingLoadId === record.id ? "Confirm load" : "Load"}
                      </button>
                      <button className="button button-subtle" type="button" disabled={cloud.busy} onClick={() => void handleDelete(record.id)}>
                        {pendingDeleteId === record.id ? "Confirm delete" : "Delete"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <CreatorPortalManager
              manifest={props.manifest}
              userId={cloud.user.id}
              campaignId={activeCampaignId}
              ensureCampaignSaved={ensurePortalCampaign}
            />
          </>
        ) : (
          <form className="cloud-auth-form" onSubmit={(event) => void handleAuthSubmit(event)}>
            <label className="cloud-field">
              <span>Email address</span>
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@agency.com"
              />
            </label>
            {authMode !== "recovery-request" && <label className="cloud-field">
              <span>Password</span>
              <input
                type="password"
                autoComplete={authMode === "sign-in" ? "current-password" : "new-password"}
                minLength={8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
              />
            </label>}
            {authMode === "sign-up" && (
              <label className="cloud-legal-consent">
                <input
                  type="checkbox"
                  required
                  checked={termsAccepted}
                  onChange={(event) => setTermsAccepted(event.target.checked)}
                />
                <span>
                  I agree to the <a href="/terms.html" target="_blank" rel="noreferrer">Terms of Service</a>
                  {" "}and acknowledge the <a href="/privacy.html" target="_blank" rel="noreferrer">Privacy Policy</a>.
                </span>
              </label>
            )}
            <div className="cloud-auth-actions">
              <button className="button button-accent" type="submit" disabled={cloud.busy || (authMode === "sign-up" && !termsAccepted)}>
                {cloud.busy ? "Working…" : authMode === "sign-in" ? "Sign in" : authMode === "sign-up" ? "Create account" : "Send reset link"}
              </button>
              {authMode === "sign-in" && (
                <button className="button button-subtle" type="button" disabled={cloud.busy}
                  onClick={() => { setAuthMode("recovery-request"); setPassword(""); cloud.clearMessages(); }}>
                  Forgot password?
                </button>
              )}
              <button className="button button-subtle" type="button" disabled={cloud.busy}
                onClick={() => {
                  setAuthMode((current) => current === "sign-in" ? "sign-up" : "sign-in");
                  setPassword("");
                  setTermsAccepted(false);
                  cloud.clearMessages();
                }}>
                {authMode === "sign-in" ? "Create an account" : "Back to sign in"}
              </button>
            </div>
            {authMode === "recovery-request" && <p className="cloud-workspace-muted recovery-intro">The response does not reveal whether an account exists.</p>}
          </form>
        )}

        {(cloud.error || cloud.notice || localNotice) && (
          <div className={cloud.error ? "cloud-feedback is-error" : "cloud-feedback"} role={cloud.error ? "alert" : "status"} aria-live="polite">
            {cloud.error ?? localNotice ?? cloud.notice}
          </div>
        )}
      </div>
    </section>
  );
}
