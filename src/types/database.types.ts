export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_memberships: {
        Row: {
          assignment_version: number
          created_at: string
          is_active: boolean
          role: Database["public"]["Enums"]["admin_role"]
          state_id: string | null
          status_version: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_version?: number
          created_at?: string
          is_active?: boolean
          role: Database["public"]["Enums"]["admin_role"]
          state_id?: string | null
          status_version?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          assignment_version?: number
          created_at?: string
          is_active?: boolean
          role?: Database["public"]["Enums"]["admin_role"]
          state_id?: string | null
          status_version?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_memberships_state_id_fkey"
            columns: ["state_id"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      administrator_activity_logs: {
        Row: {
          activity_type: Database["public"]["Enums"]["administrator_activity_type"]
          actor_name: string | null
          actor_role: Database["public"]["Enums"]["admin_role"] | null
          actor_user_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          previous_target_role: Database["public"]["Enums"]["admin_role"] | null
          previous_target_state_id: string | null
          source_record_id: string | null
          source_table: string
          target_name: string | null
          target_role: Database["public"]["Enums"]["admin_role"] | null
          target_state_id: string | null
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type: Database["public"]["Enums"]["administrator_activity_type"]
          actor_name?: string | null
          actor_role?: Database["public"]["Enums"]["admin_role"] | null
          actor_user_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          previous_target_role?:
            | Database["public"]["Enums"]["admin_role"]
            | null
          previous_target_state_id?: string | null
          source_record_id?: string | null
          source_table: string
          target_name?: string | null
          target_role?: Database["public"]["Enums"]["admin_role"] | null
          target_state_id?: string | null
          target_user_id?: string | null
        }
        Update: {
          activity_type?: Database["public"]["Enums"]["administrator_activity_type"]
          actor_name?: string | null
          actor_role?: Database["public"]["Enums"]["admin_role"] | null
          actor_user_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          previous_target_role?:
            | Database["public"]["Enums"]["admin_role"]
            | null
          previous_target_state_id?: string | null
          source_record_id?: string | null
          source_table?: string
          target_name?: string | null
          target_role?: Database["public"]["Enums"]["admin_role"] | null
          target_state_id?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      administrator_assignment_history: {
        Row: {
          changed_by: string
          created_at: string
          id: string
          new_role: Database["public"]["Enums"]["admin_role"]
          new_state_id: string | null
          new_version: number
          previous_role: Database["public"]["Enums"]["admin_role"]
          previous_state_id: string | null
          previous_version: number
          reason: string
          request_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_by: string
          created_at?: string
          id?: string
          new_role: Database["public"]["Enums"]["admin_role"]
          new_state_id?: string | null
          new_version: number
          previous_role: Database["public"]["Enums"]["admin_role"]
          previous_state_id?: string | null
          previous_version: number
          reason: string
          request_id: string
          user_id: string
        }
        Update: {
          changed_by?: string
          created_at?: string
          id?: string
          new_role?: Database["public"]["Enums"]["admin_role"]
          new_state_id?: string | null
          new_version?: number
          previous_role?: Database["public"]["Enums"]["admin_role"]
          previous_state_id?: string | null
          previous_version?: number
          reason?: string
          request_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "administrator_assignment_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "administrator_assignment_history_new_state_id_fkey"
            columns: ["new_state_id"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "administrator_assignment_history_previous_state_id_fkey"
            columns: ["previous_state_id"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "administrator_assignment_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      administrator_invitations: {
        Row: {
          accepted_at: string | null
          auth_user_id: string | null
          created_at: string
          email: string
          error_code: string | null
          expires_at: string
          full_name: string
          id: string
          invited_by: string
          request_id: string
          role: Database["public"]["Enums"]["admin_role"]
          sent_at: string | null
          state_id: string | null
          status: Database["public"]["Enums"]["administrator_invitation_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          auth_user_id?: string | null
          created_at?: string
          email: string
          error_code?: string | null
          expires_at?: string
          full_name: string
          id?: string
          invited_by: string
          request_id: string
          role: Database["public"]["Enums"]["admin_role"]
          sent_at?: string | null
          state_id?: string | null
          status?: Database["public"]["Enums"]["administrator_invitation_status"]
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          auth_user_id?: string | null
          created_at?: string
          email?: string
          error_code?: string | null
          expires_at?: string
          full_name?: string
          id?: string
          invited_by?: string
          request_id?: string
          role?: Database["public"]["Enums"]["admin_role"]
          sent_at?: string | null
          state_id?: string | null
          status?: Database["public"]["Enums"]["administrator_invitation_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "administrator_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "administrator_invitations_state_id_fkey"
            columns: ["state_id"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["id"]
          },
        ]
      }
      administrator_profile_history: {
        Row: {
          created_at: string
          id: string
          new_full_name: string
          previous_full_name: string
          request_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          new_full_name: string
          previous_full_name: string
          request_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          new_full_name?: string
          previous_full_name?: string
          request_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "administrator_profile_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      administrator_status_history: {
        Row: {
          assignment_version: number
          changed_by: string
          created_at: string
          id: string
          new_active: boolean
          new_version: number
          previous_membership_active: boolean
          previous_profile_active: boolean
          previous_version: number
          reason: string
          request_id: string
          role_at_change: Database["public"]["Enums"]["admin_role"]
          state_id_at_change: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_version: number
          changed_by: string
          created_at?: string
          id?: string
          new_active: boolean
          new_version: number
          previous_membership_active: boolean
          previous_profile_active: boolean
          previous_version: number
          reason: string
          request_id: string
          role_at_change: Database["public"]["Enums"]["admin_role"]
          state_id_at_change?: string | null
          user_id: string
        }
        Update: {
          assignment_version?: number
          changed_by?: string
          created_at?: string
          id?: string
          new_active?: boolean
          new_version?: number
          previous_membership_active?: boolean
          previous_profile_active?: boolean
          previous_version?: number
          reason?: string
          request_id?: string
          role_at_change?: Database["public"]["Enums"]["admin_role"]
          state_id_at_change?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "administrator_status_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "administrator_status_history_state_id_at_change_fkey"
            columns: ["state_id_at_change"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "administrator_status_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_role: Database["public"]["Enums"]["admin_role"] | null
          actor_state_id: string | null
          actor_user_id: string | null
          changed_fields: string[]
          event_id: string
          id: string
          metadata: NonNullable<Json>
          module: Database["public"]["Enums"]["audit_module"]
          occurred_at: string
          outcome: Database["public"]["Enums"]["audit_outcome"]
          recorded_at: string
          request_id: string | null
          resource_id: string | null
          resource_type: string
          severity: Database["public"]["Enums"]["audit_severity"]
          state_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_role?: Database["public"]["Enums"]["admin_role"] | null
          actor_state_id?: string | null
          actor_user_id?: string | null
          changed_fields?: string[]
          event_id?: string
          id?: string
          metadata?: NonNullable<Json>
          module: Database["public"]["Enums"]["audit_module"]
          occurred_at?: string
          outcome?: Database["public"]["Enums"]["audit_outcome"]
          recorded_at?: string
          request_id?: string | null
          resource_id?: string | null
          resource_type: string
          severity?: Database["public"]["Enums"]["audit_severity"]
          state_id?: string | null
        }
        Update: {
          action?: string
          actor_role?: Database["public"]["Enums"]["admin_role"] | null
          actor_state_id?: string | null
          actor_user_id?: string | null
          changed_fields?: string[]
          event_id?: string
          id?: string
          metadata?: NonNullable<Json>
          module?: Database["public"]["Enums"]["audit_module"]
          occurred_at?: string
          outcome?: Database["public"]["Enums"]["audit_outcome"]
          recorded_at?: string
          request_id?: string | null
          resource_id?: string | null
          resource_type?: string
          severity?: Database["public"]["Enums"]["audit_severity"]
          state_id?: string | null
        }
        Relationships: []
      }
      championship_editions: {
        Row: {
          created_at: string
          eligibility_max_age: number | null
          eligibility_min_age: number | null
          eligibility_reference_date: string | null
          eligibility_version: number
          id: string
          is_current: boolean
          name: string
          registration_closes_at: string | null
          registration_enabled: boolean
          registration_opens_at: string | null
          status: Database["public"]["Enums"]["championship_status"]
          updated_at: string
          updated_by: string | null
          version: number
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          eligibility_max_age?: number | null
          eligibility_min_age?: number | null
          eligibility_reference_date?: string | null
          eligibility_version?: number
          id?: string
          is_current?: boolean
          name: string
          registration_closes_at?: string | null
          registration_enabled?: boolean
          registration_opens_at?: string | null
          status?: Database["public"]["Enums"]["championship_status"]
          updated_at?: string
          updated_by?: string | null
          version?: number
          year: number
        }
        Update: {
          created_at?: string
          eligibility_max_age?: number | null
          eligibility_min_age?: number | null
          eligibility_reference_date?: string | null
          eligibility_version?: number
          id?: string
          is_current?: boolean
          name?: string
          registration_closes_at?: string | null
          registration_enabled?: boolean
          registration_opens_at?: string | null
          status?: Database["public"]["Enums"]["championship_status"]
          updated_at?: string
          updated_by?: string | null
          version?: number
          year?: number
        }
        Relationships: []
      }
      championship_events: {
        Row: {
          age_category: string | null
          created_at: string
          discipline: string | null
          edition_id: string
          event_code: string
          gender_category: string
          id: string
          is_active: boolean
          name: string
          registration_fields: NonNullable<Json>
          sport_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          age_category?: string | null
          created_at?: string
          discipline?: string | null
          edition_id: string
          event_code: string
          gender_category?: string
          id?: string
          is_active?: boolean
          name: string
          registration_fields?: NonNullable<Json>
          sport_id: string
          updated_at?: string
        }
        Update: {
          age_category?: string | null
          created_at?: string
          discipline?: string | null
          edition_id?: string
          event_code?: string
          gender_category?: string
          id?: string
          is_active?: boolean
          name?: string
          registration_fields?: NonNullable<Json>
          sport_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "championship_events_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "championship_editions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "championship_events_sport_id_fkey"
            columns: ["sport_id"]
            isOneToOne: false
            referencedRelation: "sports"
            referencedColumns: ["id"]
          },
        ]
      }
      export_download_events: {
        Row: {
          created_at: string
          downloaded_by: string
          export_job_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          downloaded_by: string
          export_job_id: string
          id?: string
        }
        Update: {
          created_at?: string
          downloaded_by?: string
          export_job_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "export_download_events_downloaded_by_fkey"
            columns: ["downloaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "export_download_events_export_job_id_fkey"
            columns: ["export_job_id"]
            isOneToOne: false
            referencedRelation: "export_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      export_jobs: {
        Row: {
          client_request_id: string
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          expires_at: string | null
          file_format: Database["public"]["Enums"]["export_file_format"]
          file_name: string | null
          file_size_bytes: number | null
          filters: NonNullable<Json>
          generation_options: NonNullable<Json>
          generation_token: string | null
          id: string
          report_type: Database["public"]["Enums"]["export_report_type"]
          started_at: string | null
          state_id: string | null
          status: Database["public"]["Enums"]["export_job_status"]
          storage_deleted_at: string | null
          storage_path: string | null
          total_records: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_request_id: string
          completed_at?: string | null
          created_at?: string
          created_by: string
          edition_id: string
          error_message?: string | null
          expires_at?: string | null
          file_format: Database["public"]["Enums"]["export_file_format"]
          file_name?: string | null
          file_size_bytes?: number | null
          filters?: NonNullable<Json>
          generation_options?: NonNullable<Json>
          generation_token?: string | null
          id?: string
          report_type: Database["public"]["Enums"]["export_report_type"]
          started_at?: string | null
          state_id?: string | null
          status?: Database["public"]["Enums"]["export_job_status"]
          storage_deleted_at?: string | null
          storage_path?: string | null
          total_records?: number
          updated_at?: string
        }
        Update: {
          client_request_id?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string
          edition_id?: string
          error_message?: string | null
          expires_at?: string | null
          file_format?: Database["public"]["Enums"]["export_file_format"]
          file_name?: string | null
          file_size_bytes?: number | null
          filters?: NonNullable<Json>
          generation_options?: NonNullable<Json>
          generation_token?: string | null
          id?: string
          report_type?: Database["public"]["Enums"]["export_report_type"]
          started_at?: string | null
          state_id?: string | null
          status?: Database["public"]["Enums"]["export_job_status"]
          storage_deleted_at?: string | null
          storage_path?: string | null
          total_records?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "export_jobs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "export_jobs_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "championship_editions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "export_jobs_state_id_fkey"
            columns: ["state_id"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["id"]
          },
        ]
      }
      import_job_rows: {
        Row: {
          created_at: string
          edition_id: string
          id: string
          import_job_id: string
          participant_id: string | null
          participant_reference: string | null
          passport_filename: string | null
          requires_manual_review: boolean
          row_number: number
          state_id: string
          status: Database["public"]["Enums"]["import_row_status"]
          updated_at: string
          validation_errors: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          edition_id: string
          id?: string
          import_job_id: string
          participant_id?: string | null
          participant_reference?: string | null
          passport_filename?: string | null
          requires_manual_review?: boolean
          row_number: number
          state_id: string
          status?: Database["public"]["Enums"]["import_row_status"]
          updated_at?: string
          validation_errors?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          edition_id?: string
          id?: string
          import_job_id?: string
          participant_id?: string | null
          participant_reference?: string | null
          passport_filename?: string | null
          requires_manual_review?: boolean
          row_number?: number
          state_id?: string
          status?: Database["public"]["Enums"]["import_row_status"]
          updated_at?: string
          validation_errors?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "import_rows_job_scope_fk"
            columns: ["import_job_id", "state_id", "edition_id"]
            isOneToOne: false
            referencedRelation: "import_jobs"
            referencedColumns: ["id", "state_id", "edition_id"]
          },
          {
            foreignKeyName: "import_rows_participant_scope_fk"
            columns: ["participant_id", "state_id", "edition_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id", "state_id", "edition_id"]
          },
        ]
      }
      import_jobs: {
        Row: {
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          file_name: string
          file_path: string | null
          id: string
          started_at: string | null
          state_id: string
          status: Database["public"]["Enums"]["bulk_job_status"]
          total_rows: number
          updated_at: string
          validation_completed_at: string | null
          validation_input_hash: string | null
          validation_run_id: string | null
          validation_started_at: string | null
          validation_summary: Json | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          created_by: string
          edition_id: string
          error_message?: string | null
          file_name: string
          file_path?: string | null
          id?: string
          started_at?: string | null
          state_id: string
          status?: Database["public"]["Enums"]["bulk_job_status"]
          total_rows?: number
          updated_at?: string
          validation_completed_at?: string | null
          validation_input_hash?: string | null
          validation_run_id?: string | null
          validation_started_at?: string | null
          validation_summary?: Json | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          created_by?: string
          edition_id?: string
          error_message?: string | null
          file_name?: string
          file_path?: string | null
          id?: string
          started_at?: string | null
          state_id?: string
          status?: Database["public"]["Enums"]["bulk_job_status"]
          total_rows?: number
          updated_at?: string
          validation_completed_at?: string | null
          validation_input_hash?: string | null
          validation_run_id?: string | null
          validation_started_at?: string | null
          validation_summary?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "import_jobs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_jobs_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "championship_editions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_jobs_state_id_fkey"
            columns: ["state_id"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["id"]
          },
        ]
      }
      participant_biometric_captures: {
        Row: {
          archived_at: string | null
          capture_source: string
          capture_status: string
          captured_at: string
          captured_by: string
          created_at: string
          device_id: string | null
          enrollment_id: string
          id: string
          is_current: boolean
          quality: number | null
          state_id: string
          thumb_position: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          capture_source: string
          capture_status: string
          captured_at?: string
          captured_by: string
          created_at?: string
          device_id?: string | null
          enrollment_id: string
          id?: string
          is_current?: boolean
          quality?: number | null
          state_id: string
          thumb_position: string
        }
        Update: {
          archived_at?: string | null
          capture_source?: string
          capture_status?: string
          captured_at?: string
          captured_by?: string
          created_at?: string
          device_id?: string | null
          enrollment_id?: string
          id?: string
          is_current?: boolean
          quality?: number | null
          state_id?: string
          thumb_position?: string
        }
        Relationships: [
          {
            foreignKeyName: "participant_biometric_captures_captured_by_fkey"
            columns: ["captured_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participant_biometric_captures_enrollment_state_fk"
            columns: ["enrollment_id", "state_id"]
            isOneToOne: false
            referencedRelation: "participant_biometric_enrollments"
            referencedColumns: ["id", "state_id"]
          },
        ]
      }
      participant_biometric_enrollments: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string
          id: string
          participant_id: string
          state_id: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by: string
          id?: string
          participant_id: string
          state_id: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          participant_id?: string
          state_id?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "participant_biometric_enrollments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participant_biometric_enrollments_participant_state_fk"
            columns: ["participant_id", "state_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id", "state_id"]
          },
          {
            foreignKeyName: "participant_biometric_enrollments_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      participant_biometric_exemptions: {
        Row: {
          created_at: string
          description: string
          evidence_document_id: string
          id: string
          participant_id: string
          reason: string
          requested_at: string
          requested_by: string
          review_remarks: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          state_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          evidence_document_id: string
          id?: string
          participant_id: string
          reason: string
          requested_at?: string
          requested_by: string
          review_remarks?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          state_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          evidence_document_id?: string
          id?: string
          participant_id?: string
          reason?: string
          requested_at?: string
          requested_by?: string
          review_remarks?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          state_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "participant_biometric_exemptions_evidence_document_id_fkey"
            columns: ["evidence_document_id"]
            isOneToOne: false
            referencedRelation: "participant_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participant_biometric_exemptions_participant_state_fk"
            columns: ["participant_id", "state_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id", "state_id"]
          },
          {
            foreignKeyName: "participant_biometric_exemptions_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participant_biometric_exemptions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      participant_documents: {
        Row: {
          bucket_id: string
          content_type: string
          document_type: string
          file_name: string
          id: string
          is_current: boolean
          object_path: string
          participant_id: string
          replaced_at: string | null
          size_bytes: number
          state_id: string
          storage_deleted_at: string | null
          upload_status: string
          uploaded_at: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          bucket_id: string
          content_type: string
          document_type: string
          file_name: string
          id?: string
          is_current?: boolean
          object_path: string
          participant_id: string
          replaced_at?: string | null
          size_bytes: number
          state_id: string
          storage_deleted_at?: string | null
          upload_status?: string
          uploaded_at?: string
          uploaded_by: string
        }
        Update: {
          bucket_id?: string
          content_type?: string
          document_type?: string
          file_name?: string
          id?: string
          is_current?: boolean
          object_path?: string
          participant_id?: string
          replaced_at?: string | null
          size_bytes?: number
          state_id?: string
          storage_deleted_at?: string | null
          upload_status?: string
          uploaded_at?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "participant_documents_participant_state_fk"
            columns: ["participant_id", "state_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id", "state_id"]
          },
          {
            foreignKeyName: "participant_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      participant_id_card_events: {
        Row: {
          card_id: string
          created_at: string
          edition_id: string
          event_type: Database["public"]["Enums"]["id_card_event_type"]
          id: string
          participant_id: string
          performed_by: string | null
          reason: string | null
          state_id: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string
          edition_id: string
          event_type: Database["public"]["Enums"]["id_card_event_type"]
          id?: string
          participant_id: string
          performed_by?: string | null
          reason?: string | null
          state_id: string
        }
        Update: {
          card_id?: string
          created_at?: string
          edition_id?: string
          event_type?: Database["public"]["Enums"]["id_card_event_type"]
          id?: string
          participant_id?: string
          performed_by?: string | null
          reason?: string | null
          state_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "participant_id_card_events_card_fk"
            columns: ["card_id", "participant_id", "state_id", "edition_id"]
            isOneToOne: false
            referencedRelation: "participant_id_cards"
            referencedColumns: [
              "id",
              "participant_id",
              "state_id",
              "edition_id",
            ]
          },
          {
            foreignKeyName: "participant_id_card_events_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      participant_id_cards: {
        Row: {
          card_number: string
          created_at: string
          edition_id: string
          expires_at: string
          id: string
          invalidated_at: string | null
          invalidated_by: string | null
          invalidation_reason: string | null
          issued_at: string
          issued_by: string
          participant_id: string
          previous_card_id: string | null
          state_id: string
          status: Database["public"]["Enums"]["id_card_status"]
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          card_number: string
          created_at?: string
          edition_id: string
          expires_at: string
          id?: string
          invalidated_at?: string | null
          invalidated_by?: string | null
          invalidation_reason?: string | null
          issued_at?: string
          issued_by: string
          participant_id: string
          previous_card_id?: string | null
          state_id: string
          status?: Database["public"]["Enums"]["id_card_status"]
          updated_at?: string
          version?: number
        }
        Update: {
          card_number?: string
          created_at?: string
          edition_id?: string
          expires_at?: string
          id?: string
          invalidated_at?: string | null
          invalidated_by?: string | null
          invalidation_reason?: string | null
          issued_at?: string
          issued_by?: string
          participant_id?: string
          previous_card_id?: string | null
          state_id?: string
          status?: Database["public"]["Enums"]["id_card_status"]
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "participant_id_cards_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "championship_editions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participant_id_cards_invalidated_by_fkey"
            columns: ["invalidated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participant_id_cards_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participant_id_cards_participant_fk"
            columns: ["participant_id", "state_id", "edition_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id", "state_id", "edition_id"]
          },
          {
            foreignKeyName: "participant_id_cards_previous_fk"
            columns: [
              "previous_card_id",
              "participant_id",
              "state_id",
              "edition_id",
            ]
            isOneToOne: false
            referencedRelation: "participant_id_cards"
            referencedColumns: [
              "id",
              "participant_id",
              "state_id",
              "edition_id",
            ]
          },
          {
            foreignKeyName: "participant_id_cards_state_id_fkey"
            columns: ["state_id"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["id"]
          },
        ]
      }
      participant_measurements: {
        Row: {
          created_at: string
          height_cm: number | null
          participant_id: string
          shirt_size: Database["public"]["Enums"]["shirt_size"] | null
          shoe_size: string | null
          state_id: string
          updated_at: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          height_cm?: number | null
          participant_id: string
          shirt_size?: Database["public"]["Enums"]["shirt_size"] | null
          shoe_size?: string | null
          state_id: string
          updated_at?: string
          weight_kg?: number | null
        }
        Update: {
          created_at?: string
          height_cm?: number | null
          participant_id?: string
          shirt_size?: Database["public"]["Enums"]["shirt_size"] | null
          shoe_size?: string | null
          state_id?: string
          updated_at?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "participant_measurements_state_fk"
            columns: ["participant_id", "state_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id", "state_id"]
          },
        ]
      }
      participant_sport_entries: {
        Row: {
          created_at: string
          created_by: string
          edition_id: string
          event_id: string | null
          id: string
          participant_id: string
          registration_attributes: NonNullable<Json>
          sport_id: string
          state_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          edition_id: string
          event_id?: string | null
          id?: string
          participant_id: string
          registration_attributes?: NonNullable<Json>
          sport_id: string
          state_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          edition_id?: string
          event_id?: string | null
          id?: string
          participant_id?: string
          registration_attributes?: NonNullable<Json>
          sport_id?: string
          state_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "participant_sport_entries_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participant_sport_entries_sport_id_fkey"
            columns: ["sport_id"]
            isOneToOne: false
            referencedRelation: "sports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sport_entry_event_fk"
            columns: ["event_id", "edition_id", "sport_id"]
            isOneToOne: false
            referencedRelation: "championship_events"
            referencedColumns: ["id", "edition_id", "sport_id"]
          },
          {
            foreignKeyName: "sport_entry_participant_fk"
            columns: ["participant_id", "state_id", "edition_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id", "state_id", "edition_id"]
          },
        ]
      }
      participant_sports: {
        Row: {
          created_at: string
          height_cm: number
          jersey_number: number
          participant_id: string
          position: Database["public"]["Enums"]["playing_position"]
          shirt_size: Database["public"]["Enums"]["shirt_size"]
          shoe_size: string
          state_id: string
          updated_at: string
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          height_cm: number
          jersey_number: number
          participant_id: string
          position: Database["public"]["Enums"]["playing_position"]
          shirt_size: Database["public"]["Enums"]["shirt_size"]
          shoe_size: string
          state_id: string
          updated_at?: string
          weight_kg: number
        }
        Update: {
          created_at?: string
          height_cm?: number
          jersey_number?: number
          participant_id?: string
          position?: Database["public"]["Enums"]["playing_position"]
          shirt_size?: Database["public"]["Enums"]["shirt_size"]
          shoe_size?: string
          state_id?: string
          updated_at?: string
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "participant_sports_state_fk"
            columns: ["participant_id", "state_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id", "state_id"]
          },
        ]
      }
      participant_verification_history: {
        Row: {
          created_at: string
          decision: Database["public"]["Enums"]["verification_status"]
          id: string
          participant_id: string
          previous_status: Database["public"]["Enums"]["verification_status"]
          remarks: string | null
          reviewed_at: string
          reviewed_by: string
          state_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision: Database["public"]["Enums"]["verification_status"]
          id?: string
          participant_id: string
          previous_status: Database["public"]["Enums"]["verification_status"]
          remarks?: string | null
          reviewed_at?: string
          reviewed_by: string
          state_id: string
        }
        Update: {
          created_at?: string
          decision?: Database["public"]["Enums"]["verification_status"]
          id?: string
          participant_id?: string
          previous_status?: Database["public"]["Enums"]["verification_status"]
          remarks?: string | null
          reviewed_at?: string
          reviewed_by?: string
          state_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "participant_verification_history_participant_fk"
            columns: ["participant_id", "state_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id", "state_id"]
          },
          {
            foreignKeyName: "participant_verification_history_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      participants: {
        Row: {
          admission_number: string
          biometric_status: Database["public"]["Enums"]["biometric_status"]
          created_at: string
          created_by: string
          date_of_birth: string
          deleted_at: string | null
          deleted_by: string | null
          edition_id: string
          email: string | null
          first_name: string
          gender: Database["public"]["Enums"]["participant_gender"]
          hobbies: string | null
          id: string
          nationality: string
          nickname: string | null
          other_names: string | null
          phone: string | null
          place_of_birth: string
          registration_id: string
          school_id: string
          search_text: string | null
          state_id: string
          surname: string
          updated_at: string
          updated_by: string
          verification_remarks: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
          verified_at: string | null
          verified_by: string | null
          year_admitted: number
        }
        ComputedFields: never
        Insert: {
          admission_number: string
          biometric_status?: Database["public"]["Enums"]["biometric_status"]
          created_at?: string
          created_by: string
          date_of_birth: string
          deleted_at?: string | null
          deleted_by?: string | null
          edition_id: string
          email?: string | null
          first_name: string
          gender: Database["public"]["Enums"]["participant_gender"]
          hobbies?: string | null
          id?: string
          nationality: string
          nickname?: string | null
          other_names?: string | null
          phone?: string | null
          place_of_birth: string
          registration_id: string
          school_id: string
          search_text?: never
          state_id: string
          surname: string
          updated_at?: string
          updated_by: string
          verification_remarks?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verified_at?: string | null
          verified_by?: string | null
          year_admitted: number
        }
        Update: {
          admission_number?: string
          biometric_status?: Database["public"]["Enums"]["biometric_status"]
          created_at?: string
          created_by?: string
          date_of_birth?: string
          deleted_at?: string | null
          deleted_by?: string | null
          edition_id?: string
          email?: string | null
          first_name?: string
          gender?: Database["public"]["Enums"]["participant_gender"]
          hobbies?: string | null
          id?: string
          nationality?: string
          nickname?: string | null
          other_names?: string | null
          phone?: string | null
          place_of_birth?: string
          registration_id?: string
          school_id?: string
          search_text?: never
          state_id?: string
          surname?: string
          updated_at?: string
          updated_by?: string
          verification_remarks?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verified_at?: string | null
          verified_by?: string | null
          year_admitted?: number
        }
        Relationships: [
          {
            foreignKeyName: "participant_school_state_fk"
            columns: ["school_id", "state_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id", "state_id"]
          },
          {
            foreignKeyName: "participants_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participants_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participants_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "championship_editions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participants_state_id_fkey"
            columns: ["state_id"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participants_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participants_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      photo_upload_job_items: {
        Row: {
          client_photo_id: string | null
          content_type: string | null
          created_at: string
          document_id: string | null
          edition_id: string
          error_message: string | null
          expected_current_document_id: string | null
          file_hash: string | null
          file_size: number | null
          id: string
          match_method: Database["public"]["Enums"]["photo_match_method"] | null
          original_filename: string
          participant_id: string | null
          photo_upload_job_id: string
          replace_existing_photo: boolean
          retry_count: number
          retry_of_item_id: string | null
          state_id: string
          status: Database["public"]["Enums"]["photo_upload_item_status"]
          storage_path: string | null
          updated_at: string
          uploaded_at: string | null
        }
        ComputedFields: never
        Insert: {
          client_photo_id?: string | null
          content_type?: string | null
          created_at?: string
          document_id?: string | null
          edition_id: string
          error_message?: string | null
          expected_current_document_id?: string | null
          file_hash?: string | null
          file_size?: number | null
          id?: string
          match_method?:
            | Database["public"]["Enums"]["photo_match_method"]
            | null
          original_filename: string
          participant_id?: string | null
          photo_upload_job_id: string
          replace_existing_photo?: boolean
          retry_count?: number
          retry_of_item_id?: string | null
          state_id: string
          status?: Database["public"]["Enums"]["photo_upload_item_status"]
          storage_path?: string | null
          updated_at?: string
          uploaded_at?: string | null
        }
        Update: {
          client_photo_id?: string | null
          content_type?: string | null
          created_at?: string
          document_id?: string | null
          edition_id?: string
          error_message?: string | null
          expected_current_document_id?: string | null
          file_hash?: string | null
          file_size?: number | null
          id?: string
          match_method?:
            | Database["public"]["Enums"]["photo_match_method"]
            | null
          original_filename?: string
          participant_id?: string | null
          photo_upload_job_id?: string
          replace_existing_photo?: boolean
          retry_count?: number
          retry_of_item_id?: string | null
          state_id?: string
          status?: Database["public"]["Enums"]["photo_upload_item_status"]
          storage_path?: string | null
          updated_at?: string
          uploaded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "photo_items_job_scope_fk"
            columns: ["photo_upload_job_id", "state_id", "edition_id"]
            isOneToOne: false
            referencedRelation: "photo_upload_jobs"
            referencedColumns: ["id", "state_id", "edition_id"]
          },
          {
            foreignKeyName: "photo_items_participant_scope_fk"
            columns: ["participant_id", "state_id", "edition_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id", "state_id", "edition_id"]
          },
          {
            foreignKeyName: "photo_upload_job_items_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "participant_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photo_upload_job_items_expected_current_document_id_fkey"
            columns: ["expected_current_document_id"]
            isOneToOne: false
            referencedRelation: "participant_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photo_upload_job_items_retry_of_item_id_fkey"
            columns: ["retry_of_item_id"]
            isOneToOne: false
            referencedRelation: "photo_upload_job_items"
            referencedColumns: ["id"]
          },
        ]
      }
      photo_upload_jobs: {
        Row: {
          client_request_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          id: string
          import_job_id: string | null
          request_payload: Json | null
          retry_of_job_id: string | null
          started_at: string | null
          state_id: string
          status: Database["public"]["Enums"]["bulk_job_status"]
          total_files: number
          updated_at: string
          upload_method: Database["public"]["Enums"]["photo_upload_method"]
        }
        ComputedFields: never
        Insert: {
          client_request_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by: string
          edition_id: string
          error_message?: string | null
          id?: string
          import_job_id?: string | null
          request_payload?: Json | null
          retry_of_job_id?: string | null
          started_at?: string | null
          state_id: string
          status?: Database["public"]["Enums"]["bulk_job_status"]
          total_files?: number
          updated_at?: string
          upload_method?: Database["public"]["Enums"]["photo_upload_method"]
        }
        Update: {
          client_request_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          edition_id?: string
          error_message?: string | null
          id?: string
          import_job_id?: string | null
          request_payload?: Json | null
          retry_of_job_id?: string | null
          started_at?: string | null
          state_id?: string
          status?: Database["public"]["Enums"]["bulk_job_status"]
          total_files?: number
          updated_at?: string
          upload_method?: Database["public"]["Enums"]["photo_upload_method"]
        }
        Relationships: [
          {
            foreignKeyName: "photo_jobs_import_scope_fk"
            columns: ["import_job_id", "state_id", "edition_id"]
            isOneToOne: false
            referencedRelation: "import_jobs"
            referencedColumns: ["id", "state_id", "edition_id"]
          },
          {
            foreignKeyName: "photo_upload_jobs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photo_upload_jobs_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "championship_editions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photo_upload_jobs_retry_of_job_id_fkey"
            columns: ["retry_of_job_id"]
            isOneToOne: false
            referencedRelation: "photo_upload_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photo_upload_jobs_state_id_fkey"
            columns: ["state_id"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id: string
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      schools: {
        Row: {
          address: string
          contact_person: string | null
          created_at: string
          created_by: string
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          id: string
          lga: string
          name: string
          phone: string | null
          principal_name: string | null
          school_code: string
          school_type: Database["public"]["Enums"]["school_type"]
          state_id: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          address: string
          contact_person?: string | null
          created_at?: string
          created_by: string
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          id?: string
          lga: string
          name: string
          phone?: string | null
          principal_name?: string | null
          school_code: string
          school_type?: Database["public"]["Enums"]["school_type"]
          state_id: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          address?: string
          contact_person?: string | null
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          id?: string
          lga?: string
          name?: string
          phone?: string | null
          principal_name?: string | null
          school_code?: string
          school_type?: Database["public"]["Enums"]["school_type"]
          state_id?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "schools_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schools_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schools_state_id_fkey"
            columns: ["state_id"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schools_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sports: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          registration_fields: NonNullable<Json>
          sport_format: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          registration_fields?: NonNullable<Json>
          sport_format?: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          registration_fields?: NonNullable<Json>
          sport_format?: string
          updated_at?: string
        }
        Relationships: []
      }
      states: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          is_fct: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_fct?: boolean
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_fct?: boolean
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      abandon_bulk_photo_item: { Args: { p_item_id: string }; Returns: Json }
      accept_administrator_invitation: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      admin_create_championship_event: {
        Args: {
          p_age_category: string
          p_discipline: string
          p_edition_id: string
          p_event_code: string
          p_gender_category: string
          p_name: string
          p_registration_fields: Json
          p_sport_id: string
        }
        Returns: {
          age_category: string | null
          created_at: string
          discipline: string | null
          edition_id: string
          event_code: string
          gender_category: string
          id: string
          is_active: boolean
          name: string
          registration_fields: NonNullable<Json>
          sport_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "championship_events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_create_sport: {
        Args: {
          p_code: string
          p_description: string
          p_name: string
          p_registration_fields: Json
          p_sport_format: string
        }
        Returns: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          registration_fields: NonNullable<Json>
          sport_format: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "sports"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_update_championship_event: {
        Args: {
          p_age_category: string
          p_discipline: string
          p_event_code: string
          p_event_id: string
          p_gender_category: string
          p_is_active: boolean
          p_name: string
          p_registration_fields: Json
        }
        Returns: {
          age_category: string | null
          created_at: string
          discipline: string | null
          edition_id: string
          event_code: string
          gender_category: string
          id: string
          is_active: boolean
          name: string
          registration_fields: NonNullable<Json>
          sport_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "championship_events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_update_sport: {
        Args: {
          p_code: string
          p_description: string
          p_is_active: boolean
          p_name: string
          p_registration_fields: Json
          p_sport_format: string
          p_sport_id: string
        }
        Returns: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          registration_fields: NonNullable<Json>
          sport_format: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "sports"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      archive_participant: {
        Args: { p_participant_id: string }
        Returns: string
      }
      begin_import_validation: {
        Args: { p_input_hash: string; p_job_id: string; p_total_rows: number }
        Returns: {
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          file_name: string
          file_path: string | null
          id: string
          started_at: string | null
          state_id: string
          status: Database["public"]["Enums"]["bulk_job_status"]
          total_rows: number
          updated_at: string
          validation_completed_at: string | null
          validation_input_hash: string | null
          validation_run_id: string | null
          validation_started_at: string | null
          validation_summary: Json | null
        }
        SetofOptions: {
          from: "*"
          to: "import_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_export_job: {
        Args: { p_job_id: string }
        Returns: {
          client_request_id: string
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          expires_at: string | null
          file_format: Database["public"]["Enums"]["export_file_format"]
          file_name: string | null
          file_size_bytes: number | null
          filters: NonNullable<Json>
          generation_options: NonNullable<Json>
          generation_token: string | null
          id: string
          report_type: Database["public"]["Enums"]["export_report_type"]
          started_at: string | null
          state_id: string | null
          status: Database["public"]["Enums"]["export_job_status"]
          storage_deleted_at: string | null
          storage_path: string | null
          total_records: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "export_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_import_job: {
        Args: { p_job_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          file_name: string
          file_path: string | null
          id: string
          started_at: string | null
          state_id: string
          status: Database["public"]["Enums"]["bulk_job_status"]
          total_rows: number
          updated_at: string
          validation_completed_at: string | null
          validation_input_hash: string | null
          validation_run_id: string | null
          validation_started_at: string | null
          validation_summary: Json | null
        }
        SetofOptions: {
          from: "*"
          to: "import_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_photo_upload_job: {
        Args: { p_job_id: string }
        Returns: {
          client_request_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          id: string
          import_job_id: string | null
          request_payload: Json | null
          retry_of_job_id: string | null
          started_at: string | null
          state_id: string
          status: Database["public"]["Enums"]["bulk_job_status"]
          total_files: number
          updated_at: string
          upload_method: Database["public"]["Enums"]["photo_upload_method"]
        }
        SetofOptions: {
          from: "*"
          to: "photo_upload_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      change_administrator_account_status: {
        Args: {
          p_active: boolean
          p_expected_assignment_version: number
          p_expected_status_version: number
          p_reason: string
          p_request_id: string
          p_user_id: string
        }
        Returns: Json
      }
      change_administrator_assignment: {
        Args: {
          p_expected_version: number
          p_new_role: Database["public"]["Enums"]["admin_role"]
          p_new_state_id: string
          p_reason: string
          p_request_id: string
          p_user_id: string
        }
        Returns: Json
      }
      check_bulk_participant_duplicates: {
        Args: { p_candidates: Json; p_edition_id: string; p_state_id: string }
        Returns: Json
      }
      claim_export_job: {
        Args: { p_actor_id: string; p_job_id: string; p_options: Json }
        Returns: {
          client_request_id: string
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          expires_at: string | null
          file_format: Database["public"]["Enums"]["export_file_format"]
          file_name: string | null
          file_size_bytes: number | null
          filters: NonNullable<Json>
          generation_options: NonNullable<Json>
          generation_token: string | null
          id: string
          report_type: Database["public"]["Enums"]["export_report_type"]
          started_at: string | null
          state_id: string | null
          status: Database["public"]["Enums"]["export_job_status"]
          storage_deleted_at: string | null
          storage_path: string | null
          total_records: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "export_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cleanup_id_card_verification_rate_limits: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      complete_administrator_invitation: {
        Args: {
          p_actor_id: string
          p_auth_user_id: string
          p_invitation_id: string
        }
        Returns: Json
      }
      complete_bulk_photo_upload_job: {
        Args: { p_job_id: string }
        Returns: Json
      }
      complete_export_job: {
        Args: {
          p_actor_id: string
          p_file_name: string
          p_file_size: number
          p_generation_token: string
          p_job_id: string
          p_storage_path: string
          p_total_records: number
        }
        Returns: {
          client_request_id: string
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          expires_at: string | null
          file_format: Database["public"]["Enums"]["export_file_format"]
          file_name: string | null
          file_size_bytes: number | null
          filters: NonNullable<Json>
          generation_options: NonNullable<Json>
          generation_token: string | null
          id: string
          report_type: Database["public"]["Enums"]["export_report_type"]
          started_at: string | null
          state_id: string | null
          status: Database["public"]["Enums"]["export_job_status"]
          storage_deleted_at: string | null
          storage_path: string | null
          total_records: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "export_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      complete_import_validation: {
        Args: { p_job_id: string; p_validation_run_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          file_name: string
          file_path: string | null
          id: string
          started_at: string | null
          state_id: string
          status: Database["public"]["Enums"]["bulk_job_status"]
          total_rows: number
          updated_at: string
          validation_completed_at: string | null
          validation_input_hash: string | null
          validation_run_id: string | null
          validation_started_at: string | null
          validation_summary: Json | null
        }
        SetofOptions: {
          from: "*"
          to: "import_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      consume_id_card_verification_rate_limit: {
        Args: { p_client_key: string }
        Returns: Json
      }
      create_and_begin_import_validation: {
        Args: {
          p_edition_id: string
          p_file_name: string
          p_input_hash: string
          p_state_id: string
          p_total_rows: number
        }
        Returns: {
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          file_name: string
          file_path: string | null
          id: string
          started_at: string | null
          state_id: string
          status: Database["public"]["Enums"]["bulk_job_status"]
          total_rows: number
          updated_at: string
          validation_completed_at: string | null
          validation_input_hash: string | null
          validation_run_id: string | null
          validation_started_at: string | null
          validation_summary: Json | null
        }
        SetofOptions: {
          from: "*"
          to: "import_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_championship_edition: {
        Args: { p_name: string; p_year: number }
        Returns: Json
      }
      create_export_job: {
        Args: {
          p_edition_id: string
          p_file_format: Database["public"]["Enums"]["export_file_format"]
          p_filters?: Json
          p_report_type: Database["public"]["Enums"]["export_report_type"]
          p_request_id: string
          p_state_id: string
        }
        Returns: {
          client_request_id: string
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          expires_at: string | null
          file_format: Database["public"]["Enums"]["export_file_format"]
          file_name: string | null
          file_size_bytes: number | null
          filters: NonNullable<Json>
          generation_options: NonNullable<Json>
          generation_token: string | null
          id: string
          report_type: Database["public"]["Enums"]["export_report_type"]
          started_at: string | null
          state_id: string | null
          status: Database["public"]["Enums"]["export_job_status"]
          storage_deleted_at: string | null
          storage_path: string | null
          total_records: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "export_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_import_job: {
        Args: { p_edition_id: string; p_file_name: string; p_state_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          file_name: string
          file_path: string | null
          id: string
          started_at: string | null
          state_id: string
          status: Database["public"]["Enums"]["bulk_job_status"]
          total_rows: number
          updated_at: string
          validation_completed_at: string | null
          validation_input_hash: string | null
          validation_run_id: string | null
          validation_started_at: string | null
          validation_summary: Json | null
        }
        SetofOptions: {
          from: "*"
          to: "import_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_photo_retry_job: {
        Args: { p_source_job_id: string }
        Returns: Json
      }
      create_photo_upload_job: {
        Args: {
          p_edition_id: string
          p_import_job_id?: string
          p_state_id: string
          p_upload_method: Database["public"]["Enums"]["photo_upload_method"]
        }
        Returns: {
          client_request_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          id: string
          import_job_id: string | null
          request_payload: Json | null
          retry_of_job_id: string | null
          started_at: string | null
          state_id: string
          status: Database["public"]["Enums"]["bulk_job_status"]
          total_files: number
          updated_at: string
          upload_method: Database["public"]["Enums"]["photo_upload_method"]
        }
        SetofOptions: {
          from: "*"
          to: "photo_upload_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      execute_bulk_participant_registration: {
        Args: {
          p_actor_id: string
          p_input_hash: string
          p_job_id: string
          p_rows: Json
          p_validation_run_id: string
        }
        Returns: Json
      }
      expire_export_jobs: { Args: Record<PropertyKey, never>; Returns: number }
      expire_participant_id_cards: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fail_administrator_invitation: {
        Args: {
          p_actor_id: string
          p_auth_user_id?: string
          p_error_code: string
          p_invitation_id: string
        }
        Returns: undefined
      }
      fail_bulk_photo_upload_item: {
        Args: { p_actor_id: string; p_item_id: string }
        Returns: undefined
      }
      fail_export_job: {
        Args: {
          p_actor_id: string
          p_generation_token: string
          p_job_id: string
        }
        Returns: undefined
      }
      fail_import_validation: {
        Args: {
          p_job_id: string
          p_reason_code: string
          p_validation_run_id: string
        }
        Returns: {
          completed_at: string | null
          created_at: string
          created_by: string
          edition_id: string
          error_message: string | null
          file_name: string
          file_path: string | null
          id: string
          started_at: string | null
          state_id: string
          status: Database["public"]["Enums"]["bulk_job_status"]
          total_rows: number
          updated_at: string
          validation_completed_at: string | null
          validation_input_hash: string | null
          validation_run_id: string | null
          validation_started_at: string | null
          validation_summary: Json | null
        }
        SetofOptions: {
          from: "*"
          to: "import_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fail_participant_document_upload: {
        Args: { p_document_id: string }
        Returns: undefined
      }
      fail_participant_document_upload_internal: {
        Args: { p_document_id: string }
        Returns: undefined
      }
      finalize_bulk_photo_upload_item: {
        Args: { p_actor_id: string; p_item_id: string; p_verified_hash: string }
        Returns: string
      }
      finalize_participant_document_upload: {
        Args: { p_document_id: string; p_expected_current_document_id?: string }
        Returns: undefined
      }
      finalize_participant_document_upload_internal: {
        Args: { p_document_id: string; p_expected_current_document_id?: string }
        Returns: undefined
      }
      get_administrator_account_status: {
        Args: { p_user_id: string }
        Returns: Json
      }
      get_administrator_activity: {
        Args: {
          p_activity_type?: string
          p_page?: number
          p_page_size?: number
          p_search?: string
        }
        Returns: Json
      }
      get_administrator_assignment: {
        Args: { p_user_id: string }
        Returns: Json
      }
      get_administrator_assignment_history: {
        Args: { p_user_id: string }
        Returns: Json
      }
      get_administrator_directory: {
        Args: {
          p_page?: number
          p_page_size?: number
          p_role?: string
          p_search?: string
          p_state?: string
          p_status?: string
        }
        Returns: Json
      }
      get_administrator_management_access: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_administrator_status_history: {
        Args: { p_user_id: string }
        Returns: Json
      }
      get_administrator_target_access: {
        Args: { p_target_user_id: string }
        Returns: Json
      }
      get_audit_event_details: {
        Args: { p_id: string; p_source: string }
        Returns: Json
      }
      get_audit_export_snapshot: {
        Args: {
          p_actor_id?: string
          p_from?: string
          p_module?: string
          p_outcome?: string
          p_search?: string
          p_severity?: string
          p_state_id?: string
          p_to?: string
        }
        Returns: Json
      }
      get_audit_logs: {
        Args: {
          p_actor_id?: string
          p_from?: string
          p_module?: string
          p_outcome?: string
          p_page?: number
          p_page_size?: number
          p_search?: string
          p_severity?: string
          p_state_id?: string
          p_to?: string
        }
        Returns: Json
      }
      get_branding_assets: { Args: Record<PropertyKey, never>; Returns: Json }
      get_branding_settings: { Args: Record<PropertyKey, never>; Returns: Json }
      get_championship_settings: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_dashboard_analytics: {
        Args: { p_edition_id?: string; p_state_id?: string }
        Returns: Json
      }
      get_dashboard_compliance_analytics: {
        Args: { p_edition_id: string; p_state_id?: string }
        Returns: Json
      }
      get_dashboard_filter_options: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_dashboard_operational_activity: {
        Args: { p_edition_id: string; p_state_id?: string }
        Returns: Json
      }
      get_dashboard_overview: {
        Args: { p_edition_id: string; p_state_id?: string }
        Returns: Json
      }
      get_dashboard_participation_breakdowns: {
        Args: { p_edition_id: string; p_state_id?: string }
        Returns: Json
      }
      get_dashboard_registration_trends: {
        Args: {
          p_days?: number
          p_edition_id: string
          p_granularity?: string
          p_state_id?: string
        }
        Returns: Json
      }
      get_dashboard_statistics: {
        Args: { p_edition_id: string; p_state_id?: string }
        Returns: Json
      }
      get_document_management_participants: {
        Args: {
          p_document_filter?: string
          p_page?: number
          p_page_size?: number
          p_search?: string
          p_state_code?: string
        }
        Returns: {
          exemption_evidence_count: number
          first_name: string
          other_names: string
          participant_id: string
          passport_photo_document_id: string
          registration_id: string
          school_name: string
          signed_form_document_id: string
          state_code: string
          state_id: string
          state_name: string
          surname: string
          total_count: number
          verification_status: string
        }[]
      }
      get_document_management_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          exemption_evidence_participants: number
          missing_signed_form_participants: number
          signed_form_participants: number
          total_participants: number
        }[]
      }
      get_edition_eligibility_settings: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_general_platform_settings: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_id_card_credential: {
        Args: { p_actor_id: string; p_card_id: string }
        Returns: {
          card_id: string
          encrypted_token: string
          key_version: number
          token_hash: string
        }[]
      }
      get_id_card_dashboard: {
        Args: {
          p_edition_id?: string
          p_page?: number
          p_page_size?: number
          p_search?: string
          p_state_id?: string
          p_status?: string
        }
        Returns: Json
      }
      get_id_card_dashboard_options: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_id_card_eligibility: {
        Args: { p_participant_id: string }
        Returns: Json
      }
      get_import_job_progress: { Args: { p_job_id: string }; Returns: Json }
      get_my_administrator_preferences: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_my_administrator_profile: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_my_administrator_profile_history: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_participant_document_history: {
        Args: {
          p_page?: number
          p_page_size?: number
          p_participant_id?: string
        }
        Returns: {
          content_type: string
          document_id: string
          document_type: string
          file_name: string
          is_current: boolean
          participant_id: string
          registration_id: string
          replaced_at: string
          size_bytes: number
          storage_deleted_at: string
          total_count: number
          uploaded_at: string
          uploaded_by_name: string
        }[]
      }
      get_participant_id_card_lifecycle: {
        Args: { p_participant_id: string }
        Returns: Json
      }
      get_participant_nin_last4: {
        Args: { p_participant_id: string }
        Returns: string
      }
      get_participant_verification_readiness: {
        Args: { p_participant_id: string }
        Returns: Json
      }
      get_photo_upload_job_progress: {
        Args: { p_job_id: string }
        Returns: Json
      }
      get_settings_change_history: {
        Args: { p_category?: string; p_page?: number; p_page_size?: number }
        Returns: Json
      }
      issue_participant_id_card: {
        Args: {
          p_actor_id: string
          p_card_id: string
          p_encrypted_token: string
          p_key_version: number
          p_participant_id: string
          p_request_id: string
          p_token_hash: string
        }
        Returns: Json
      }
      mark_participant_document_storage_deleted: {
        Args: { p_document_id: string }
        Returns: undefined
      }
      mark_participant_document_storage_deleted_internal: {
        Args: { p_document_id: string }
        Returns: undefined
      }
      prepare_bulk_photo_upload_job: {
        Args: {
          p_edition_id: string
          p_import_job_id: string
          p_items: Json
          p_state_id: string
          p_upload_method: Database["public"]["Enums"]["photo_upload_method"]
        }
        Returns: Json
      }
      prepare_bulk_photo_upload_job_idempotent: {
        Args: {
          p_edition_id: string
          p_import_job_id: string
          p_items: Json
          p_request_id: string
          p_state_id: string
          p_upload_method: Database["public"]["Enums"]["photo_upload_method"]
        }
        Returns: Json
      }
      publish_branding_asset: {
        Args: {
          p_asset_type: string
          p_expected_version: number
          p_object_path: string
          p_request_id: string
        }
        Returns: Json
      }
      record_backend_audit_event: {
        Args: {
          p_action: string
          p_actor_user_id: string
          p_changed_fields?: string[]
          p_event_id: string
          p_metadata?: Json
          p_module: Database["public"]["Enums"]["audit_module"]
          p_outcome: Database["public"]["Enums"]["audit_outcome"]
          p_request_id?: string
          p_resource_id?: string
          p_resource_type: string
          p_severity: Database["public"]["Enums"]["audit_severity"]
          p_state_id?: string
        }
        Returns: Json
      }
      record_bulk_photo_retry: { Args: { p_item_id: string }; Returns: number }
      record_export_download: {
        Args: { p_actor_id: string; p_job_id: string }
        Returns: undefined
      }
      record_id_card_print_request: {
        Args: { p_actor_id: string; p_card_id: string; p_format: string }
        Returns: string
      }
      record_participant_thumbprint_capture: {
        Args: {
          p_capture_source: string
          p_capture_status: string
          p_device_id?: string
          p_participant_id: string
          p_quality?: number
          p_thumb_position: string
        }
        Returns: {
          out_biometric_status: Database["public"]["Enums"]["biometric_status"]
          out_capture_id: string
          out_enrollment_id: string
        }[]
      }
      recover_stale_export_jobs: {
        Args: { p_actor_id: string }
        Returns: number
      }
      register_participant: {
        Args: {
          p_edition_id: string
          p_personal: Json
          p_school_id: string
          p_sports: Json
          p_state_id: string
        }
        Returns: {
          admission_number: string
          biometric_status: Database["public"]["Enums"]["biometric_status"]
          created_at: string
          created_by: string
          date_of_birth: string
          deleted_at: string | null
          deleted_by: string | null
          edition_id: string
          email: string | null
          first_name: string
          gender: Database["public"]["Enums"]["participant_gender"]
          hobbies: string | null
          id: string
          nationality: string
          nickname: string | null
          other_names: string | null
          phone: string | null
          place_of_birth: string
          registration_id: string
          school_id: string
          search_text: string | null
          state_id: string
          surname: string
          updated_at: string
          updated_by: string
          verification_remarks: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
          verified_at: string | null
          verified_by: string | null
          year_admitted: number
        }
        SetofOptions: {
          from: "*"
          to: "participants"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      register_school: {
        Args: {
          p_address: string
          p_contact_person?: string
          p_email?: string
          p_lga: string
          p_name: string
          p_phone?: string
          p_principal_name?: string
          p_school_type: Database["public"]["Enums"]["school_type"]
          p_state_id: string
        }
        Returns: {
          address: string
          contact_person: string | null
          created_at: string
          created_by: string
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          id: string
          lga: string
          name: string
          phone: string | null
          principal_name: string | null
          school_code: string
          school_type: Database["public"]["Enums"]["school_type"]
          state_id: string
          updated_at: string
          updated_by: string
        }
        SetofOptions: {
          from: "*"
          to: "schools"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reissue_participant_id_card: {
        Args: {
          p_actor_id: string
          p_encrypted_token: string
          p_key_version: number
          p_new_card_id: string
          p_previous_card_id: string
          p_reason: string
          p_request_id: string
          p_token_hash: string
        }
        Returns: Json
      }
      request_participant_biometric_exemption: {
        Args: {
          p_description: string
          p_evidence_document_id: string
          p_participant_id: string
          p_reason: string
        }
        Returns: {
          biometric_status: Database["public"]["Enums"]["biometric_status"]
          exemption_id: string
          exemption_status: string
        }[]
      }
      reserve_administrator_invitation: {
        Args: {
          p_email: string
          p_full_name: string
          p_request_id: string
          p_role: Database["public"]["Enums"]["admin_role"]
          p_state_id: string
        }
        Returns: Json
      }
      reserve_bulk_photo_upload_item: {
        Args: { p_file_hash: string; p_file_size: number; p_item_id: string }
        Returns: Json
      }
      reserve_participant_document_upload: {
        Args: {
          p_content_type: string
          p_document_type: string
          p_file_name: string
          p_participant_id: string
          p_size_bytes: number
        }
        Returns: {
          bucket_id: string
          document_id: string
          object_path: string
        }[]
      }
      review_participant_biometric_exemption: {
        Args: {
          p_decision: string
          p_exemption_id: string
          p_review_remarks: string
        }
        Returns: {
          biometric_status: Database["public"]["Enums"]["biometric_status"]
          exemption_id: string
          exemption_status: string
        }[]
      }
      review_participant_verification: {
        Args: {
          p_decision: string
          p_participant_id: string
          p_review_remarks?: string
        }
        Returns: {
          history_id: string
          participant_id: string
          previous_status: Database["public"]["Enums"]["verification_status"]
          verification_status: Database["public"]["Enums"]["verification_status"]
          verified_at: string
          verified_by: string
        }[]
      }
      revoke_participant_id_card: {
        Args: { p_actor_id: string; p_card_id: string; p_reason: string }
        Returns: {
          card_number: string
          created_at: string
          edition_id: string
          expires_at: string
          id: string
          invalidated_at: string | null
          invalidated_by: string | null
          invalidation_reason: string | null
          issued_at: string
          issued_by: string
          participant_id: string
          previous_card_id: string | null
          state_id: string
          status: Database["public"]["Enums"]["id_card_status"]
          updated_at: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "participant_id_cards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_import_validation_rows: {
        Args: { p_job_id: string; p_rows: Json; p_validation_run_id: string }
        Returns: number
      }
      skip_bulk_photo_upload_item: {
        Args: { p_item_id: string }
        Returns: undefined
      }
      update_branding_settings: {
        Args: {
          p_expected_version: number
          p_request_id: string
          p_settings: Json
        }
        Returns: Json
      }
      update_championship_edition: {
        Args: {
          p_edition_id: string
          p_expected_version: number
          p_make_current: boolean
          p_name: string
          p_registration_closes_at: string
          p_registration_enabled: boolean
          p_registration_opens_at: string
          p_status: Database["public"]["Enums"]["championship_status"]
        }
        Returns: Json
      }
      update_edition_eligibility_settings: {
        Args: {
          p_edition_id: string
          p_expected_version: number
          p_maximum_age: number
          p_minimum_age: number
          p_reference_date: string
          p_request_id: string
        }
        Returns: Json
      }
      update_general_platform_settings: {
        Args: {
          p_expected_version: number
          p_request_id: string
          p_settings: Json
        }
        Returns: Json
      }
      update_my_administrator_preferences: {
        Args: {
          p_expected_version: number
          p_request_id: string
          p_sidebar_collapsed: boolean
          p_table_page_size: number
          p_theme: string
        }
        Returns: Json
      }
      update_my_administrator_profile: {
        Args: {
          p_expected_full_name: string
          p_full_name: string
          p_request_id: string
        }
        Returns: Json
      }
      update_participant: {
        Args: {
          p_participant_id: string
          p_personal: Json
          p_school_id: string
          p_sports: Json
        }
        Returns: {
          admission_number: string
          biometric_status: Database["public"]["Enums"]["biometric_status"]
          created_at: string
          created_by: string
          date_of_birth: string
          deleted_at: string | null
          deleted_by: string | null
          edition_id: string
          email: string | null
          first_name: string
          gender: Database["public"]["Enums"]["participant_gender"]
          hobbies: string | null
          id: string
          nationality: string
          nickname: string | null
          other_names: string | null
          phone: string | null
          place_of_birth: string
          registration_id: string
          school_id: string
          search_text: string | null
          state_id: string
          surname: string
          updated_at: string
          updated_by: string
          verification_remarks: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
          verified_at: string | null
          verified_by: string | null
          year_admitted: number
        }
        SetofOptions: {
          from: "*"
          to: "participants"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      verify_id_card_credential: {
        Args: { p_token_hash: string }
        Returns: boolean
      }
    }
    Enums: {
      admin_role: "SUPER_ADMIN" | "NATIONAL_ADMIN" | "STATE_ADMIN"
      administrator_activity_type:
        | "INVITATION_CREATED"
        | "INVITATION_STATUS_CHANGED"
        | "ACCOUNT_CREATED"
        | "ROLE_CHANGED"
        | "STATE_REASSIGNED"
        | "ACCOUNT_ACTIVATED"
        | "ACCOUNT_DEACTIVATED"
        | "PROFILE_UPDATED"
      administrator_invitation_status:
        | "PENDING"
        | "SENT"
        | "ACCEPTED"
        | "FAILED"
        | "EXPIRED"
        | "CANCELLED"
      audit_module:
        | "PARTICIPANTS"
        | "SCHOOLS"
        | "STATES"
        | "SPORTS"
        | "CHAMPIONSHIP_EVENTS"
        | "BIOMETRICS"
        | "VERIFICATION"
        | "DOCUMENTS"
        | "PHOTOS"
        | "IMPORTS"
        | "EXPORTS"
        | "ID_CARDS"
        | "ADMINISTRATORS"
        | "AUTHENTICATION"
        | "SETTINGS"
        | "PROFILE"
        | "SYSTEM"
      audit_outcome: "SUCCESS" | "FAILURE" | "DENIED"
      audit_severity: "INFO" | "WARNING" | "CRITICAL"
      biometric_status:
        | "NOT_ENROLLED"
        | "PARTIALLY_ENROLLED"
        | "ENROLLED"
        | "CAPTURE_FAILED"
        | "REVIEW_REQUIRED"
        | "EXEMPTION_PENDING"
        | "EXEMPTED"
      bulk_job_status:
        | "DRAFT"
        | "VALIDATING"
        | "READY"
        | "PROCESSING"
        | "COMPLETED"
        | "PARTIALLY_COMPLETED"
        | "FAILED"
        | "CANCELLED"
      championship_status:
        | "DRAFT"
        | "REGISTRATION_OPEN"
        | "REGISTRATION_CLOSED"
        | "COMPLETED"
        | "ARCHIVED"
      export_file_format: "XLSX" | "CSV" | "PDF"
      export_job_status:
        | "PENDING"
        | "PROCESSING"
        | "COMPLETED"
        | "FAILED"
        | "CANCELLED"
        | "EXPIRED"
      export_report_type:
        | "PARTICIPANTS"
        | "SCHOOLS"
        | "STATES"
        | "SPORTS"
        | "VERIFICATION"
        | "BIOMETRIC_COMPLIANCE"
        | "DOCUMENT_COMPLIANCE"
        | "NATIONAL_SUMMARY"
      id_card_event_type:
        | "ISSUED"
        | "REVOKED"
        | "SUPERSEDED"
        | "EXPIRED"
        | "PRINT_REQUESTED"
      id_card_status: "ACTIVE" | "REVOKED" | "SUPERSEDED" | "EXPIRED"
      import_row_status:
        | "PENDING"
        | "VALID"
        | "INVALID"
        | "DUPLICATE"
        | "IMPORTED"
        | "FAILED"
        | "SKIPPED"
      participant_gender: "MALE" | "FEMALE"
      photo_match_method: "REGISTRATION_ID" | "EXCEL_FILENAME" | "MANUAL"
      photo_upload_item_status:
        | "PENDING"
        | "MATCHED"
        | "UNMATCHED"
        | "INVALID"
        | "UPLOADING"
        | "UPLOADED"
        | "FAILED"
        | "SKIPPED"
      photo_upload_method: "MULTIPLE_FILES" | "FOLDER" | "ZIP"
      playing_position: "GOALKEEPER" | "DEFENDER" | "MIDFIELDER" | "FORWARD"
      school_type: "PUBLIC" | "PRIVATE"
      shirt_size: "XS" | "S" | "M" | "L" | "XL" | "XXL"
      verification_status:
        | "PENDING"
        | "VERIFIED"
        | "REJECTED"
        | "CORRECTION_REQUIRED"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      admin_role: ["SUPER_ADMIN", "NATIONAL_ADMIN", "STATE_ADMIN"],
      administrator_activity_type: [
        "INVITATION_CREATED",
        "INVITATION_STATUS_CHANGED",
        "ACCOUNT_CREATED",
        "ROLE_CHANGED",
        "STATE_REASSIGNED",
        "ACCOUNT_ACTIVATED",
        "ACCOUNT_DEACTIVATED",
        "PROFILE_UPDATED",
      ],
      administrator_invitation_status: [
        "PENDING",
        "SENT",
        "ACCEPTED",
        "FAILED",
        "EXPIRED",
        "CANCELLED",
      ],
      audit_module: [
        "PARTICIPANTS",
        "SCHOOLS",
        "STATES",
        "SPORTS",
        "CHAMPIONSHIP_EVENTS",
        "BIOMETRICS",
        "VERIFICATION",
        "DOCUMENTS",
        "PHOTOS",
        "IMPORTS",
        "EXPORTS",
        "ID_CARDS",
        "ADMINISTRATORS",
        "AUTHENTICATION",
        "SETTINGS",
        "PROFILE",
        "SYSTEM",
      ],
      audit_outcome: ["SUCCESS", "FAILURE", "DENIED"],
      audit_severity: ["INFO", "WARNING", "CRITICAL"],
      biometric_status: [
        "NOT_ENROLLED",
        "PARTIALLY_ENROLLED",
        "ENROLLED",
        "CAPTURE_FAILED",
        "REVIEW_REQUIRED",
        "EXEMPTION_PENDING",
        "EXEMPTED",
      ],
      bulk_job_status: [
        "DRAFT",
        "VALIDATING",
        "READY",
        "PROCESSING",
        "COMPLETED",
        "PARTIALLY_COMPLETED",
        "FAILED",
        "CANCELLED",
      ],
      championship_status: [
        "DRAFT",
        "REGISTRATION_OPEN",
        "REGISTRATION_CLOSED",
        "COMPLETED",
        "ARCHIVED",
      ],
      export_file_format: ["XLSX", "CSV", "PDF"],
      export_job_status: [
        "PENDING",
        "PROCESSING",
        "COMPLETED",
        "FAILED",
        "CANCELLED",
        "EXPIRED",
      ],
      export_report_type: [
        "PARTICIPANTS",
        "SCHOOLS",
        "STATES",
        "SPORTS",
        "VERIFICATION",
        "BIOMETRIC_COMPLIANCE",
        "DOCUMENT_COMPLIANCE",
        "NATIONAL_SUMMARY",
      ],
      id_card_event_type: [
        "ISSUED",
        "REVOKED",
        "SUPERSEDED",
        "EXPIRED",
        "PRINT_REQUESTED",
      ],
      id_card_status: ["ACTIVE", "REVOKED", "SUPERSEDED", "EXPIRED"],
      import_row_status: [
        "PENDING",
        "VALID",
        "INVALID",
        "DUPLICATE",
        "IMPORTED",
        "FAILED",
        "SKIPPED",
      ],
      participant_gender: ["MALE", "FEMALE"],
      photo_match_method: ["REGISTRATION_ID", "EXCEL_FILENAME", "MANUAL"],
      photo_upload_item_status: [
        "PENDING",
        "MATCHED",
        "UNMATCHED",
        "INVALID",
        "UPLOADING",
        "UPLOADED",
        "FAILED",
        "SKIPPED",
      ],
      photo_upload_method: ["MULTIPLE_FILES", "FOLDER", "ZIP"],
      playing_position: ["GOALKEEPER", "DEFENDER", "MIDFIELDER", "FORWARD"],
      school_type: ["PUBLIC", "PRIVATE"],
      shirt_size: ["XS", "S", "M", "L", "XL", "XXL"],
      verification_status: [
        "PENDING",
        "VERIFIED",
        "REJECTED",
        "CORRECTION_REQUIRED",
      ],
    },
  },
} as const
