import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import type { CampaignManifest } from "../../domain/types";
import { supabase } from "../../infrastructure/supabase/client";
import type { Database, Json } from "../../infrastructure/supabase/database.types";

export type SavedCampaign = Pick<
  Database["public"]["Tables"]["campaign_manifests"]["Row"],
  "id" | "name" | "manifest" | "created_at" | "updated_at"
>;

const MAX_CLOUD_MANIFEST_BYTES = 1024 * 1024;

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export interface CloudWorkspaceController {
  readonly user: User | null;
  readonly authReady: boolean;
  readonly busy: boolean;
  readonly loadingCampaigns: boolean;
  readonly campaigns: readonly SavedCampaign[];
  readonly error: string | null;
  readonly notice: string | null;
  readonly recoveryRequired: boolean;
  readonly requestPasswordReset: (email: string, redirectTo: string) => Promise<void>;
  readonly updatePassword: (password: string) => Promise<void>;
  readonly signIn: (email: string, password: string) => Promise<void>;
  readonly signUp: (email: string, password: string, redirectTo: string) => Promise<void>;
  readonly signOut: () => Promise<boolean>;
  readonly saveCampaign: (manifest: CampaignManifest, recordId?: string) => Promise<SavedCampaign | null>;
  readonly deleteCampaign: (recordId: string) => Promise<boolean>;
  readonly clearMessages: () => void;
}

export function useCloudWorkspace(): CloudWorkspaceController {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);
  const [campaigns, setCampaigns] = useState<readonly SavedCampaign[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [recoveryRequired, setRecoveryRequired] = useState(false);

  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      if (!session?.user) setCampaigns([]);
      if (event === "PASSWORD_RECOVERY") setRecoveryRequired(true);
      if (event === "USER_UPDATED") {
        setRecoveryRequired(false);
        setNotice("Password updated. You can continue using your private vault.");
      }
      setError(null);
    });

    void supabase.auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) setError("Your saved session could not be restored. Sign in again.");
        setUser(data.session?.user ?? null);
        setAuthReady(true);
      })
      .catch(() => {
        if (!active) return;
        setError("The account service could not be reached. Check your connection and retry.");
        setAuthReady(true);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const userId = user?.id ?? null;
  const refreshCampaigns = useCallback(async () => {
    if (!userId) {
      setCampaigns([]);
      return;
    }

    setLoadingCampaigns(true);
    try {
      const { data, error: queryError } = await supabase
        .from("campaign_manifests")
        .select("id, name, manifest, created_at, updated_at")
        .order("updated_at", { ascending: false })
        .limit(30);

      if (queryError) throw queryError;
      setCampaigns(data ?? []);
    } catch (queryError) {
      setError(errorMessage(queryError, "Saved campaign briefs could not be loaded."));
    } finally {
      setLoadingCampaigns(false);
    }
  }, [userId]);

  useEffect(() => {
    if (authReady) void refreshCampaigns();
  }, [authReady, refreshCampaigns]);

  const requestPasswordReset = useCallback(async (email: string, redirectTo: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (resetError) throw resetError;
      // Do not disclose whether an address belongs to an account.
      setNotice("If an account exists for that address, a password reset link has been sent. Check your inbox and spam folder.");
    } catch (resetError) {
      setError(errorMessage(resetError, "A reset link could not be requested. Try again."));
    } finally {
      setBusy(false);
    }
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setRecoveryRequired(false);
      setNotice("Password updated. You can continue using your private vault.");
    } catch (updateError) {
      setError(errorMessage(updateError, "Your password could not be updated. Request a new reset link and try again."));
    } finally {
      setBusy(false);
    }
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) throw authError;
      setNotice("Signed in. Your private campaign briefs are available.");
    } catch (authError) {
      setError(errorMessage(authError, "Sign-in failed. Check your details and try again."));
    } finally {
      setBusy(false);
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string, redirectTo: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectTo,
          data: {
            legal_terms_version: "1.0",
            legal_privacy_version: "1.0",
            legal_accepted_at: new Date().toISOString(),
          },
        },
      });
      if (authError) throw authError;
      setNotice(
        data.session
          ? "Account created. You are signed in."
          : "Account created. Check your email to confirm the address, then sign in.",
      );
    } catch (authError) {
      setError(errorMessage(authError, "Account creation failed. Try again."));
    } finally {
      setBusy(false);
    }
  }, []);

  const signOut = useCallback(async (): Promise<boolean> => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { error: authError } = await supabase.auth.signOut();
      if (authError) throw authError;
      setCampaigns([]);
      setNotice("Signed out.");
      return true;
    } catch (authError) {
      setError(errorMessage(authError, "Sign-out failed. Try again."));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const saveCampaign = useCallback(async (
    manifest: CampaignManifest,
    recordId?: string,
  ): Promise<SavedCampaign | null> => {
    if (!userId) {
      setError("Sign in before saving a campaign brief.");
      return null;
    }

    const normalizedManifest: CampaignManifest = {
      ...manifest,
      name: manifest.name.trim() || "Untitled campaign",
    };
    const serialized = JSON.stringify(normalizedManifest);
    if (new TextEncoder().encode(serialized).byteLength > MAX_CLOUD_MANIFEST_BYTES) {
      setError("This campaign brief is larger than the 1 MiB cloud-save limit.");
      return null;
    }

    const safeManifest = JSON.parse(serialized) as Json;
    const name = normalizedManifest.name;
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const result = recordId
        ? await supabase
            .from("campaign_manifests")
            .update({ name, manifest: safeManifest })
            .eq("id", recordId)
            .select("id, name, manifest, created_at, updated_at")
            .single()
        : await supabase
            .from("campaign_manifests")
            .insert({ owner_id: userId, name, manifest: safeManifest })
            .select("id, name, manifest, created_at, updated_at")
            .single();

      if (result.error) throw result.error;
      const saved = result.data;
      setCampaigns((current) => [
        saved,
        ...current.filter((item) => item.id !== saved.id),
      ].sort((left, right) => right.updated_at.localeCompare(left.updated_at)).slice(0, 30));
      setNotice(recordId ? "Campaign brief updated in your private vault." : "Campaign brief saved to your private vault.");
      return saved;
    } catch (saveError) {
      setError(errorMessage(saveError, "The campaign brief could not be saved."));
      return null;
    } finally {
      setBusy(false);
    }
  }, [userId]);

  const deleteCampaign = useCallback(async (recordId: string): Promise<boolean> => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { error: deleteError } = await supabase
        .from("campaign_manifests")
        .delete()
        .eq("id", recordId);
      if (deleteError) throw deleteError;
      setCampaigns((current) => current.filter((item) => item.id !== recordId));
      setNotice("Campaign brief deleted from your private vault.");
      return true;
    } catch (deleteError) {
      setError(errorMessage(deleteError, "The campaign brief could not be deleted."));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const clearMessages = useCallback(() => {
    setError(null);
    setNotice(null);
  }, []);

  return {
    user,
    authReady,
    busy,
    loadingCampaigns,
    campaigns,
    error,
    notice,
    recoveryRequired,
    requestPasswordReset,
    updatePassword,
    signIn,
    signUp,
    signOut,
    saveCampaign,
    deleteCampaign,
    clearMessages,
  };
}
