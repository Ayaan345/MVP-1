export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Relationship = [];
type TimestampFields = {
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      campaign_manifests: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          manifest: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          manifest: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          owner_id?: string;
          name?: string;
          manifest?: Json;
          updated_at?: string;
        };
        Relationships: Relationship;
      };
      creator_invites: {
        Row: {
          id: string;
          owner_id: string;
          campaign_manifest_id: string;
          slot_id: string;
          token_hash: string;
          expires_at: string;
          revoked_at: string | null;
          last_used_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          campaign_manifest_id: string;
          slot_id: string;
          token_hash: string;
          expires_at: string;
          revoked_at?: string | null;
          last_used_at?: string | null;
          created_at?: string;
        };
        Update: {
          revoked_at?: string | null;
          last_used_at?: string | null;
          expires_at?: string;
        };
        Relationships: Relationship;
      };
      creator_submissions: {
        Row: {
          id: string;
          invite_id: string;
          owner_id: string;
          campaign_manifest_id: string;
          slot_id: string;
          creator_name: string;
          file_url: string;
          source_provider: "google_drive" | "dropbox" | "frame_io" | "other";
          notes: string;
          rights_acknowledged: boolean;
          status: "submitted" | "in_review" | "revision_requested" | "approved" | "rejected";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          invite_id: string;
          owner_id: string;
          campaign_manifest_id: string;
          slot_id: string;
          creator_name: string;
          file_url: string;
          source_provider: "google_drive" | "dropbox" | "frame_io" | "other";
          notes?: string;
          rights_acknowledged?: boolean;
          status?: "submitted" | "in_review" | "revision_requested" | "approved" | "rejected";
          created_at?: string;
          updated_at?: string;
        };
        Update: never;
        Relationships: Relationship;
      };
      approval_events: {
        Row: {
          id: string;
          submission_id: string;
          owner_id: string;
          actor_id: string;
          action: "in_review" | "revision_requested" | "approved" | "rejected";
          previous_status: "submitted" | "in_review" | "revision_requested" | "approved" | "rejected";
          new_status: "submitted" | "in_review" | "revision_requested" | "approved" | "rejected";
          comment: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: Relationship;
      };
      rights_grants: {
        Row: {
          id: string;
          submission_id: string;
          owner_id: string;
          usage_type: "pending" | "none" | "organic" | "paid" | "both";
          allowed_platforms: string[];
          territories: string[];
          start_date: string | null;
          end_date: string | null;
          exclusive_use: boolean;
          whitelisting_allowed: boolean;
          evidence_url: string | null;
          status: "pending" | "recorded" | "not_granted";
        } & TimestampFields;
        Insert: {
          id?: string;
          submission_id: string;
          owner_id: string;
          usage_type?: "pending" | "none" | "organic" | "paid" | "both";
          allowed_platforms?: string[];
          territories?: string[];
          start_date?: string | null;
          end_date?: string | null;
          exclusive_use?: boolean;
          whitelisting_allowed?: boolean;
          evidence_url?: string | null;
          status?: "pending" | "recorded" | "not_granted";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          usage_type?: "pending" | "none" | "organic" | "paid" | "both";
          allowed_platforms?: string[];
          territories?: string[];
          start_date?: string | null;
          end_date?: string | null;
          exclusive_use?: boolean;
          whitelisting_allowed?: boolean;
          evidence_url?: string | null;
          status?: "pending" | "recorded" | "not_granted";
          updated_at?: string;
        };
        Relationships: Relationship;
      };
    };
    Views: Record<never, never>;
    Functions: {
      decide_creator_submission: {
        Args: {
          p_submission_id: string;
          p_new_status: "in_review" | "revision_requested" | "approved" | "rejected";
          p_comment?: string;
        };
        Returns: Database["public"]["Tables"]["creator_submissions"]["Row"];
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
