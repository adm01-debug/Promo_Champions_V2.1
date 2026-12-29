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
    PostgrestVersion: "14.18"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      _internal_secrets: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      ab_tests: {
        Row: {
          cadence_ab_test_id: string | null
          created_at: string | null
          decided_at: string | null
          decided_by: string | null
          decision: string | null
          experiment_id: string | null
          hypothesis: string | null
          id: string
          learnings: string | null
          primary_metric: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cadence_ab_test_id?: string | null
          created_at?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision?: string | null
          experiment_id?: string | null
          hypothesis?: string | null
          id?: string
          learnings?: string | null
          primary_metric?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          cadence_ab_test_id?: string | null
          created_at?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision?: string | null
          experiment_id?: string | null
          hypothesis?: string | null
          id?: string
          learnings?: string | null
          primary_metric?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ab_tests_cadence_ab_test_id_fkey"
            columns: ["cadence_ab_test_id"]
            isOneToOne: false
            referencedRelation: "cadence_ab_tests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ab_tests_experiment_id_fkey"
            columns: ["experiment_id"]
            isOneToOne: false
            referencedRelation: "experiments"
            referencedColumns: ["id"]
          },
        ]
      }
      access_denied_logs: {
        Row: {
          attempted_path: string
          created_at: string
          id: string
          ip_address: string | null
          required_role: string | null
          user_agent: string | null
          user_email: string | null
          user_id: string
          user_role: string | null
        }
        ComputedFields: never
        Insert: {
          attempted_path: string
          created_at?: string
          id?: string
          ip_address?: string | null
          required_role?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id: string
          user_role?: string | null
        }
        Update: {
          attempted_path?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          required_role?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string
          user_role?: string | null
        }
        Relationships: []
      }
      account_activities: {
        Row: {
          account_id: string
          activity_type: string
          contact_id: string | null
          created_at: string
          description: string | null
          id: string
          metadata: Json | null
          occurred_at: string
          salesperson_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          activity_type: string
          contact_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          occurred_at?: string
          salesperson_id?: string | null
          title: string
        }
        Update: {
          account_id?: string
          activity_type?: string
          contact_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          occurred_at?: string
          salesperson_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_activities_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_activities_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "account_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      account_contacts: {
        Row: {
          account_id: string
          buying_role: string
          created_at: string
          department: string | null
          email: string | null
          id: string
          influence_level: number
          is_primary: boolean | null
          job_title: string | null
          last_contacted_at: string | null
          linkedin_url: string | null
          name: string
          notes: string | null
          phone: string | null
          sale_id: string | null
          seniority: string | null
          sentiment: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          buying_role?: string
          created_at?: string
          department?: string | null
          email?: string | null
          id?: string
          influence_level?: number
          is_primary?: boolean | null
          job_title?: string | null
          last_contacted_at?: string | null
          linkedin_url?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          sale_id?: string | null
          seniority?: string | null
          sentiment?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          buying_role?: string
          created_at?: string
          department?: string | null
          email?: string | null
          id?: string
          influence_level?: number
          is_primary?: boolean | null
          job_title?: string | null
          last_contacted_at?: string | null
          linkedin_url?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          sale_id?: string | null
          seniority?: string | null
          sentiment?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_contacts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_contacts_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_contacts_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      account_plans: {
        Row: {
          account_id: string
          account_strategy: string | null
          action_plan: Json | null
          created_at: string | null
          created_by: string | null
          executive_summary: string | null
          fiscal_year: string | null
          id: string
          key_objectives: string[] | null
          main_challenges: string[] | null
          revenue_target: number | null
          swot_opportunities: string[] | null
          swot_strengths: string[] | null
          swot_threats: string[] | null
          swot_weaknesses: string[] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          account_strategy?: string | null
          action_plan?: Json | null
          created_at?: string | null
          created_by?: string | null
          executive_summary?: string | null
          fiscal_year?: string | null
          id?: string
          key_objectives?: string[] | null
          main_challenges?: string[] | null
          revenue_target?: number | null
          swot_opportunities?: string[] | null
          swot_strengths?: string[] | null
          swot_threats?: string[] | null
          swot_weaknesses?: string[] | null
          updated_at?: string | null
        }
        Update: {
          account_id?: string
          account_strategy?: string | null
          action_plan?: Json | null
          created_at?: string | null
          created_by?: string | null
          executive_summary?: string | null
          fiscal_year?: string | null
          id?: string
          key_objectives?: string[] | null
          main_challenges?: string[] | null
          revenue_target?: number | null
          swot_opportunities?: string[] | null
          swot_strengths?: string[] | null
          swot_threats?: string[] | null
          swot_weaknesses?: string[] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "account_plans_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          account_score: number
          annual_revenue: number | null
          champion_count: number | null
          country: string | null
          coverage: number | null
          created_at: string
          decision_maker_count: number | null
          domain: string | null
          employee_count: number | null
          engaged_contacts: number | null
          health_status: string
          id: string
          industry: string | null
          last_aggregated_at: string | null
          name: string
          notes: string | null
          owner_id: string | null
          parent_account_id: string | null
          size_bucket: string | null
          tier: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          account_score?: number
          annual_revenue?: number | null
          champion_count?: number | null
          country?: string | null
          coverage?: number | null
          created_at?: string
          decision_maker_count?: number | null
          domain?: string | null
          employee_count?: number | null
          engaged_contacts?: number | null
          health_status?: string
          id?: string
          industry?: string | null
          last_aggregated_at?: string | null
          name: string
          notes?: string | null
          owner_id?: string | null
          parent_account_id?: string | null
          size_bucket?: string | null
          tier?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          account_score?: number
          annual_revenue?: number | null
          champion_count?: number | null
          country?: string | null
          coverage?: number | null
          created_at?: string
          decision_maker_count?: number | null
          domain?: string | null
          employee_count?: number | null
          engaged_contacts?: number | null
          health_status?: string
          id?: string
          industry?: string | null
          last_aggregated_at?: string | null
          name?: string
          notes?: string | null
          owner_id?: string | null
          parent_account_id?: string | null
          size_bucket?: string | null
          tier?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "accounts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      achievements: {
        Row: {
          achievement_date: string
          achievement_type: string
          created_at: string
          details: Json | null
          id: string
          salesperson_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_date?: string
          achievement_type?: string
          created_at?: string
          details?: Json | null
          id?: string
          salesperson_id: string
        }
        Update: {
          achievement_date?: string
          achievement_type?: string
          created_at?: string
          details?: Json | null
          id?: string
          salesperson_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "achievements_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "achievements_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "achievements_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "achievements_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      active_power_ups: {
        Row: {
          activated_at: string
          expires_at: string
          id: string
          is_active: boolean
          multiplier: number
          power_up_type: string
          salesperson_id: string
          source: string | null
        }
        ComputedFields: never
        Insert: {
          activated_at?: string
          expires_at: string
          id?: string
          is_active?: boolean
          multiplier?: number
          power_up_type: string
          salesperson_id: string
          source?: string | null
        }
        Update: {
          activated_at?: string
          expires_at?: string
          id?: string
          is_active?: boolean
          multiplier?: number
          power_up_type?: string
          salesperson_id?: string
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "active_power_ups_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "active_power_ups_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "active_power_ups_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "active_power_ups_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      active_sessions: {
        Row: {
          created_at: string | null
          device_info: Json | null
          expires_at: string | null
          id: string
          ip_address: string | null
          last_activity: string | null
          last_refresh_at: string | null
          max_lifetime_hours: number | null
          refresh_count: number | null
          session_token: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          device_info?: Json | null
          expires_at?: string | null
          id?: string
          ip_address?: string | null
          last_activity?: string | null
          last_refresh_at?: string | null
          max_lifetime_hours?: number | null
          refresh_count?: number | null
          session_token?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          device_info?: Json | null
          expires_at?: string | null
          id?: string
          ip_address?: string | null
          last_activity?: string | null
          last_refresh_at?: string | null
          max_lifetime_hours?: number | null
          refresh_count?: number | null
          session_token?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      activities: {
        Row: {
          activity_type: Database["public"]["Enums"]["activity_type"]
          client_id: string | null
          contact_name: string | null
          created_at: string
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          duration_minutes: number | null
          id: string
          lead_status: string | null
          mql_qualified_at: string | null
          notes: string | null
          outcome: Database["public"]["Enums"]["activity_outcome"]
          qualification_score: number | null
          sale_id: string | null
          salesperson_id: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type: Database["public"]["Enums"]["activity_type"]
          client_id?: string | null
          contact_name?: string | null
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          duration_minutes?: number | null
          id?: string
          lead_status?: string | null
          mql_qualified_at?: string | null
          notes?: string | null
          outcome: Database["public"]["Enums"]["activity_outcome"]
          qualification_score?: number | null
          sale_id?: string | null
          salesperson_id?: string | null
        }
        Update: {
          activity_type?: Database["public"]["Enums"]["activity_type"]
          client_id?: string | null
          contact_name?: string | null
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          duration_minutes?: number | null
          id?: string
          lead_status?: string | null
          mql_qualified_at?: string | null
          notes?: string | null
          outcome?: Database["public"]["Enums"]["activity_outcome"]
          qualification_score?: number | null
          sale_id?: string | null
          salesperson_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_audit_logs: {
        Row: {
          action: string
          activity_id: string
          changed_by: string | null
          created_at: string
          id: string
          new_data: Json | null
          old_data: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          activity_id: string
          changed_by?: string | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
        }
        Update: {
          action?: string
          activity_id?: string
          changed_by?: string | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_audit_logs_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_audit_logs_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_audit_logs_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "v_active_activities"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_goals: {
        Row: {
          calls_goal: number
          created_at: string
          emails_goal: number
          id: string
          linkedin_goal: number
          meetings_goal: number
          salesperson_id: string
          updated_at: string
          whatsapp_goal: number
        }
        ComputedFields: never
        Insert: {
          calls_goal?: number
          created_at?: string
          emails_goal?: number
          id?: string
          linkedin_goal?: number
          meetings_goal?: number
          salesperson_id: string
          updated_at?: string
          whatsapp_goal?: number
        }
        Update: {
          calls_goal?: number
          created_at?: string
          emails_goal?: number
          id?: string
          linkedin_goal?: number
          meetings_goal?: number
          salesperson_id?: string
          updated_at?: string
          whatsapp_goal?: number
        }
        Relationships: [
          {
            foreignKeyName: "activity_goals_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_goals_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_goals_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_goals_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      agenda_events: {
        Row: {
          client_id: string | null
          completed_at: string | null
          created_at: string
          description: string | null
          event_type: string
          id: string
          priority: string
          reminder_minutes_before: number | null
          sale_id: string | null
          salesperson_id: string
          scheduled_at: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          event_type?: string
          id?: string
          priority?: string
          reminder_minutes_before?: number | null
          sale_id?: string | null
          salesperson_id: string
          scheduled_at: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          event_type?: string
          id?: string
          priority?: string
          reminder_minutes_before?: number | null
          sale_id?: string | null
          salesperson_id?: string
          scheduled_at?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "agenda_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_events_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_events_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_events_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_events_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_events_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_events_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_agent_actions: {
        Row: {
          executed_at: string
          executed_by: string
          id: string
          run_id: string
          status: string
          step_index: number
          tool_input: NonNullable<Json>
          tool_name: string
          tool_output: Json | null
        }
        ComputedFields: never
        Insert: {
          executed_at?: string
          executed_by?: string
          id?: string
          run_id: string
          status?: string
          step_index: number
          tool_input?: NonNullable<Json>
          tool_name: string
          tool_output?: Json | null
        }
        Update: {
          executed_at?: string
          executed_by?: string
          id?: string
          run_id?: string
          status?: string
          step_index?: number
          tool_input?: NonNullable<Json>
          tool_name?: string
          tool_output?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_agent_actions_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "ai_agent_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_agent_runs: {
        Row: {
          agent_type: string
          approved_by: string | null
          completed_at: string | null
          created_at: string
          error_message: string | null
          goal: string | null
          id: string
          requires_approval: boolean
          result: Json | null
          salesperson_id: string
          status: string
          steps: NonNullable<Json>
          target_entity_id: string | null
          target_entity_type: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agent_type: string
          approved_by?: string | null
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          goal?: string | null
          id?: string
          requires_approval?: boolean
          result?: Json | null
          salesperson_id: string
          status?: string
          steps?: NonNullable<Json>
          target_entity_id?: string | null
          target_entity_type?: string | null
          updated_at?: string
        }
        Update: {
          agent_type?: string
          approved_by?: string | null
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          goal?: string | null
          id?: string
          requires_approval?: boolean
          result?: Json | null
          salesperson_id?: string
          status?: string
          steps?: NonNullable<Json>
          target_entity_id?: string | null
          target_entity_type?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ai_narrative_cache: {
        Row: {
          cache_key: string
          created_at: string
          expires_at: string
          hit_count: number
          id: string
          model: string | null
          narrative: string
          narrative_type: string
          payload_hash: string
          tokens_input: number | null
          tokens_output: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          created_at?: string
          expires_at: string
          hit_count?: number
          id?: string
          model?: string | null
          narrative: string
          narrative_type: string
          payload_hash: string
          tokens_input?: number | null
          tokens_output?: number | null
          updated_at?: string
        }
        Update: {
          cache_key?: string
          created_at?: string
          expires_at?: string
          hit_count?: number
          id?: string
          model?: string | null
          narrative?: string
          narrative_type?: string
          payload_hash?: string
          tokens_input?: number | null
          tokens_output?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      ai_sales_insights: {
        Row: {
          confidence_score: number | null
          created_at: string
          id: string
          insight_content: NonNullable<Json>
          insight_type: string
          sale_id: string | null
        }
        ComputedFields: never
        Insert: {
          confidence_score?: number | null
          created_at?: string
          id?: string
          insight_content: NonNullable<Json>
          insight_type: string
          sale_id?: string | null
        }
        Update: {
          confidence_score?: number | null
          created_at?: string
          id?: string
          insight_content?: NonNullable<Json>
          insight_type?: string
          sale_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_sales_insights_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_sales_insights_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      alteracao_pedido: {
        Row: {
          aprovada_em: string | null
          cobrada_em: string | null
          encerrada_em: string | null
          encerrada_por: string | null
          id: string
          itens: NonNullable<Json>
          motivo: string
          order_id: string
          outras_mudancas: string | null
          prazo_anterior: string | null
          prazo_em: string | null
          prazo_novo: string | null
          prova_cliente_id: string | null
          solicitado_em: string
          solicitado_por: string | null
          status: string
          valor_anterior: number
          valor_novo: number
        }
        ComputedFields: never
        Insert: {
          aprovada_em?: string | null
          cobrada_em?: string | null
          encerrada_em?: string | null
          encerrada_por?: string | null
          id?: string
          itens?: NonNullable<Json>
          motivo: string
          order_id: string
          outras_mudancas?: string | null
          prazo_anterior?: string | null
          prazo_em?: string | null
          prazo_novo?: string | null
          prova_cliente_id?: string | null
          solicitado_em?: string
          solicitado_por?: string | null
          status?: string
          valor_anterior: number
          valor_novo: number
        }
        Update: {
          aprovada_em?: string | null
          cobrada_em?: string | null
          encerrada_em?: string | null
          encerrada_por?: string | null
          id?: string
          itens?: NonNullable<Json>
          motivo?: string
          order_id?: string
          outras_mudancas?: string | null
          prazo_anterior?: string | null
          prazo_em?: string | null
          prazo_novo?: string | null
          prova_cliente_id?: string | null
          solicitado_em?: string
          solicitado_por?: string | null
          status?: string
          valor_anterior?: number
          valor_novo?: number
        }
        Relationships: [
          {
            foreignKeyName: "alteracao_pedido_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alteracao_pedido_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "vw_pedidos_reais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alteracao_pedido_prova_cliente_id_fkey"
            columns: ["prova_cliente_id"]
            isOneToOne: false
            referencedRelation: "quote_client_approval_evidence"
            referencedColumns: ["id"]
          },
        ]
      }
      alteracao_pedido_aprovador: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          area: string
          ativo: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          area: string
          ativo?: boolean
          user_id: string
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          area?: string
          ativo?: boolean
          user_id?: string
        }
        Relationships: []
      }
      alteracao_pedido_decisao: {
        Row: {
          alteracao_id: string
          aprovador: string
          aprovou: boolean
          area: string
          decidido_em: string
          observacao: string | null
        }
        ComputedFields: never
        Insert: {
          alteracao_id: string
          aprovador: string
          aprovou: boolean
          area: string
          decidido_em?: string
          observacao?: string | null
        }
        Update: {
          alteracao_id?: string
          aprovador?: string
          aprovou?: boolean
          area?: string
          decidido_em?: string
          observacao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alteracao_pedido_decisao_alteracao_id_fkey"
            columns: ["alteracao_id"]
            isOneToOne: false
            referencedRelation: "alteracao_pedido"
            referencedColumns: ["id"]
          },
        ]
      }
      api_tokens: {
        Row: {
          company_name: string
          created_at: string
          created_by: string
          expires_at: string | null
          id: string
          is_active: boolean
          last_used_at: string | null
          team_id: string | null
          token: string
          usage_count: number
        }
        ComputedFields: never
        Insert: {
          company_name?: string
          created_at?: string
          created_by: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          team_id?: string | null
          token: string
          usage_count?: number
        }
        Update: {
          company_name?: string
          created_at?: string
          created_by?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          team_id?: string | null
          token?: string
          usage_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "api_tokens_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_tokens_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "v_active_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      app_config: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      approval_decisions: {
        Row: {
          approver_id: string
          comments: string | null
          decided_at: string
          decision: string
          id: string
          level: number
          request_id: string
        }
        ComputedFields: never
        Insert: {
          approver_id: string
          comments?: string | null
          decided_at?: string
          decision: string
          id?: string
          level?: number
          request_id: string
        }
        Update: {
          approver_id?: string
          comments?: string | null
          decided_at?: string
          decision?: string
          id?: string
          level?: number
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "approval_decisions_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "approval_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_requests: {
        Row: {
          abaixo_de_2x_custo: boolean | null
          alcada_origem: string | null
          alcada_percentual: number | null
          created_at: string
          current_level: number
          custo_total: number | null
          deal_id: string | null
          deal_name: string | null
          discount_percentage: number | null
          expires_at: string | null
          id: string
          justification: string | null
          margem_percentual: number | null
          margem_valor: number | null
          original_value: number | null
          percentual_concedido: number | null
          percentual_pedido: number | null
          quote_id: string | null
          requested_value: number
          requester_id: string
          resolved_at: string | null
          status: string
          updated_at: string
          workflow_id: string
        }
        ComputedFields: never
        Insert: {
          abaixo_de_2x_custo?: boolean | null
          alcada_origem?: string | null
          alcada_percentual?: number | null
          created_at?: string
          current_level?: number
          custo_total?: number | null
          deal_id?: string | null
          deal_name?: string | null
          discount_percentage?: number | null
          expires_at?: string | null
          id?: string
          justification?: string | null
          margem_percentual?: number | null
          margem_valor?: number | null
          original_value?: number | null
          percentual_concedido?: number | null
          percentual_pedido?: number | null
          quote_id?: string | null
          requested_value: number
          requester_id: string
          resolved_at?: string | null
          status?: string
          updated_at?: string
          workflow_id: string
        }
        Update: {
          abaixo_de_2x_custo?: boolean | null
          alcada_origem?: string | null
          alcada_percentual?: number | null
          created_at?: string
          current_level?: number
          custo_total?: number | null
          deal_id?: string | null
          deal_name?: string | null
          discount_percentage?: number | null
          expires_at?: string | null
          id?: string
          justification?: string | null
          margem_percentual?: number | null
          margem_valor?: number | null
          original_value?: number | null
          percentual_concedido?: number | null
          percentual_pedido?: number | null
          quote_id?: string | null
          requested_value?: number
          requester_id?: string
          resolved_at?: string | null
          status?: string
          updated_at?: string
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "approval_requests_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_requests_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_requests_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_requests_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "approval_workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_workflows: {
        Row: {
          auto_approve_below: number | null
          auto_approve_below_discount: number | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          min_mrr_threshold: number | null
          name: string
          required_approvers: number
          threshold_amount: number | null
          threshold_percentage: number | null
          updated_at: string
          workflow_type: string
        }
        ComputedFields: never
        Insert: {
          auto_approve_below?: number | null
          auto_approve_below_discount?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          min_mrr_threshold?: number | null
          name: string
          required_approvers?: number
          threshold_amount?: number | null
          threshold_percentage?: number | null
          updated_at?: string
          workflow_type?: string
        }
        Update: {
          auto_approve_below?: number | null
          auto_approve_below_discount?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          min_mrr_threshold?: number | null
          name?: string
          required_approvers?: number
          threshold_amount?: number | null
          threshold_percentage?: number | null
          updated_at?: string
          workflow_type?: string
        }
        Relationships: []
      }
      asset_usage_logs: {
        Row: {
          action: string
          asset_id: string
          created_at: string
          deal_id: string | null
          id: string
          metadata: Json | null
          salesperson_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action?: string
          asset_id: string
          created_at?: string
          deal_id?: string | null
          id?: string
          metadata?: Json | null
          salesperson_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          asset_id?: string
          created_at?: string
          deal_id?: string | null
          id?: string
          metadata?: Json | null
          salesperson_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_usage_logs_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "sales_enablement_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          created_at: string | null
          id: string
          new_data: Json | null
          old_data: Json | null
          record_id: string
          table_name: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          record_id: string
          table_name: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string
          table_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          changes: Json | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          ip_address: string | null
          metadata: Json | null
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          request_id: string | null
          table_name: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          changes?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          request_id?: string | null
          table_name?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          changes?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          request_id?: string | null
          table_name?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      auto_task_queue_settings: {
        Row: {
          created_at: string
          cutoff_time: string
          enabled: boolean
          id: string
          last_run_created_count: number | null
          last_run_date: string | null
          max_tasks_per_salesperson: number
          min_urgency: string
          singleton: boolean
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cutoff_time?: string
          enabled?: boolean
          id?: string
          last_run_created_count?: number | null
          last_run_date?: string | null
          max_tasks_per_salesperson?: number
          min_urgency?: string
          singleton?: boolean
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          cutoff_time?: string
          enabled?: boolean
          id?: string
          last_run_created_count?: number | null
          last_run_date?: string | null
          max_tasks_per_salesperson?: number
          min_urgency?: string
          singleton?: boolean
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      automation_runs: {
        Row: {
          actions_executed: Json | null
          completed_at: string | null
          duration_ms: number | null
          error_message: string | null
          id: string
          started_at: string
          status: string
          trigger_payload: Json | null
          workflow_id: string
        }
        ComputedFields: never
        Insert: {
          actions_executed?: Json | null
          completed_at?: string | null
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          started_at?: string
          status?: string
          trigger_payload?: Json | null
          workflow_id: string
        }
        Update: {
          actions_executed?: Json | null
          completed_at?: string | null
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          started_at?: string
          status?: string
          trigger_payload?: Json | null
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "automation_workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_workflows: {
        Row: {
          actions: NonNullable<Json>
          conditions: NonNullable<Json>
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          last_run_at: string | null
          name: string
          run_count: number
          trigger_config: NonNullable<Json>
          trigger_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actions?: NonNullable<Json>
          conditions?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          name: string
          run_count?: number
          trigger_config?: NonNullable<Json>
          trigger_type: string
          updated_at?: string
        }
        Update: {
          actions?: NonNullable<Json>
          conditions?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          name?: string
          run_count?: number
          trigger_config?: NonNullable<Json>
          trigger_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      available_spins: {
        Row: {
          id: string
          salesperson_id: string
          spins_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          salesperson_id: string
          spins_count?: number
          updated_at?: string
        }
        Update: {
          id?: string
          salesperson_id?: string
          spins_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "available_spins_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "available_spins_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "available_spins_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "available_spins_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_participants: {
        Row: {
          battle_id: string
          current_score: number
          id: string
          joined_at: string
          salesperson_id: string
          team_name: string | null
        }
        ComputedFields: never
        Insert: {
          battle_id: string
          current_score?: number
          id?: string
          joined_at?: string
          salesperson_id: string
          team_name?: string | null
        }
        Update: {
          battle_id?: string
          current_score?: number
          id?: string
          joined_at?: string
          salesperson_id?: string
          team_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "battle_participants_battle_id_fkey"
            columns: ["battle_id"]
            isOneToOne: false
            referencedRelation: "sales_battles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battle_participants_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battle_participants_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battle_participants_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battle_participants_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_ips: {
        Row: {
          block_count: number | null
          blocked_at: string | null
          blocked_by: string | null
          created_at: string | null
          expires_at: string | null
          id: string
          ip_address: string
          is_permanent: boolean | null
          reason: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          block_count?: number | null
          blocked_at?: string | null
          blocked_by?: string | null
          created_at?: string | null
          expires_at?: string | null
          id?: string
          ip_address: string
          is_permanent?: boolean | null
          reason: string
          updated_at?: string | null
        }
        Update: {
          block_count?: number | null
          blocked_at?: string | null
          blocked_by?: string | null
          created_at?: string | null
          expires_at?: string | null
          id?: string
          ip_address?: string
          is_permanent?: boolean | null
          reason?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      buying_committee: {
        Row: {
          contact_name: string
          created_at: string | null
          id: string
          influence_level: number | null
          notes: string | null
          role: string
          sale_id: string | null
          sentiment: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          contact_name: string
          created_at?: string | null
          id?: string
          influence_level?: number | null
          notes?: string | null
          role: string
          sale_id?: string | null
          sentiment?: string | null
          updated_at?: string | null
        }
        Update: {
          contact_name?: string
          created_at?: string | null
          id?: string
          influence_level?: number | null
          notes?: string | null
          role?: string
          sale_id?: string | null
          sentiment?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "buying_committee_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buying_committee_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      buying_committee_members: {
        Row: {
          committee_role: string
          contact_email: string | null
          contact_name: string
          created_at: string
          created_by: string | null
          id: string
          influence_level: number
          is_single_threaded: boolean | null
          job_title: string | null
          notes: string | null
          sale_id: string
          sentiment: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          committee_role?: string
          contact_email?: string | null
          contact_name: string
          created_at?: string
          created_by?: string | null
          id?: string
          influence_level?: number
          is_single_threaded?: boolean | null
          job_title?: string | null
          notes?: string | null
          sale_id: string
          sentiment?: string
          updated_at?: string
        }
        Update: {
          committee_role?: string
          contact_email?: string | null
          contact_name?: string
          created_at?: string
          created_by?: string | null
          id?: string
          influence_level?: number
          is_single_threaded?: boolean | null
          job_title?: string | null
          notes?: string | null
          sale_id?: string
          sentiment?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "buying_committee_members_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buying_committee_members_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      buying_signals: {
        Row: {
          company_id: string | null
          created_at: string | null
          id: string
          occurred_at: string | null
          signal_description: string | null
          signal_type: string
          significance_score: number | null
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          occurred_at?: string | null
          signal_description?: string | null
          signal_type: string
          significance_score?: number | null
          source_url?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          occurred_at?: string | null
          signal_description?: string | null
          signal_type?: string
          significance_score?: number | null
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "buying_signals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "enriched_company_intelligence"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_ab_assignments: {
        Row: {
          ab_test_id: string
          assigned_at: string
          id: string
          prospect_cadence_id: string
          variant: string
        }
        ComputedFields: never
        Insert: {
          ab_test_id: string
          assigned_at?: string
          id?: string
          prospect_cadence_id: string
          variant: string
        }
        Update: {
          ab_test_id?: string
          assigned_at?: string
          id?: string
          prospect_cadence_id?: string
          variant?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadence_ab_assignments_ab_test_id_fkey"
            columns: ["ab_test_id"]
            isOneToOne: false
            referencedRelation: "cadence_ab_tests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_ab_assignments_prospect_cadence_id_fkey"
            columns: ["prospect_cadence_id"]
            isOneToOne: false
            referencedRelation: "prospect_cadences"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_ab_tests: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          ended_at: string | null
          hypothesis: string | null
          id: string
          name: string
          started_at: string | null
          status: string
          traffic_split: number
          updated_at: string
          variant_a_id: string
          variant_b_id: string
          winner_variant: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          ended_at?: string | null
          hypothesis?: string | null
          id?: string
          name: string
          started_at?: string | null
          status?: string
          traffic_split?: number
          updated_at?: string
          variant_a_id: string
          variant_b_id: string
          winner_variant?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          ended_at?: string | null
          hypothesis?: string | null
          id?: string
          name?: string
          started_at?: string | null
          status?: string
          traffic_split?: number
          updated_at?: string
          variant_a_id?: string
          variant_b_id?: string
          winner_variant?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cadence_ab_tests_variant_a_id_fkey"
            columns: ["variant_a_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_ab_tests_variant_b_id_fkey"
            columns: ["variant_b_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_advanced_stats: {
        Row: {
          bookings_count: number | null
          cadence_id: string | null
          click_rate: number | null
          id: string
          recorded_at: string | null
        }
        ComputedFields: never
        Insert: {
          bookings_count?: number | null
          cadence_id?: string | null
          click_rate?: number | null
          id?: string
          recorded_at?: string | null
        }
        Update: {
          bookings_count?: number | null
          cadence_id?: string | null
          click_rate?: number | null
          id?: string
          recorded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cadence_advanced_stats_cadence_id_fkey"
            columns: ["cadence_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_alert_templates: {
        Row: {
          content: string
          created_at: string | null
          days_of_week: string[] | null
          end_time: string | null
          id: string
          is_default: boolean | null
          name: string
          start_time: string | null
          subject: string | null
          timezone: string | null
          type: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          days_of_week?: string[] | null
          end_time?: string | null
          id?: string
          is_default?: boolean | null
          name: string
          start_time?: string | null
          subject?: string | null
          timezone?: string | null
          type: string
          updated_at?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          days_of_week?: string[] | null
          end_time?: string | null
          id?: string
          is_default?: boolean | null
          name?: string
          start_time?: string | null
          subject?: string | null
          timezone?: string | null
          type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      cadence_enrollment_rules: {
        Row: {
          cadence_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          max_amount: number | null
          min_amount: number | null
          name: string
          priority: number
          trigger_category: string | null
          trigger_source: string | null
          trigger_stage: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cadence_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          max_amount?: number | null
          min_amount?: number | null
          name: string
          priority?: number
          trigger_category?: string | null
          trigger_source?: string | null
          trigger_stage?: string | null
          updated_at?: string
        }
        Update: {
          cadence_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          max_amount?: number | null
          min_amount?: number | null
          name?: string
          priority?: number
          trigger_category?: string | null
          trigger_source?: string | null
          trigger_stage?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadence_enrollment_rules_cadence_id_fkey"
            columns: ["cadence_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_funnel_rules: {
        Row: {
          alert_priority: string | null
          cadence_id: string | null
          condition_type: string
          condition_value: number | null
          created_at: string | null
          from_stage: string
          id: string
          is_active: boolean | null
          notify_email: boolean | null
          notify_push: boolean | null
          time_window_hours: number | null
          to_stage: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          alert_priority?: string | null
          cadence_id?: string | null
          condition_type: string
          condition_value?: number | null
          created_at?: string | null
          from_stage: string
          id?: string
          is_active?: boolean | null
          notify_email?: boolean | null
          notify_push?: boolean | null
          time_window_hours?: number | null
          to_stage: string
          updated_at?: string | null
        }
        Update: {
          alert_priority?: string | null
          cadence_id?: string | null
          condition_type?: string
          condition_value?: number | null
          created_at?: string | null
          from_stage?: string
          id?: string
          is_active?: boolean | null
          notify_email?: boolean | null
          notify_push?: boolean | null
          time_window_hours?: number | null
          to_stage?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cadence_funnel_rules_cadence_id_fkey"
            columns: ["cadence_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_outcome_rules: {
        Row: {
          created_at: string | null
          email_template_id: string | null
          fallback_action: string | null
          id: string
          max_retries: number | null
          next_action: string | null
          outcome: string
          push_template_id: string | null
          retry_delay_hours: number | null
          timezone: string | null
          to_stage: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email_template_id?: string | null
          fallback_action?: string | null
          id?: string
          max_retries?: number | null
          next_action?: string | null
          outcome: string
          push_template_id?: string | null
          retry_delay_hours?: number | null
          timezone?: string | null
          to_stage: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email_template_id?: string | null
          fallback_action?: string | null
          id?: string
          max_retries?: number | null
          next_action?: string | null
          outcome?: string
          push_template_id?: string | null
          retry_delay_hours?: number | null
          timezone?: string | null
          to_stage?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cadence_outcome_rules_email_template_id_fkey"
            columns: ["email_template_id"]
            isOneToOne: false
            referencedRelation: "cadence_alert_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_outcome_rules_push_template_id_fkey"
            columns: ["push_template_id"]
            isOneToOne: false
            referencedRelation: "cadence_alert_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_steps: {
        Row: {
          action_type: string
          ancora: string
          arquivado_em: string | null
          arquivado_motivo: string | null
          arquivado_por: string | null
          cadence_id: string
          created_at: string
          day_number: number
          description: string | null
          dias_uteis: number | null
          encerra_cadencia: boolean
          horas_uteis: number | null
          id: string
          needs_approval: boolean | null
          offset_hours: number | null
          prioridades: string[] | null
          singu_variables: Json | null
          step_order: number
          task_type: string | null
          template_content: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          ancora?: string
          arquivado_em?: string | null
          arquivado_motivo?: string | null
          arquivado_por?: string | null
          cadence_id: string
          created_at?: string
          day_number?: number
          description?: string | null
          dias_uteis?: number | null
          encerra_cadencia?: boolean
          horas_uteis?: number | null
          id?: string
          needs_approval?: boolean | null
          offset_hours?: number | null
          prioridades?: string[] | null
          singu_variables?: Json | null
          step_order?: number
          task_type?: string | null
          template_content?: string | null
          title: string
        }
        Update: {
          action_type?: string
          ancora?: string
          arquivado_em?: string | null
          arquivado_motivo?: string | null
          arquivado_por?: string | null
          cadence_id?: string
          created_at?: string
          day_number?: number
          description?: string | null
          dias_uteis?: number | null
          encerra_cadencia?: boolean
          horas_uteis?: number | null
          id?: string
          needs_approval?: boolean | null
          offset_hours?: number | null
          prioridades?: string[] | null
          singu_variables?: Json | null
          step_order?: number
          task_type?: string | null
          template_content?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadence_steps_cadence_id_fkey"
            columns: ["cadence_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_tasks: {
        Row: {
          cadence_step_id: string
          call_result: string | null
          completed_at: string | null
          created_at: string
          id: string
          notes: string | null
          priority: string | null
          prospect_cadence_id: string
          scheduled_at: string | null
          scheduled_date: string
          status: string
          task_type: string | null
          tentativa: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cadence_step_id: string
          call_result?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          priority?: string | null
          prospect_cadence_id: string
          scheduled_at?: string | null
          scheduled_date: string
          status?: string
          task_type?: string | null
          tentativa?: number
          updated_at?: string
        }
        Update: {
          cadence_step_id?: string
          call_result?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          priority?: string | null
          prospect_cadence_id?: string
          scheduled_at?: string | null
          scheduled_date?: string
          status?: string
          task_type?: string | null
          tentativa?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadence_tasks_cadence_step_id_fkey"
            columns: ["cadence_step_id"]
            isOneToOne: false
            referencedRelation: "cadence_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_tasks_prospect_cadence_id_fkey"
            columns: ["prospect_cadence_id"]
            isOneToOne: false
            referencedRelation: "prospect_cadences"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_versions: {
        Row: {
          cadence_id: string
          change_kind: string
          changed_by: string | null
          changed_by_name: string | null
          created_at: string
          id: string
          snapshot: NonNullable<Json>
          version: number
        }
        ComputedFields: never
        Insert: {
          cadence_id: string
          change_kind: string
          changed_by?: string | null
          changed_by_name?: string | null
          created_at?: string
          id?: string
          snapshot: NonNullable<Json>
          version: number
        }
        Update: {
          cadence_id?: string
          change_kind?: string
          changed_by?: string | null
          changed_by_name?: string | null
          created_at?: string
          id?: string
          snapshot?: NonNullable<Json>
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "cadence_versions_cadence_id_fkey"
            columns: ["cadence_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
        ]
      }
      cadences: {
        Row: {
          allowed_end: string
          allowed_start: string
          allowed_weekdays: number[]
          arquivada_em: string | null
          arquivada_motivo: string | null
          arquivada_por: string | null
          cadence_type: Database["public"]["Enums"]["cadence_type"]
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          origem_id: string | null
          stop_on_lost: boolean
          stop_on_reply: boolean
          stop_on_unsubscribe: boolean
          stop_on_won: boolean
          timezone: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          allowed_end?: string
          allowed_start?: string
          allowed_weekdays?: number[]
          arquivada_em?: string | null
          arquivada_motivo?: string | null
          arquivada_por?: string | null
          cadence_type?: Database["public"]["Enums"]["cadence_type"]
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          origem_id?: string | null
          stop_on_lost?: boolean
          stop_on_reply?: boolean
          stop_on_unsubscribe?: boolean
          stop_on_won?: boolean
          timezone?: string
          updated_at?: string
          version?: number
        }
        Update: {
          allowed_end?: string
          allowed_start?: string
          allowed_weekdays?: number[]
          arquivada_em?: string | null
          arquivada_motivo?: string | null
          arquivada_por?: string | null
          cadence_type?: Database["public"]["Enums"]["cadence_type"]
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          origem_id?: string | null
          stop_on_lost?: boolean
          stop_on_reply?: boolean
          stop_on_unsubscribe?: boolean
          stop_on_won?: boolean
          timezone?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "cadences_origem_id_fkey"
            columns: ["origem_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
        ]
      }
      calendario_feriado: {
        Row: {
          created_at: string
          data: string
          id: string
          nome: string
          origem: string
          uf: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: string
          id?: string
          nome: string
          origem?: string
          uf?: string | null
        }
        Update: {
          created_at?: string
          data?: string
          id?: string
          nome?: string
          origem?: string
          uf?: string | null
        }
        Relationships: []
      }
      call_coaching_scorecards: {
        Row: {
          calculated_at: string
          factors: NonNullable<Json>
          health: string
          id: string
          moments_score: number | null
          objection_score: number | null
          overall_score: number
          question_score: number | null
          recommendations: NonNullable<Json>
          recording_id: string
          salesperson_id: string | null
          sentiment_score: number | null
          talk_score: number | null
          top_gaps: NonNullable<Json>
          top_strengths: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          calculated_at?: string
          factors?: NonNullable<Json>
          health?: string
          id?: string
          moments_score?: number | null
          objection_score?: number | null
          overall_score?: number
          question_score?: number | null
          recommendations?: NonNullable<Json>
          recording_id: string
          salesperson_id?: string | null
          sentiment_score?: number | null
          talk_score?: number | null
          top_gaps?: NonNullable<Json>
          top_strengths?: NonNullable<Json>
        }
        Update: {
          calculated_at?: string
          factors?: NonNullable<Json>
          health?: string
          id?: string
          moments_score?: number | null
          objection_score?: number | null
          overall_score?: number
          question_score?: number | null
          recommendations?: NonNullable<Json>
          recording_id?: string
          salesperson_id?: string | null
          sentiment_score?: number | null
          talk_score?: number | null
          top_gaps?: NonNullable<Json>
          top_strengths?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "call_coaching_scorecards_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: true
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      call_conversation_metrics: {
        Row: {
          calculated_at: string
          client_talk_ratio: number
          client_words_per_minute: number
          engagement_score: number
          factors: NonNullable<Json>
          health: string
          id: string
          interruptions_count: number
          longest_monologue_seconds: number
          pace_score: number
          recording_id: string
          seller_talk_ratio: number
          seller_words_per_minute: number
          silence_ratio: number
        }
        ComputedFields: never
        Insert: {
          calculated_at?: string
          client_talk_ratio?: number
          client_words_per_minute?: number
          engagement_score?: number
          factors?: NonNullable<Json>
          health?: string
          id?: string
          interruptions_count?: number
          longest_monologue_seconds?: number
          pace_score?: number
          recording_id: string
          seller_talk_ratio?: number
          seller_words_per_minute?: number
          silence_ratio?: number
        }
        Update: {
          calculated_at?: string
          client_talk_ratio?: number
          client_words_per_minute?: number
          engagement_score?: number
          factors?: NonNullable<Json>
          health?: string
          id?: string
          interruptions_count?: number
          longest_monologue_seconds?: number
          pace_score?: number
          recording_id?: string
          seller_talk_ratio?: number
          seller_words_per_minute?: number
          silence_ratio?: number
        }
        Relationships: [
          {
            foreignKeyName: "call_conversation_metrics_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: true
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      call_critical_moments: {
        Row: {
          context: string | null
          created_at: string
          id: string
          moment_type: string
          owner_id: string
          quote: string | null
          recording_id: string
          salesperson_id: string
          severity: string
          status: string
          suggested_action: string | null
          timestamp_sec: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          context?: string | null
          created_at?: string
          id?: string
          moment_type: string
          owner_id: string
          quote?: string | null
          recording_id: string
          salesperson_id: string
          severity?: string
          status?: string
          suggested_action?: string | null
          timestamp_sec?: number
          updated_at?: string
        }
        Update: {
          context?: string | null
          created_at?: string
          id?: string
          moment_type?: string
          owner_id?: string
          quote?: string | null
          recording_id?: string
          salesperson_id?: string
          severity?: string
          status?: string
          suggested_action?: string | null
          timestamp_sec?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_critical_moments_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_critical_moments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_critical_moments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_critical_moments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_critical_moments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      call_insights: {
        Row: {
          ai_model: string | null
          coaching_tips: Json | null
          created_at: string
          id: string
          key_moments: Json | null
          next_steps: Json | null
          objections: Json | null
          questions_asked: number | null
          recording_id: string
          sentiment_label: string | null
          sentiment_score: number | null
          summary: string | null
          talk_ratio_client: number | null
          talk_ratio_salesperson: number | null
          topics: Json | null
        }
        ComputedFields: never
        Insert: {
          ai_model?: string | null
          coaching_tips?: Json | null
          created_at?: string
          id?: string
          key_moments?: Json | null
          next_steps?: Json | null
          objections?: Json | null
          questions_asked?: number | null
          recording_id: string
          sentiment_label?: string | null
          sentiment_score?: number | null
          summary?: string | null
          talk_ratio_client?: number | null
          talk_ratio_salesperson?: number | null
          topics?: Json | null
        }
        Update: {
          ai_model?: string | null
          coaching_tips?: Json | null
          created_at?: string
          id?: string
          key_moments?: Json | null
          next_steps?: Json | null
          objections?: Json | null
          questions_asked?: number | null
          recording_id?: string
          sentiment_label?: string | null
          sentiment_score?: number | null
          summary?: string | null
          talk_ratio_client?: number | null
          talk_ratio_salesperson?: number | null
          topics?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "call_insights_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      call_intelligence_triggers: {
        Row: {
          action_type: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          target_asset_id: string | null
          trigger_keyword: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_type?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          target_asset_id?: string | null
          trigger_keyword: string
          updated_at?: string
        }
        Update: {
          action_type?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          target_asset_id?: string | null
          trigger_keyword?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_intelligence_triggers_target_asset_id_fkey"
            columns: ["target_asset_id"]
            isOneToOne: false
            referencedRelation: "sales_enablement_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      call_logs: {
        Row: {
          call_sid: string | null
          created_at: string
          disposition: string
          duration_seconds: number | null
          id: string
          next_action_at: string | null
          notes: string | null
          outcome: string | null
          owner_id: string
          queue_item_id: string | null
          sale_id: string | null
        }
        ComputedFields: never
        Insert: {
          call_sid?: string | null
          created_at?: string
          disposition: string
          duration_seconds?: number | null
          id?: string
          next_action_at?: string | null
          notes?: string | null
          outcome?: string | null
          owner_id: string
          queue_item_id?: string | null
          sale_id?: string | null
        }
        Update: {
          call_sid?: string | null
          created_at?: string
          disposition?: string
          duration_seconds?: number | null
          id?: string
          next_action_at?: string | null
          notes?: string | null
          outcome?: string | null
          owner_id?: string
          queue_item_id?: string | null
          sale_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "call_logs_queue_item_id_fkey"
            columns: ["queue_item_id"]
            isOneToOne: false
            referencedRelation: "dialer_queue_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_logs_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_logs_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      call_metric_benchmarks: {
        Row: {
          id: string
          metric: string
          p25: number
          p50: number
          p75: number
          target_max: number
          target_min: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          metric: string
          p25?: number
          p50?: number
          p75?: number
          target_max?: number
          target_min?: number
          updated_at?: string
        }
        Update: {
          id?: string
          metric?: string
          p25?: number
          p50?: number
          p75?: number
          target_max?: number
          target_min?: number
          updated_at?: string
        }
        Relationships: []
      }
      call_objection_analysis: {
        Row: {
          avg_response_time_seconds: number
          calculated_at: string
          factors: NonNullable<Json>
          handling_score: number
          health: string
          id: string
          partially_resolved_count: number
          recording_id: string
          resolved_count: number
          total_objections: number
          unresolved_count: number
        }
        ComputedFields: never
        Insert: {
          avg_response_time_seconds?: number
          calculated_at?: string
          factors?: NonNullable<Json>
          handling_score?: number
          health?: string
          id?: string
          partially_resolved_count?: number
          recording_id: string
          resolved_count?: number
          total_objections?: number
          unresolved_count?: number
        }
        Update: {
          avg_response_time_seconds?: number
          calculated_at?: string
          factors?: NonNullable<Json>
          handling_score?: number
          health?: string
          id?: string
          partially_resolved_count?: number
          recording_id?: string
          resolved_count?: number
          total_objections?: number
          unresolved_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "call_objection_analysis_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: true
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      call_objections: {
        Row: {
          client_turn_index: number
          created_at: string
          factors: NonNullable<Json>
          id: string
          objection_text: string
          objection_type: string
          recording_id: string
          resolution_status: string
          response_quality: string
          seller_response_text: string | null
          start_estimate: number
        }
        ComputedFields: never
        Insert: {
          client_turn_index?: number
          created_at?: string
          factors?: NonNullable<Json>
          id?: string
          objection_text: string
          objection_type?: string
          recording_id: string
          resolution_status?: string
          response_quality?: string
          seller_response_text?: string | null
          start_estimate?: number
        }
        Update: {
          client_turn_index?: number
          created_at?: string
          factors?: NonNullable<Json>
          id?: string
          objection_text?: string
          objection_type?: string
          recording_id?: string
          resolution_status?: string
          response_quality?: string
          seller_response_text?: string | null
          start_estimate?: number
        }
        Relationships: [
          {
            foreignKeyName: "call_objections_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      call_question_analysis: {
        Row: {
          avg_depth: number
          calculated_at: string
          closed_questions: number
          discovery_questions: number
          factors: NonNullable<Json>
          health: string
          id: string
          impact_questions: number
          leading_questions: number
          open_questions: number
          quality_score: number
          question_density: number
          recording_id: string
          total_questions: number
        }
        ComputedFields: never
        Insert: {
          avg_depth?: number
          calculated_at?: string
          closed_questions?: number
          discovery_questions?: number
          factors?: NonNullable<Json>
          health?: string
          id?: string
          impact_questions?: number
          leading_questions?: number
          open_questions?: number
          quality_score?: number
          question_density?: number
          recording_id: string
          total_questions?: number
        }
        Update: {
          avg_depth?: number
          calculated_at?: string
          closed_questions?: number
          discovery_questions?: number
          factors?: NonNullable<Json>
          health?: string
          id?: string
          impact_questions?: number
          leading_questions?: number
          open_questions?: number
          quality_score?: number
          question_density?: number
          recording_id?: string
          total_questions?: number
        }
        Relationships: [
          {
            foreignKeyName: "call_question_analysis_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: true
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      call_questions: {
        Row: {
          category: string
          created_at: string
          depth: number
          id: string
          recording_id: string
          start_estimate: number
          text: string
          turn_index: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          depth?: number
          id?: string
          recording_id: string
          start_estimate?: number
          text: string
          turn_index?: number
        }
        Update: {
          category?: string
          created_at?: string
          depth?: number
          id?: string
          recording_id?: string
          start_estimate?: number
          text?: string
          turn_index?: number
        }
        Relationships: [
          {
            foreignKeyName: "call_questions_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      call_recording_ingest_jobs: {
        Row: {
          attempts: number
          completed_at: string | null
          created_at: string
          id: string
          idempotency_key: string
          last_error: string | null
          last_error_at: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          next_attempt_at: string
          payload: NonNullable<Json>
          recording_id: string
          salesperson_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          idempotency_key: string
          last_error?: string | null
          last_error_at?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          next_attempt_at?: string
          payload: NonNullable<Json>
          recording_id: string
          salesperson_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          idempotency_key?: string
          last_error?: string | null
          last_error_at?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          next_attempt_at?: string
          payload?: NonNullable<Json>
          recording_id?: string
          salesperson_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      call_recordings: {
        Row: {
          action_items: NonNullable<Json>
          audio_url: string | null
          client_id: string | null
          created_at: string
          decisions: NonNullable<Json>
          diarization: Json | null
          diarized_at: string | null
          duration_seconds: number | null
          id: string
          interruptions_count: number | null
          key_topics: string[]
          longest_monologue_sec: number | null
          metadata: Json | null
          next_steps: NonNullable<Json>
          objections_summary: NonNullable<Json>
          participants: Json | null
          recorded_at: string
          sale_id: string | null
          salesperson_id: string
          sentiment: string | null
          status: string
          summarized_at: string | null
          summary: string | null
          talk_ratio_client: number | null
          talk_ratio_seller: number | null
          title: string
          transcribed_at: string | null
          transcript: string | null
          transcript_language: string | null
          transcript_tsv: unknown
          transcription_error: string | null
          turns_count: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_items?: NonNullable<Json>
          audio_url?: string | null
          client_id?: string | null
          created_at?: string
          decisions?: NonNullable<Json>
          diarization?: Json | null
          diarized_at?: string | null
          duration_seconds?: number | null
          id?: string
          interruptions_count?: number | null
          key_topics?: string[]
          longest_monologue_sec?: number | null
          metadata?: Json | null
          next_steps?: NonNullable<Json>
          objections_summary?: NonNullable<Json>
          participants?: Json | null
          recorded_at?: string
          sale_id?: string | null
          salesperson_id: string
          sentiment?: string | null
          status?: string
          summarized_at?: string | null
          summary?: string | null
          talk_ratio_client?: number | null
          talk_ratio_seller?: number | null
          title: string
          transcribed_at?: string | null
          transcript?: string | null
          transcript_language?: string | null
          transcript_tsv?: unknown
          transcription_error?: string | null
          turns_count?: number | null
          updated_at?: string
        }
        Update: {
          action_items?: NonNullable<Json>
          audio_url?: string | null
          client_id?: string | null
          created_at?: string
          decisions?: NonNullable<Json>
          diarization?: Json | null
          diarized_at?: string | null
          duration_seconds?: number | null
          id?: string
          interruptions_count?: number | null
          key_topics?: string[]
          longest_monologue_sec?: number | null
          metadata?: Json | null
          next_steps?: NonNullable<Json>
          objections_summary?: NonNullable<Json>
          participants?: Json | null
          recorded_at?: string
          sale_id?: string | null
          salesperson_id?: string
          sentiment?: string | null
          status?: string
          summarized_at?: string | null
          summary?: string | null
          talk_ratio_client?: number | null
          talk_ratio_seller?: number | null
          title?: string
          transcribed_at?: string | null
          transcript?: string | null
          transcript_language?: string | null
          transcript_tsv?: unknown
          transcription_error?: string | null
          turns_count?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_recordings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "call_recordings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_recordings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_recordings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_recordings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_recordings_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_recordings_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_recordings_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_recordings_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_recordings_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_recordings_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      call_sentiment_timeline: {
        Row: {
          confidence: number
          created_at: string
          end_sec: number
          excerpt: string | null
          id: string
          recording_id: string
          score: number
          segment_index: number
          sentiment: string
          speaker: string
          start_sec: number
        }
        ComputedFields: never
        Insert: {
          confidence?: number
          created_at?: string
          end_sec?: number
          excerpt?: string | null
          id?: string
          recording_id: string
          score?: number
          segment_index: number
          sentiment?: string
          speaker?: string
          start_sec?: number
        }
        Update: {
          confidence?: number
          created_at?: string
          end_sec?: number
          excerpt?: string | null
          id?: string
          recording_id?: string
          score?: number
          segment_index?: number
          sentiment?: string
          speaker?: string
          start_sec?: number
        }
        Relationships: [
          {
            foreignKeyName: "call_sentiment_timeline_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      call_transcripts: {
        Row: {
          ai_live_insights: Json | null
          created_at: string
          full_text: string
          id: string
          language: string | null
          recording_id: string
          segments: NonNullable<Json>
          word_count: number | null
        }
        ComputedFields: never
        Insert: {
          ai_live_insights?: Json | null
          created_at?: string
          full_text: string
          id?: string
          language?: string | null
          recording_id: string
          segments?: NonNullable<Json>
          word_count?: number | null
        }
        Update: {
          ai_live_insights?: Json | null
          created_at?: string
          full_text?: string
          id?: string
          language?: string | null
          recording_id?: string
          segments?: NonNullable<Json>
          word_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "call_transcripts_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_health_alerts: {
        Row: {
          alert_type: string
          created_at: string
          dedupe_bucket: string | null
          id: string
          job_id: string
          message: string
          metrics: NonNullable<Json>
          owner_id: string
          severity: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alert_type: string
          created_at?: string
          dedupe_bucket?: string | null
          id?: string
          job_id: string
          message: string
          metrics?: NonNullable<Json>
          owner_id: string
          severity?: string
          updated_at?: string
        }
        Update: {
          alert_type?: string
          created_at?: string
          dedupe_bucket?: string | null
          id?: string
          job_id?: string
          message?: string
          metrics?: NonNullable<Json>
          owner_id?: string
          severity?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_health_alerts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "email_bulk_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      category_metrics: {
        Row: {
          category: string
          created_at: string
          date: string
          id: string
          percentage: number
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          date: string
          id?: string
          percentage?: number
        }
        Update: {
          category?: string
          created_at?: string
          date?: string
          id?: string
          percentage?: number
        }
        Relationships: []
      }
      challenge_progress: {
        Row: {
          challenge_id: string
          completed_at: string | null
          created_at: string
          current_value: number
          id: string
          salesperson_id: string
          updated_at: string
          xp_claimed: boolean
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          completed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          salesperson_id: string
          updated_at?: string
          xp_claimed?: boolean
        }
        Update: {
          challenge_id?: string
          completed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          salesperson_id?: string
          updated_at?: string
          xp_claimed?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "challenge_progress_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "weekly_challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_progress_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_progress_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_progress_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_progress_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_credentials: {
        Row: {
          channel: string
          created_at: string
          credentials: NonNullable<Json>
          enabled: boolean
          from_number: string | null
          id: string
          label: string | null
          owner_id: string
          provider: string
          updated_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          credentials?: NonNullable<Json>
          enabled?: boolean
          from_number?: string | null
          id?: string
          label?: string | null
          owner_id: string
          provider: string
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          channel?: string
          created_at?: string
          credentials?: NonNullable<Json>
          enabled?: boolean
          from_number?: string | null
          id?: string
          label?: string | null
          owner_id?: string
          provider?: string
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      channel_interactions: {
        Row: {
          channel: string
          contact_info: string | null
          contact_name: string
          created_at: string
          deal_id: string | null
          direction: string
          id: string
          message_preview: string | null
          metadata: Json | null
          salesperson_id: string
          status: string | null
          template_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: string
          contact_info?: string | null
          contact_name: string
          created_at?: string
          deal_id?: string | null
          direction?: string
          id?: string
          message_preview?: string | null
          metadata?: Json | null
          salesperson_id: string
          status?: string | null
          template_id?: string | null
        }
        Update: {
          channel?: string
          contact_info?: string | null
          contact_name?: string
          created_at?: string
          deal_id?: string | null
          direction?: string
          id?: string
          message_preview?: string | null
          metadata?: Json | null
          salesperson_id?: string
          status?: string | null
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "channel_interactions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_interactions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_interactions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_interactions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_interactions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_interactions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_interactions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "message_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_conversations: {
        Row: {
          created_at: string
          id: string
          salesperson_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          salesperson_id: string
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          salesperson_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_conversations_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      churn_alert_settings: {
        Row: {
          auto_task_cooldown_hours: number
          auto_task_due_in_days: number
          auto_task_enabled: boolean
          auto_task_min_level: string
          auto_task_priority: string
          cooldown_hours: number
          email_enabled: boolean
          email_from: string | null
          email_provider: string
          email_recipients: string[]
          email_reply_to: string | null
          email_subject_template: string
          enabled: boolean
          id: boolean
          min_level: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_task_cooldown_hours?: number
          auto_task_due_in_days?: number
          auto_task_enabled?: boolean
          auto_task_min_level?: string
          auto_task_priority?: string
          cooldown_hours?: number
          email_enabled?: boolean
          email_from?: string | null
          email_provider?: string
          email_recipients?: string[]
          email_reply_to?: string | null
          email_subject_template?: string
          enabled?: boolean
          id?: boolean
          min_level?: string
          updated_at?: string
        }
        Update: {
          auto_task_cooldown_hours?: number
          auto_task_due_in_days?: number
          auto_task_enabled?: boolean
          auto_task_min_level?: string
          auto_task_priority?: string
          cooldown_hours?: number
          email_enabled?: boolean
          email_from?: string | null
          email_provider?: string
          email_recipients?: string[]
          email_reply_to?: string | null
          email_subject_template?: string
          enabled?: boolean
          id?: boolean
          min_level?: string
          updated_at?: string
        }
        Relationships: []
      }
      circuit_breaker_events: {
        Row: {
          circuit_name: string
          created_at: string
          details: Json | null
          event_type: string
          failure_count: number | null
          id: string
          new_state: string | null
          previous_state: string | null
        }
        ComputedFields: never
        Insert: {
          circuit_name: string
          created_at?: string
          details?: Json | null
          event_type: string
          failure_count?: number | null
          id?: string
          new_state?: string | null
          previous_state?: string | null
        }
        Update: {
          circuit_name?: string
          created_at?: string
          details?: Json | null
          event_type?: string
          failure_count?: number | null
          id?: string
          new_state?: string | null
          previous_state?: string | null
        }
        Relationships: []
      }
      client_churn_alerts_state: {
        Row: {
          client_name: string
          created_at: string
          id: string
          last_alerted_at: string
          last_days_since: number
          last_expected_interval_days: number | null
          last_level: string
          last_task_created_at: string | null
          last_task_id: string | null
          last_threshold_days: number | null
          salesperson_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_name: string
          created_at?: string
          id?: string
          last_alerted_at?: string
          last_days_since: number
          last_expected_interval_days?: number | null
          last_level: string
          last_task_created_at?: string | null
          last_task_id?: string | null
          last_threshold_days?: number | null
          salesperson_id: string
          updated_at?: string
        }
        Update: {
          client_name?: string
          created_at?: string
          id?: string
          last_alerted_at?: string
          last_days_since?: number
          last_expected_interval_days?: number | null
          last_level?: string
          last_task_created_at?: string | null
          last_task_id?: string | null
          last_threshold_days?: number | null
          salesperson_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_churn_alerts_state_last_task_id_fkey"
            columns: ["last_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_churn_alerts_state_last_task_id_fkey"
            columns: ["last_task_id"]
            isOneToOne: false
            referencedRelation: "tasks_active"
            referencedColumns: ["id"]
          },
        ]
      }
      client_interactions: {
        Row: {
          client_id: string | null
          content: string | null
          created_at: string | null
          id: string
          metadata: Json | null
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          type: string
          user_id?: string | null
        }
        Update: {
          client_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_interactions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "client_interactions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_interactions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_interactions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_interactions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_portfolio: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          client_id: string
          created_at: string
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          is_active: boolean | null
          last_purchase_date: string | null
          lead_source: string | null
          salesperson_id: string
          source: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          client_id: string
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_active?: boolean | null
          last_purchase_date?: string | null
          lead_source?: string | null
          salesperson_id: string
          source?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          client_id?: string
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_active?: boolean | null
          last_purchase_date?: string | null
          lead_source?: string | null
          salesperson_id?: string
          source?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_portfolio_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portfolio_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portfolio_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portfolio_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portfolio_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "client_portfolio_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portfolio_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portfolio_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portfolio_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portfolio_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portfolio_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portfolio_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portfolio_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      client_renewals: {
        Row: {
          client_id: string
          contract_end_date: string
          created_at: string | null
          id: string
          notes: string | null
          probability: number | null
          renewal_value: number | null
          risk_level: string | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          contract_end_date: string
          created_at?: string | null
          id?: string
          notes?: string | null
          probability?: number | null
          renewal_value?: number | null
          risk_level?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          client_id?: string
          contract_end_date?: string
          created_at?: string | null
          id?: string
          notes?: string | null
          probability?: number | null
          renewal_value?: number | null
          risk_level?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_renewals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "client_renewals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_renewals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_renewals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_renewals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          activated_at: string | null
          cnpj: string | null
          company: string | null
          created_at: string
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          eh_teste: boolean
          email: string | null
          email_verified: boolean | null
          id: string
          is_activated: boolean | null
          last_enrichment_id: string | null
          last_interaction_at: string | null
          lat: number | null
          lead_score: number | null
          lead_source: string | null
          lng: number | null
          name: string
          phone: string | null
          phone_verified: boolean | null
          ramo_atividade: string | null
          singu_empresa_id: string | null
          total_value: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          cnpj?: string | null
          company?: string | null
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          eh_teste?: boolean
          email?: string | null
          email_verified?: boolean | null
          id?: string
          is_activated?: boolean | null
          last_enrichment_id?: string | null
          last_interaction_at?: string | null
          lat?: number | null
          lead_score?: number | null
          lead_source?: string | null
          lng?: number | null
          name: string
          phone?: string | null
          phone_verified?: boolean | null
          ramo_atividade?: string | null
          singu_empresa_id?: string | null
          total_value?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          activated_at?: string | null
          cnpj?: string | null
          company?: string | null
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          eh_teste?: boolean
          email?: string | null
          email_verified?: boolean | null
          id?: string
          is_activated?: boolean | null
          last_enrichment_id?: string | null
          last_interaction_at?: string | null
          lat?: number | null
          lead_score?: number | null
          lead_source?: string | null
          lng?: number | null
          name?: string
          phone?: string | null
          phone_verified?: boolean | null
          ramo_atividade?: string | null
          singu_empresa_id?: string | null
          total_value?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      coaching_actions: {
        Row: {
          accepted_at: string | null
          category: string
          created_at: string
          created_by_ai: boolean
          id: string
          manager_note: string | null
          quote: string | null
          recording_id: string
          salesperson_id: string
          severity: string
          status: string
          timestamp_sec: number | null
          tip: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          category?: string
          created_at?: string
          created_by_ai?: boolean
          id?: string
          manager_note?: string | null
          quote?: string | null
          recording_id: string
          salesperson_id: string
          severity?: string
          status?: string
          timestamp_sec?: number | null
          tip: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          category?: string
          created_at?: string
          created_by_ai?: boolean
          id?: string
          manager_note?: string | null
          quote?: string | null
          recording_id?: string
          salesperson_id?: string
          severity?: string
          status?: string
          timestamp_sec?: number | null
          tip?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coaching_actions_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_actions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_actions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_actions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_actions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      coaching_opportunities: {
        Row: {
          current_value: number
          detected_at: string
          gap_pct: number | null
          id: string
          metric_key: string
          metric_label: string
          priority: number
          recommended_action: string | null
          salesperson_id: string
          severity: string
          skill_focus: string
          team_benchmark: number
        }
        ComputedFields: never
        Insert: {
          current_value?: number
          detected_at?: string
          gap_pct?: never
          id?: string
          metric_key: string
          metric_label: string
          priority?: number
          recommended_action?: string | null
          salesperson_id: string
          severity?: string
          skill_focus: string
          team_benchmark?: number
        }
        Update: {
          current_value?: number
          detected_at?: string
          gap_pct?: never
          id?: string
          metric_key?: string
          metric_label?: string
          priority?: number
          recommended_action?: string | null
          salesperson_id?: string
          severity?: string
          skill_focus?: string
          team_benchmark?: number
        }
        Relationships: [
          {
            foreignKeyName: "coaching_opportunities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_opportunities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_opportunities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_opportunities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      coaching_scorecard_config: {
        Row: {
          created_at: string | null
          description: string | null
          dimension_name: string
          id: string
          is_active: boolean | null
          updated_at: string
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          dimension_name: string
          id?: string
          is_active?: boolean | null
          updated_at?: string
          weight?: number | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          dimension_name?: string
          id?: string
          is_active?: boolean | null
          updated_at?: string
          weight?: number | null
        }
        Relationships: []
      }
      coaching_sessions: {
        Row: {
          action_items: NonNullable<Json>
          agenda: NonNullable<Json>
          coach_id: string
          completed_at: string | null
          created_at: string
          duration_min: number
          focus_skills: string[]
          id: string
          notes: string | null
          outcome_rating: number | null
          salesperson_id: string
          scheduled_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_items?: NonNullable<Json>
          agenda?: NonNullable<Json>
          coach_id: string
          completed_at?: string | null
          created_at?: string
          duration_min?: number
          focus_skills?: string[]
          id?: string
          notes?: string | null
          outcome_rating?: number | null
          salesperson_id: string
          scheduled_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          action_items?: NonNullable<Json>
          agenda?: NonNullable<Json>
          coach_id?: string
          completed_at?: string | null
          created_at?: string
          duration_min?: number
          focus_skills?: string[]
          id?: string
          notes?: string | null
          outcome_rating?: number | null
          salesperson_id?: string
          scheduled_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coaching_sessions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_sessions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_sessions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_sessions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      coaching_skill_benchmarks: {
        Row: {
          computed_at: string
          id: string
          metric_key: string
          sample_size: number
          team_avg: number
          top_quartile: number
        }
        ComputedFields: never
        Insert: {
          computed_at?: string
          id?: string
          metric_key: string
          sample_size?: number
          team_avg?: number
          top_quartile?: number
        }
        Update: {
          computed_at?: string
          id?: string
          metric_key?: string
          sample_size?: number
          team_avg?: number
          top_quartile?: number
        }
        Relationships: []
      }
      cohort_analyses: {
        Row: {
          cohort_field: string
          config: NonNullable<Json>
          created_at: string
          description: string | null
          id: string
          metric_field: string
          name: string
          owner_id: string
          period_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cohort_field?: string
          config?: NonNullable<Json>
          created_at?: string
          description?: string | null
          id?: string
          metric_field?: string
          name: string
          owner_id: string
          period_type?: string
          updated_at?: string
        }
        Update: {
          cohort_field?: string
          config?: NonNullable<Json>
          created_at?: string
          description?: string | null
          id?: string
          metric_field?: string
          name?: string
          owner_id?: string
          period_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      collectible_badges: {
        Row: {
          category: string
          created_at: string
          description: string | null
          icon: string
          id: string
          name: string
          rarity: string
          unlock_condition: string
          unlock_threshold: number
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          name: string
          rarity?: string
          unlock_condition: string
          unlock_threshold?: number
          xp_reward?: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          name?: string
          rarity?: string
          unlock_condition?: string
          unlock_threshold?: number
          xp_reward?: number
        }
        Relationships: []
      }
      combo_tracking: {
        Row: {
          actions_count: number
          combo_date: string
          created_at: string
          current_multiplier: number
          current_tier: number
          id: string
          max_tier_today: number
          salesperson_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actions_count?: number
          combo_date?: string
          created_at?: string
          current_multiplier?: number
          current_tier?: number
          id?: string
          max_tier_today?: number
          salesperson_id: string
          updated_at?: string
        }
        Update: {
          actions_count?: number
          combo_date?: string
          created_at?: string
          current_multiplier?: number
          current_tier?: number
          id?: string
          max_tier_today?: number
          salesperson_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "combo_tracking_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combo_tracking_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combo_tracking_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combo_tracking_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      comercial_alcada_desconto: {
        Row: {
          criado_em: string
          criado_por: string | null
          id: string
          motivo: string | null
          percentual: number
          salesperson_id: string | null
          vigencia_fim: string | null
          vigencia_inicio: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          id?: string
          motivo?: string | null
          percentual: number
          salesperson_id?: string | null
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          id?: string
          motivo?: string | null
          percentual?: number
          salesperson_id?: string | null
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Relationships: [
          {
            foreignKeyName: "comercial_alcada_desconto_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comercial_alcada_desconto_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comercial_alcada_desconto_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comercial_alcada_desconto_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      comercial_alcada_desconto_historico: {
        Row: {
          acao: string
          alcada_id: string
          ator_id: string | null
          id: string
          motivo: string | null
          percentual: number | null
          percentual_anterior: number | null
          registrado_em: string
          salesperson_id: string | null
          vigencia_fim: string | null
          vigencia_inicio: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          alcada_id: string
          ator_id?: string | null
          id?: string
          motivo?: string | null
          percentual?: number | null
          percentual_anterior?: number | null
          registrado_em?: string
          salesperson_id?: string | null
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Update: {
          acao?: string
          alcada_id?: string
          ator_id?: string | null
          id?: string
          motivo?: string | null
          percentual?: number | null
          percentual_anterior?: number | null
          registrado_em?: string
          salesperson_id?: string | null
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Relationships: []
      }
      comercial_excecao: {
        Row: {
          created_at: string
          decidido_em: string | null
          decidido_por: string | null
          decisao: string | null
          id: string
          motivo: string
          observacao: string | null
          referencia_id: string | null
          solicitado_por: string | null
          tipo: string
          valor_referencia: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decidido_em?: string | null
          decidido_por?: string | null
          decisao?: string | null
          id?: string
          motivo: string
          observacao?: string | null
          referencia_id?: string | null
          solicitado_por?: string | null
          tipo: string
          valor_referencia?: number | null
        }
        Update: {
          created_at?: string
          decidido_em?: string | null
          decidido_por?: string | null
          decisao?: string | null
          id?: string
          motivo?: string
          observacao?: string | null
          referencia_id?: string | null
          solicitado_por?: string | null
          tipo?: string
          valor_referencia?: number | null
        }
        Relationships: []
      }
      comercial_excecao_historico: {
        Row: {
          acao: string
          antes: Json | null
          depois: Json | null
          em: string
          excecao_id: string
          id: string
          por: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          antes?: Json | null
          depois?: Json | null
          em?: string
          excecao_id: string
          id?: string
          por?: string | null
        }
        Update: {
          acao?: string
          antes?: Json | null
          depois?: Json | null
          em?: string
          excecao_id?: string
          id?: string
          por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comercial_excecao_historico_excecao_id_fkey"
            columns: ["excecao_id"]
            isOneToOne: false
            referencedRelation: "comercial_excecao"
            referencedColumns: ["id"]
          },
        ]
      }
      comercial_parametro_orcamento: {
        Row: {
          alteracao_aprovacao_horas: number
          alteracao_aprovacao_modo: string
          criado_em: string
          criado_por: string | null
          id: number
          motivo: string | null
          pedido_minimo: number
          pedido_minimo_modo: string
          validade_dias: number
        }
        ComputedFields: never
        Insert: {
          alteracao_aprovacao_horas?: number
          alteracao_aprovacao_modo?: string
          criado_em?: string
          criado_por?: string | null
          id?: never
          motivo?: string | null
          pedido_minimo: number
          pedido_minimo_modo: string
          validade_dias: number
        }
        Update: {
          alteracao_aprovacao_horas?: number
          alteracao_aprovacao_modo?: string
          criado_em?: string
          criado_por?: string | null
          id?: never
          motivo?: string | null
          pedido_minimo?: number
          pedido_minimo_modo?: string
          validade_dias?: number
        }
        Relationships: []
      }
      comercial_periodo_pico: {
        Row: {
          ativo: boolean
          created_at: string
          fim: string
          folga_dias: number
          id: string
          inicio: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          fim: string
          folga_dias?: number
          id?: string
          inicio: string
          nome: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          fim?: string
          folga_dias?: number
          id?: string
          inicio?: string
          nome?: string
        }
        Relationships: []
      }
      comercial_politica: {
        Row: {
          arquivada_em: string | null
          arquivada_motivo: string | null
          arquivada_por: string | null
          created_at: string
          created_by: string | null
          id: string
          nome: string
          situacao: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivada_em?: string | null
          arquivada_motivo?: string | null
          arquivada_por?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          nome: string
          situacao?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          arquivada_em?: string | null
          arquivada_motivo?: string | null
          arquivada_por?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          nome?: string
          situacao?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      comercial_politica_avaliacao: {
        Row: {
          created_at: string
          fatos: NonNullable<Json>
          id: string
          referencia_id: string | null
          regra_indice: number | null
          resultado: NonNullable<Json>
          solicitado_por: string | null
          tipo: string
          versao_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fatos: NonNullable<Json>
          id?: string
          referencia_id?: string | null
          regra_indice?: number | null
          resultado: NonNullable<Json>
          solicitado_por?: string | null
          tipo: string
          versao_id?: string | null
        }
        Update: {
          created_at?: string
          fatos?: NonNullable<Json>
          id?: string
          referencia_id?: string | null
          regra_indice?: number | null
          resultado?: NonNullable<Json>
          solicitado_por?: string | null
          tipo?: string
          versao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comercial_politica_avaliacao_versao_id_fkey"
            columns: ["versao_id"]
            isOneToOne: false
            referencedRelation: "comercial_politica_versao"
            referencedColumns: ["id"]
          },
        ]
      }
      comercial_politica_versao: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          numero: number
          politica_id: string
          publicada_em: string | null
          publicada_por: string | null
          regras: NonNullable<Json>
          situacao: string
          tipo: string
          vigencia_fim: string | null
          vigencia_inicio: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          numero: number
          politica_id: string
          publicada_em?: string | null
          publicada_por?: string | null
          regras?: NonNullable<Json>
          situacao?: string
          tipo: string
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          numero?: number
          politica_id?: string
          publicada_em?: string | null
          publicada_por?: string | null
          regras?: NonNullable<Json>
          situacao?: string
          tipo?: string
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comercial_politica_versao_politica_id_fkey"
            columns: ["politica_id"]
            isOneToOne: false
            referencedRelation: "comercial_politica"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_approval_requests: {
        Row: {
          approved_at: string | null
          approver_id: string | null
          competence_month: string
          created_at: string | null
          effective_at: string | null
          entity_id: string | null
          id: string
          justification: string | null
          new_values: NonNullable<Json>
          old_values: Json | null
          requester_id: string | null
          status: string
          type: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approver_id?: string | null
          competence_month: string
          created_at?: string | null
          effective_at?: string | null
          entity_id?: string | null
          id?: string
          justification?: string | null
          new_values: NonNullable<Json>
          old_values?: Json | null
          requester_id?: string | null
          status?: string
          type: string
          updated_at?: string | null
        }
        Update: {
          approved_at?: string | null
          approver_id?: string | null
          competence_month?: string
          created_at?: string | null
          effective_at?: string | null
          entity_id?: string | null
          id?: string
          justification?: string | null
          new_values?: NonNullable<Json>
          old_values?: Json | null
          requester_id?: string | null
          status?: string
          type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      commission_bonus_awards: {
        Row: {
          admin_notes: string | null
          awarded_at: string
          base_amount: number | null
          bonus_id: string
          bonus_kind: string
          bonus_percentage: number | null
          computed_amount: number
          created_at: string
          id: string
          paid_at: string | null
          period_month: string
          salesperson_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          awarded_at?: string
          base_amount?: number | null
          bonus_id: string
          bonus_kind: string
          bonus_percentage?: number | null
          computed_amount?: number
          created_at?: string
          id?: string
          paid_at?: string | null
          period_month: string
          salesperson_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          awarded_at?: string
          base_amount?: number | null
          bonus_id?: string
          bonus_kind?: string
          bonus_percentage?: number | null
          computed_amount?: number
          created_at?: string
          id?: string
          paid_at?: string | null
          period_month?: string
          salesperson_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_bonus_awards_bonus_id_fkey"
            columns: ["bonus_id"]
            isOneToOne: false
            referencedRelation: "commission_bonuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_bonus_awards_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_bonus_awards_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_bonus_awards_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_bonus_awards_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_bonuses: {
        Row: {
          bonus_amount: number
          bonus_kind: string
          bonus_type: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          priority: number
          salesperson_id: string | null
          trigger_condition: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bonus_amount?: number
          bonus_kind?: string
          bonus_type: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          priority?: number
          salesperson_id?: string | null
          trigger_condition?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          bonus_amount?: number
          bonus_kind?: string
          bonus_type?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          priority?: number
          salesperson_id?: string | null
          trigger_condition?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_bonuses_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_bonuses_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_bonuses_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_bonuses_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_rules: {
        Row: {
          category: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          max_amount: number | null
          min_amount: number | null
          name: string
          percentage: number
          priority: number
          salesperson_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          max_amount?: number | null
          min_amount?: number | null
          name: string
          percentage?: number
          priority?: number
          salesperson_id?: string | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          max_amount?: number | null
          min_amount?: number | null
          name?: string
          percentage?: number
          priority?: number
          salesperson_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_rules_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_rules_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_rules_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_rules_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      commissions: {
        Row: {
          alerta_financeiro_em: string | null
          approved_at: string | null
          approved_by: string | null
          base_amount: number
          commission_amount: number
          confirmada_pelo_sistema: boolean
          created_at: string
          eh_teste: boolean
          fica_firme_em: string | null
          firme_em: string | null
          id: string
          is_first_sale: boolean | null
          needs_review: boolean
          paid_at: string | null
          paid_by: string | null
          payment_notes: string | null
          pedido_id: string | null
          percentage: number
          review_reason: string | null
          rule_id: string | null
          sale_id: string
          salesperson_id: string
          sdr_commission_amount: number | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alerta_financeiro_em?: string | null
          approved_at?: string | null
          approved_by?: string | null
          base_amount: number
          commission_amount: number
          confirmada_pelo_sistema?: boolean
          created_at?: string
          eh_teste?: boolean
          fica_firme_em?: string | null
          firme_em?: string | null
          id?: string
          is_first_sale?: boolean | null
          needs_review?: boolean
          paid_at?: string | null
          paid_by?: string | null
          payment_notes?: string | null
          pedido_id?: string | null
          percentage: number
          review_reason?: string | null
          rule_id?: string | null
          sale_id: string
          salesperson_id: string
          sdr_commission_amount?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          alerta_financeiro_em?: string | null
          approved_at?: string | null
          approved_by?: string | null
          base_amount?: number
          commission_amount?: number
          confirmada_pelo_sistema?: boolean
          created_at?: string
          eh_teste?: boolean
          fica_firme_em?: string | null
          firme_em?: string | null
          id?: string
          is_first_sale?: boolean | null
          needs_review?: boolean
          paid_at?: string | null
          paid_by?: string | null
          payment_notes?: string | null
          pedido_id?: string | null
          percentage?: number
          review_reason?: string | null
          rule_id?: string | null
          sale_id?: string
          salesperson_id?: string
          sdr_commission_amount?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commissions_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "vw_pedidos_reais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "commission_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      committee_coverage_history: {
        Row: {
          coverage_score: number
          gaps: NonNullable<Json>
          id: string
          sale_id: string
          snapshot_at: string
          stakeholder_count: number
          tier: string
        }
        ComputedFields: never
        Insert: {
          coverage_score?: number
          gaps?: NonNullable<Json>
          id?: string
          sale_id: string
          snapshot_at?: string
          stakeholder_count?: number
          tier?: string
        }
        Update: {
          coverage_score?: number
          gaps?: NonNullable<Json>
          id?: string
          sale_id?: string
          snapshot_at?: string
          stakeholder_count?: number
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "committee_coverage_history_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "committee_coverage_history_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      committee_extraction_runs: {
        Row: {
          confidence: number
          created_at: string
          created_count: number
          extracted_count: number
          id: string
          raw_output: NonNullable<Json>
          recording_id: string | null
          sale_id: string | null
          updated_count: number
        }
        ComputedFields: never
        Insert: {
          confidence?: number
          created_at?: string
          created_count?: number
          extracted_count?: number
          id?: string
          raw_output?: NonNullable<Json>
          recording_id?: string | null
          sale_id?: string | null
          updated_count?: number
        }
        Update: {
          confidence?: number
          created_at?: string
          created_count?: number
          extracted_count?: number
          id?: string
          raw_output?: NonNullable<Json>
          recording_id?: string | null
          sale_id?: string | null
          updated_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "committee_extraction_runs_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "committee_extraction_runs_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "committee_extraction_runs_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      competitive_chat_messages: {
        Row: {
          created_at: string
          id: string
          matchup_id: string | null
          message: string
          message_type: string
          reactions: Json | null
          salesperson_id: string
          squad_id: string | null
          target_salesperson_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          matchup_id?: string | null
          message: string
          message_type?: string
          reactions?: Json | null
          salesperson_id: string
          squad_id?: string | null
          target_salesperson_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          matchup_id?: string | null
          message?: string
          message_type?: string
          reactions?: Json | null
          salesperson_id?: string
          squad_id?: string | null
          target_salesperson_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "competitive_chat_messages_matchup_id_fkey"
            columns: ["matchup_id"]
            isOneToOne: false
            referencedRelation: "weekly_matchups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitive_chat_messages_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitive_chat_messages_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitive_chat_messages_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitive_chat_messages_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitive_chat_messages_target_salesperson_id_fkey"
            columns: ["target_salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitive_chat_messages_target_salesperson_id_fkey"
            columns: ["target_salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitive_chat_messages_target_salesperson_id_fkey"
            columns: ["target_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitive_chat_messages_target_salesperson_id_fkey"
            columns: ["target_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      competitive_seasons: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          metadata: Json | null
          name: string
          season_number: number
          starts_at: string
          status: string
          xp_multiplier: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          metadata?: Json | null
          name: string
          season_number?: number
          starts_at: string
          status?: string
          xp_multiplier?: number
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          metadata?: Json | null
          name?: string
          season_number?: number
          starts_at?: string
          status?: string
          xp_multiplier?: number
        }
        Relationships: []
      }
      competitor_mentions: {
        Row: {
          battle_card_id: string | null
          competitor_id: string | null
          competitor_name: string
          context_snippet: string | null
          created_at: string
          id: string
          recording_id: string
          timestamp_sec: number | null
        }
        ComputedFields: never
        Insert: {
          battle_card_id?: string | null
          competitor_id?: string | null
          competitor_name: string
          context_snippet?: string | null
          created_at?: string
          id?: string
          recording_id: string
          timestamp_sec?: number | null
        }
        Update: {
          battle_card_id?: string | null
          competitor_id?: string | null
          competitor_name?: string
          context_snippet?: string | null
          created_at?: string
          id?: string
          recording_id?: string
          timestamp_sec?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "competitor_mentions_competitor_id_fkey"
            columns: ["competitor_id"]
            isOneToOne: false
            referencedRelation: "competitors_registry"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitor_mentions_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      competitors_pricing: {
        Row: {
          competitor_id: string | null
          id: string
          is_promotion: boolean | null
          price: number
          product_id: string | null
          recorded_at: string | null
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          competitor_id?: string | null
          id?: string
          is_promotion?: boolean | null
          price: number
          product_id?: string | null
          recorded_at?: string | null
          source_url?: string | null
        }
        Update: {
          competitor_id?: string | null
          id?: string
          is_promotion?: boolean | null
          price?: number
          product_id?: string | null
          recorded_at?: string | null
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "competitors_pricing_competitor_id_fkey"
            columns: ["competitor_id"]
            isOneToOne: false
            referencedRelation: "competitors_registry"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitors_pricing_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitors_pricing_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
        ]
      }
      competitors_registry: {
        Row: {
          aliases: string[]
          created_at: string
          default_battle_card_id: string | null
          id: string
          is_active: boolean
          name: string
          owner_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          created_at?: string
          default_battle_card_id?: string | null
          id?: string
          is_active?: boolean
          name: string
          owner_id?: string | null
          updated_at?: string
        }
        Update: {
          aliases?: string[]
          created_at?: string
          default_battle_card_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
          owner_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      consent_records: {
        Row: {
          created_at: string
          granted_at: string
          granted_by: string | null
          id: string
          legal_basis: string
          metadata: NonNullable<Json>
          purpose: string
          revoked_at: string | null
          source: string | null
          subject_client_id: string | null
          subject_email: string | null
          subject_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_at?: string
          granted_by?: string | null
          id?: string
          legal_basis?: string
          metadata?: NonNullable<Json>
          purpose: string
          revoked_at?: string | null
          source?: string | null
          subject_client_id?: string | null
          subject_email?: string | null
          subject_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          granted_at?: string
          granted_by?: string | null
          id?: string
          legal_basis?: string
          metadata?: NonNullable<Json>
          purpose?: string
          revoked_at?: string | null
          source?: string | null
          subject_client_id?: string | null
          subject_email?: string | null
          subject_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consent_records_subject_client_id_fkey"
            columns: ["subject_client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "consent_records_subject_client_id_fkey"
            columns: ["subject_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consent_records_subject_client_id_fkey"
            columns: ["subject_client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consent_records_subject_client_id_fkey"
            columns: ["subject_client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consent_records_subject_client_id_fkey"
            columns: ["subject_client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_engagement_score: {
        Row: {
          contact_id: string
          contact_type: string
          decay_applied_at: string
          id: string
          last_signal_at: string | null
          score: number
          tier: string
          total_clicks: number
          total_opens: number
          total_replies: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          contact_type: string
          decay_applied_at?: string
          id?: string
          last_signal_at?: string | null
          score?: number
          tier?: string
          total_clicks?: number
          total_opens?: number
          total_replies?: number
          updated_at?: string
        }
        Update: {
          contact_id?: string
          contact_type?: string
          decay_applied_at?: string
          id?: string
          last_signal_at?: string | null
          score?: number
          tier?: string
          total_clicks?: number
          total_opens?: number
          total_replies?: number
          updated_at?: string
        }
        Relationships: []
      }
      contact_send_time_profile: {
        Row: {
          clicks: number
          contact_id: string
          contact_type: string
          day_of_week: number
          hour_of_day: number
          id: string
          opens: number
          replies: number
          score: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number
          contact_id: string
          contact_type: string
          day_of_week: number
          hour_of_day: number
          id?: string
          opens?: number
          replies?: number
          score?: never
          updated_at?: string
        }
        Update: {
          clicks?: number
          contact_id?: string
          contact_type?: string
          day_of_week?: number
          hour_of_day?: number
          id?: string
          opens?: number
          replies?: number
          score?: never
          updated_at?: string
        }
        Relationships: []
      }
      contratos_produzidos: {
        Row: {
          chave_negocio: string | null
          criado_em: string
          dono: string
          tipo: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          chave_negocio?: string | null
          criado_em?: string
          dono: string
          tipo: string
          versao?: number
        }
        Update: {
          chave_negocio?: string | null
          criado_em?: string
          dono?: string
          tipo?: string
          versao?: number
        }
        Relationships: []
      }
      conversation_analyses: {
        Row: {
          ai_model: string | null
          analyzed_by: string | null
          buying_signals: string[]
          client_id: string | null
          created_at: string
          decision_makers: string[]
          id: string
          next_steps: NonNullable<Json>
          objections: NonNullable<Json>
          risk_signals: string[]
          sale_id: string | null
          sentiment: string
          source: string
          summary: string | null
          transcript: string
        }
        ComputedFields: never
        Insert: {
          ai_model?: string | null
          analyzed_by?: string | null
          buying_signals?: string[]
          client_id?: string | null
          created_at?: string
          decision_makers?: string[]
          id?: string
          next_steps?: NonNullable<Json>
          objections?: NonNullable<Json>
          risk_signals?: string[]
          sale_id?: string | null
          sentiment?: string
          source: string
          summary?: string | null
          transcript: string
        }
        Update: {
          ai_model?: string | null
          analyzed_by?: string | null
          buying_signals?: string[]
          client_id?: string | null
          created_at?: string
          decision_makers?: string[]
          id?: string
          next_steps?: NonNullable<Json>
          objections?: NonNullable<Json>
          risk_signals?: string[]
          sale_id?: string | null
          sentiment?: string
          source?: string
          summary?: string | null
          transcript?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_analyses_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_analyses_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_outbox: {
        Row: {
          attempts: number
          created_at: string
          delivered_at: string | null
          event: string
          id: string
          last_error: string | null
          next_attempt_at: string
          order_id: string
          payload: NonNullable<Json>
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          event?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          order_id: string
          payload: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          event?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          order_id?: string
          payload?: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_outbox_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_outbox_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "vw_pedidos_reais"
            referencedColumns: ["id"]
          },
        ]
      }
      critical_moment_notifications: {
        Row: {
          created_at: string
          delivered: boolean
          id: string
          moment_id: string
          read_at: string | null
          recipient_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivered?: boolean
          id?: string
          moment_id: string
          read_at?: string | null
          recipient_user_id: string
        }
        Update: {
          created_at?: string
          delivered?: boolean
          id?: string
          moment_id?: string
          read_at?: string | null
          recipient_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "critical_moment_notifications_moment_id_fkey"
            columns: ["moment_id"]
            isOneToOne: false
            referencedRelation: "call_critical_moments"
            referencedColumns: ["id"]
          },
        ]
      }
      cron_failure_alerts: {
        Row: {
          alerted_at: string
          created_at: string
          id: string
          jobid: number
          jobname: string | null
          notified_admin_count: number
          return_message: string | null
          start_time: string
          status: string
        }
        ComputedFields: never
        Insert: {
          alerted_at?: string
          created_at?: string
          id?: string
          jobid: number
          jobname?: string | null
          notified_admin_count?: number
          return_message?: string | null
          start_time: string
          status: string
        }
        Update: {
          alerted_at?: string
          created_at?: string
          id?: string
          jobid?: number
          jobname?: string | null
          notified_admin_count?: number
          return_message?: string | null
          start_time?: string
          status?: string
        }
        Relationships: []
      }
      cron_job_last_run: {
        Row: {
          jobid: number
          last_start: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          jobid: number
          last_start: string
          updated_at?: string
        }
        Update: {
          jobid?: number
          last_start?: string
          updated_at?: string
        }
        Relationships: []
      }
      cron_job_last_run_cursor: {
        Row: {
          id: boolean
          last_runid: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          last_runid?: number
          updated_at?: string
        }
        Update: {
          id?: boolean
          last_runid?: number
          updated_at?: string
        }
        Relationships: []
      }
      cs_tickets: {
        Row: {
          assigned_to: string | null
          client_id: string | null
          created_at: string | null
          description: string | null
          external_id: string | null
          id: string
          priority: string | null
          source: string | null
          status: string | null
          subject: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          client_id?: string | null
          created_at?: string | null
          description?: string | null
          external_id?: string | null
          id?: string
          priority?: string | null
          source?: string | null
          status?: string | null
          subject: string
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          client_id?: string | null
          created_at?: string | null
          description?: string | null
          external_id?: string | null
          id?: string
          priority?: string | null
          source?: string | null
          status?: string | null
          subject?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cs_tickets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "cs_tickets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cs_tickets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cs_tickets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cs_tickets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      csat_ces_surveys: {
        Row: {
          account_id: string | null
          comment: string | null
          contact_email: string | null
          id: string
          metadata: NonNullable<Json>
          responded_at: string | null
          score: number | null
          sent_at: string
          survey_type: Database["public"]["Enums"]["cs_survey_type"]
          trigger_event: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          comment?: string | null
          contact_email?: string | null
          id?: string
          metadata?: NonNullable<Json>
          responded_at?: string | null
          score?: number | null
          sent_at?: string
          survey_type?: Database["public"]["Enums"]["cs_survey_type"]
          trigger_event?: string | null
        }
        Update: {
          account_id?: string | null
          comment?: string | null
          contact_email?: string | null
          id?: string
          metadata?: NonNullable<Json>
          responded_at?: string | null
          score?: number | null
          sent_at?: string
          survey_type?: Database["public"]["Enums"]["cs_survey_type"]
          trigger_event?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "csat_ces_surveys_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      csp_violation_reports: {
        Row: {
          blocked_uri: string | null
          disposition: string | null
          document_uri: string | null
          effective_directive: string | null
          fingerprint: string
          first_seen_at: string
          id: string
          last_seen_at: string
          line_number: number | null
          occurrences: number
          page_url: string
          sample: string | null
          source_file: string | null
          user_agent: string | null
          violated_directive: string | null
        }
        ComputedFields: never
        Insert: {
          blocked_uri?: string | null
          disposition?: string | null
          document_uri?: string | null
          effective_directive?: string | null
          fingerprint: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          line_number?: number | null
          occurrences?: number
          page_url: string
          sample?: string | null
          source_file?: string | null
          user_agent?: string | null
          violated_directive?: string | null
        }
        Update: {
          blocked_uri?: string | null
          disposition?: string | null
          document_uri?: string | null
          effective_directive?: string | null
          fingerprint?: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          line_number?: number | null
          occurrences?: number
          page_url?: string
          sample?: string | null
          source_file?: string | null
          user_agent?: string | null
          violated_directive?: string | null
        }
        Relationships: []
      }
      custom_reports: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          description: string | null
          entity: string
          id: string
          is_shared: boolean
          name: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          description?: string | null
          entity: string
          id?: string
          is_shared?: boolean
          name: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          description?: string | null
          entity?: string
          id?: string
          is_shared?: boolean
          name?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_challenge_progress: {
        Row: {
          challenge_id: string
          completed_at: string | null
          created_at: string
          current_value: number
          id: string
          salesperson_id: string
          updated_at: string
          xp_claimed: boolean
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          completed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          salesperson_id: string
          updated_at?: string
          xp_claimed?: boolean
        }
        Update: {
          challenge_id?: string
          completed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          salesperson_id?: string
          updated_at?: string
          xp_claimed?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "daily_challenge_progress_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "daily_challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_challenge_progress_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_challenge_progress_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_challenge_progress_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_challenge_progress_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_challenge_rotations: {
        Row: {
          challenge_date: string
          rotated_at: string
        }
        ComputedFields: never
        Insert: {
          challenge_date: string
          rotated_at?: string
        }
        Update: {
          challenge_date?: string
          rotated_at?: string
        }
        Relationships: []
      }
      daily_challenges: {
        Row: {
          challenge_date: string
          challenge_type: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          target_value: number
          title: string
          updated_at: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          challenge_date?: string
          challenge_type?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          target_value?: number
          title: string
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          challenge_date?: string
          challenge_type?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          target_value?: number
          title?: string
          updated_at?: string
          xp_reward?: number
        }
        Relationships: []
      }
      daily_metrics: {
        Row: {
          avg_ticket: number
          conversion_rate: number
          created_at: string
          date: string
          id: string
          new_clients: number
          revenue: number
          revenue_goal: number
          total_sales: number
        }
        ComputedFields: never
        Insert: {
          avg_ticket?: number
          conversion_rate?: number
          created_at?: string
          date: string
          id?: string
          new_clients?: number
          revenue?: number
          revenue_goal?: number
          total_sales?: number
        }
        Update: {
          avg_ticket?: number
          conversion_rate?: number
          created_at?: string
          date?: string
          id?: string
          new_clients?: number
          revenue?: number
          revenue_goal?: number
          total_sales?: number
        }
        Relationships: []
      }
      daily_streak_achievements: {
        Row: {
          achieved_at: string
          created_at: string
          id: string
          salesperson_id: string
          streak_count: number
          streak_type: string
          xp_awarded: number
        }
        ComputedFields: never
        Insert: {
          achieved_at?: string
          created_at?: string
          id?: string
          salesperson_id: string
          streak_count: number
          streak_type: string
          xp_awarded?: number
        }
        Update: {
          achieved_at?: string
          created_at?: string
          id?: string
          salesperson_id?: string
          streak_count?: number
          streak_type?: string
          xp_awarded?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_streak_achievements_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_streak_achievements_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_streak_achievements_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_streak_achievements_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      dashboard_layouts: {
        Row: {
          created_at: string
          id: string
          layout_config: NonNullable<Json>
          salesperson_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          layout_config?: NonNullable<Json>
          salesperson_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          layout_config?: NonNullable<Json>
          salesperson_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dashboard_layouts_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dashboard_layouts_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dashboard_layouts_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dashboard_layouts_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      data_access_log: {
        Row: {
          action: string
          created_at: string | null
          id: string
          record_id: string | null
          table_name: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          record_id?: string | null
          table_name: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          record_id?: string | null
          table_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      data_retention_policies: {
        Row: {
          created_at: string
          enabled: boolean
          notes: string | null
          retention_days: number
          table_name: string
          ts_column: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          notes?: string | null
          retention_days: number
          table_name: string
          ts_column?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          notes?: string | null
          retention_days?: number
          table_name?: string
          ts_column?: string
          updated_at?: string
        }
        Relationships: []
      }
      data_subject_requests: {
        Row: {
          created_at: string
          due_at: string
          id: string
          notes: string | null
          payload: NonNullable<Json>
          processed_at: string | null
          processed_by: string | null
          request_type: string
          requested_at: string
          requested_by: string | null
          result: Json | null
          status: string
          subject_client_id: string | null
          subject_email: string
          subject_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_at?: string
          id?: string
          notes?: string | null
          payload?: NonNullable<Json>
          processed_at?: string | null
          processed_by?: string | null
          request_type: string
          requested_at?: string
          requested_by?: string | null
          result?: Json | null
          status?: string
          subject_client_id?: string | null
          subject_email: string
          subject_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          due_at?: string
          id?: string
          notes?: string | null
          payload?: NonNullable<Json>
          processed_at?: string | null
          processed_by?: string | null
          request_type?: string
          requested_at?: string
          requested_by?: string | null
          result?: Json | null
          status?: string
          subject_client_id?: string | null
          subject_email?: string
          subject_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "data_subject_requests_subject_client_id_fkey"
            columns: ["subject_client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "data_subject_requests_subject_client_id_fkey"
            columns: ["subject_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "data_subject_requests_subject_client_id_fkey"
            columns: ["subject_client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "data_subject_requests_subject_client_id_fkey"
            columns: ["subject_client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "data_subject_requests_subject_client_id_fkey"
            columns: ["subject_client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      db_rollback_snapshots: {
        Row: {
          captured_at: string
          deadlocks: number
          id: string
          temp_bytes: number
          temp_files: number
          xact_commit: number
          xact_rollback: number
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          deadlocks?: number
          id?: string
          temp_bytes?: number
          temp_files?: number
          xact_commit: number
          xact_rollback: number
        }
        Update: {
          captured_at?: string
          deadlocks?: number
          id?: string
          temp_bytes?: number
          temp_files?: number
          xact_commit?: number
          xact_rollback?: number
        }
        Relationships: []
      }
      dead_letter_replay_audit: {
        Row: {
          created_at: string
          id: string
          job_id: string
          outcome: string
          performed_by: string | null
          performed_role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          job_id: string
          outcome: string
          performed_by?: string | null
          performed_role: string
        }
        Update: {
          created_at?: string
          id?: string
          job_id?: string
          outcome?: string
          performed_by?: string | null
          performed_role?: string
        }
        Relationships: []
      }
      deal_chat_history: {
        Row: {
          created_at: string
          deal_id: string
          id: string
          question: string
          question_type: string
          response: string | null
          salesperson_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deal_id: string
          id?: string
          question: string
          question_type?: string
          response?: string | null
          salesperson_id?: string | null
        }
        Update: {
          created_at?: string
          deal_id?: string
          id?: string
          question?: string
          question_type?: string
          response?: string | null
          salesperson_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_chat_history_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_chat_history_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_chat_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_chat_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_chat_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_chat_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_committee_coverage: {
        Row: {
          calculated_at: string
          coverage_score: number
          created_at: string
          gaps: NonNullable<Json>
          id: string
          owner_id: string
          risks: NonNullable<Json>
          sale_id: string
          stakeholder_count: number
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calculated_at?: string
          coverage_score?: number
          created_at?: string
          gaps?: NonNullable<Json>
          id?: string
          owner_id: string
          risks?: NonNullable<Json>
          sale_id: string
          stakeholder_count?: number
          tier?: string
          updated_at?: string
        }
        Update: {
          calculated_at?: string
          coverage_score?: number
          created_at?: string
          gaps?: NonNullable<Json>
          id?: string
          owner_id?: string
          risks?: NonNullable<Json>
          sale_id?: string
          stakeholder_count?: number
          tier?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_committee_coverage_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_committee_coverage_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_health_history: {
        Row: {
          delta: number
          id: string
          owner_id: string
          sale_id: string
          score: number
          snapshot_at: string
          tier: string
        }
        ComputedFields: never
        Insert: {
          delta?: number
          id?: string
          owner_id: string
          sale_id: string
          score: number
          snapshot_at?: string
          tier: string
        }
        Update: {
          delta?: number
          id?: string
          owner_id?: string
          sale_id?: string
          score?: number
          snapshot_at?: string
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_health_history_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_health_history_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_health_scores: {
        Row: {
          ai_recommendation: string | null
          computed_at: string
          created_at: string
          days_in_stage: number | null
          factors: NonNullable<Json>
          health_label: string
          health_score: number
          id: string
          last_activity_at: string | null
          negative_factors: Json | null
          owner_id: string | null
          positive_factors: Json | null
          recommended_actions: NonNullable<Json>
          sale_id: string
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_recommendation?: string | null
          computed_at?: string
          created_at?: string
          days_in_stage?: number | null
          factors?: NonNullable<Json>
          health_label: string
          health_score: number
          id?: string
          last_activity_at?: string | null
          negative_factors?: Json | null
          owner_id?: string | null
          positive_factors?: Json | null
          recommended_actions?: NonNullable<Json>
          sale_id: string
          tier?: string
          updated_at?: string
        }
        Update: {
          ai_recommendation?: string | null
          computed_at?: string
          created_at?: string
          days_in_stage?: number | null
          factors?: NonNullable<Json>
          health_label?: string
          health_score?: number
          id?: string
          last_activity_at?: string | null
          negative_factors?: Json | null
          owner_id?: string | null
          positive_factors?: Json | null
          recommended_actions?: NonNullable<Json>
          sale_id?: string
          tier?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_health_scores_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_health_scores_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_outcomes: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          outcome: string
          reason: string
          sale_id: string | null
          salesperson_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          outcome: string
          reason: string
          sale_id?: string | null
          salesperson_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          outcome?: string
          reason?: string
          sale_id?: string | null
          salesperson_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_outcomes_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_outcomes_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_outcomes_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_outcomes_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_outcomes_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_outcomes_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_probability_scores: {
        Row: {
          calculated_at: string
          calibrated_probability: number
          confidence: number
          factors: NonNullable<Json>
          id: string
          raw_probability: number
          sale_id: string
        }
        ComputedFields: never
        Insert: {
          calculated_at?: string
          calibrated_probability?: number
          confidence?: number
          factors?: NonNullable<Json>
          id?: string
          raw_probability?: number
          sale_id: string
        }
        Update: {
          calculated_at?: string
          calibrated_probability?: number
          confidence?: number
          factors?: NonNullable<Json>
          id?: string
          raw_probability?: number
          sale_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_probability_scores_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_probability_scores_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_risk_signals: {
        Row: {
          description: string
          detected_at: string
          id: string
          metadata: Json | null
          resolved_at: string | null
          resolved_by: string | null
          sale_id: string
          severity: string
          signal_type: string
        }
        ComputedFields: never
        Insert: {
          description: string
          detected_at?: string
          id?: string
          metadata?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          sale_id: string
          severity: string
          signal_type: string
        }
        Update: {
          description?: string
          detected_at?: string
          id?: string
          metadata?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          sale_id?: string
          severity?: string
          signal_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_risk_signals_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_risk_signals_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_risk_signals_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_risk_signals_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_risk_signals_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_risk_signals_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_stage_history: {
        Row: {
          entered_at: string
          exited_at: string | null
          id: string
          is_backfilled: boolean
          sale_id: string | null
          stage: string
        }
        ComputedFields: never
        Insert: {
          entered_at?: string
          exited_at?: string | null
          id?: string
          is_backfilled?: boolean
          sale_id?: string | null
          stage: string
        }
        Update: {
          entered_at?: string
          exited_at?: string | null
          id?: string
          is_backfilled?: boolean
          sale_id?: string | null
          stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_stage_history_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_stage_history_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_stage_transitions: {
        Row: {
          created_at: string
          duration_hours: number | null
          entered_at: string
          exited_at: string | null
          from_stage: string | null
          id: string
          sale_id: string
          to_stage: string
          transitioned_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_hours?: never
          entered_at?: string
          exited_at?: string | null
          from_stage?: string | null
          id?: string
          sale_id: string
          to_stage: string
          transitioned_by?: string | null
        }
        Update: {
          created_at?: string
          duration_hours?: never
          entered_at?: string
          exited_at?: string | null
          from_stage?: string | null
          id?: string
          sale_id?: string
          to_stage?: string
          transitioned_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_stage_transitions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_stage_transitions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_stakeholders: {
        Row: {
          confidence: number | null
          created_at: string
          dmu_role: string
          email: string | null
          engagement_score: number
          evidence_quote: string | null
          id: string
          influence_level: string
          last_interaction_at: string | null
          linkedin_url: string | null
          name: string
          notes: string | null
          owner_id: string
          phone: string | null
          role_title: string | null
          sale_id: string
          sentiment: string
          signals: NonNullable<Json>
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confidence?: number | null
          created_at?: string
          dmu_role?: string
          email?: string | null
          engagement_score?: number
          evidence_quote?: string | null
          id?: string
          influence_level?: string
          last_interaction_at?: string | null
          linkedin_url?: string | null
          name: string
          notes?: string | null
          owner_id: string
          phone?: string | null
          role_title?: string | null
          sale_id: string
          sentiment?: string
          signals?: NonNullable<Json>
          source?: string
          updated_at?: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          dmu_role?: string
          email?: string | null
          engagement_score?: number
          evidence_quote?: string | null
          id?: string
          influence_level?: string
          last_interaction_at?: string | null
          linkedin_url?: string | null
          name?: string
          notes?: string | null
          owner_id?: string
          phone?: string | null
          role_title?: string | null
          sale_id?: string
          sentiment?: string
          signals?: NonNullable<Json>
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_stakeholders_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_stakeholders_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_velocity_alerts: {
        Row: {
          baseline_p75: number
          baseline_p90: number
          current_stage: string
          detected_at: string
          hours_in_stage: number
          id: string
          recommendation: string | null
          sale_id: string
          severity: string
        }
        ComputedFields: never
        Insert: {
          baseline_p75?: number
          baseline_p90?: number
          current_stage: string
          detected_at?: string
          hours_in_stage?: number
          id?: string
          recommendation?: string | null
          sale_id: string
          severity?: string
        }
        Update: {
          baseline_p75?: number
          baseline_p90?: number
          current_stage?: string
          detected_at?: string
          hours_in_stage?: number
          id?: string
          recommendation?: string | null
          sale_id?: string
          severity?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_velocity_alerts_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_velocity_alerts_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_velocity_predictions: {
        Row: {
          calculated_at: string
          confidence_score: number
          confidence_tier: string
          created_at: string
          current_stage: string | null
          days_in_stage: number | null
          expected_days_in_stage: number | null
          factors: NonNullable<Json>
          id: string
          model_version: string
          owner_id: string | null
          predicted_close_date: string | null
          predicted_days_remaining: number | null
          sale_id: string
          stage_velocity_ratio: number | null
          updated_at: string
          velocity_status: string
        }
        ComputedFields: never
        Insert: {
          calculated_at?: string
          confidence_score?: number
          confidence_tier?: string
          created_at?: string
          current_stage?: string | null
          days_in_stage?: number | null
          expected_days_in_stage?: number | null
          factors?: NonNullable<Json>
          id?: string
          model_version?: string
          owner_id?: string | null
          predicted_close_date?: string | null
          predicted_days_remaining?: number | null
          sale_id: string
          stage_velocity_ratio?: number | null
          updated_at?: string
          velocity_status?: string
        }
        Update: {
          calculated_at?: string
          confidence_score?: number
          confidence_tier?: string
          created_at?: string
          current_stage?: string | null
          days_in_stage?: number | null
          expected_days_in_stage?: number | null
          factors?: NonNullable<Json>
          id?: string
          model_version?: string
          owner_id?: string | null
          predicted_close_date?: string | null
          predicted_days_remaining?: number | null
          sale_id?: string
          stage_velocity_ratio?: number | null
          updated_at?: string
          velocity_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_velocity_predictions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_velocity_predictions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      demand_forecasts: {
        Row: {
          confidence_score: number | null
          created_at: string
          factors: Json | null
          forecast_date: string
          id: string
          model_version: string | null
          predicted_quantity: number
          predicted_revenue: number
          product_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confidence_score?: number | null
          created_at?: string
          factors?: Json | null
          forecast_date: string
          id?: string
          model_version?: string | null
          predicted_quantity?: number
          predicted_revenue?: number
          product_id?: string | null
          updated_at?: string
        }
        Update: {
          confidence_score?: number | null
          created_at?: string
          factors?: Json | null
          forecast_date?: string
          id?: string
          model_version?: string | null
          predicted_quantity?: number
          predicted_revenue?: number
          product_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "demand_forecasts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demand_forecasts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
        ]
      }
      designs_inbound: {
        Row: {
          created_at: string
          design_id: string
          id: string
          last_correlation_key: string | null
          last_event: string | null
          name: string
          product_name: string | null
          product_sku: string | null
          raw_payload: NonNullable<Json>
          received_at: string
          seller_email: string | null
          source: string
          source_updated_at: string | null
          thumbnail_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          design_id: string
          id?: string
          last_correlation_key?: string | null
          last_event?: string | null
          name: string
          product_name?: string | null
          product_sku?: string | null
          raw_payload?: NonNullable<Json>
          received_at?: string
          seller_email?: string | null
          source?: string
          source_updated_at?: string | null
          thumbnail_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          design_id?: string
          id?: string
          last_correlation_key?: string | null
          last_event?: string | null
          name?: string
          product_name?: string | null
          product_sku?: string | null
          raw_payload?: NonNullable<Json>
          received_at?: string
          seller_email?: string | null
          source?: string
          source_updated_at?: string | null
          thumbnail_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      dialer_queue_items: {
        Row: {
          added_at: string
          completed_at: string | null
          id: string
          queue_id: string
          queue_position: number
          sale_id: string
          score: number
          snooze_until: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          completed_at?: string | null
          id?: string
          queue_id: string
          queue_position?: number
          sale_id: string
          score?: number
          snooze_until?: string | null
          status?: string
        }
        Update: {
          added_at?: string
          completed_at?: string | null
          id?: string
          queue_id?: string
          queue_position?: number
          sale_id?: string
          score?: number
          snooze_until?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "dialer_queue_items_queue_id_fkey"
            columns: ["queue_id"]
            isOneToOne: false
            referencedRelation: "dialer_queues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dialer_queue_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dialer_queue_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      dialer_queues: {
        Row: {
          created_at: string
          filter: NonNullable<Json>
          id: string
          is_active: boolean
          last_built_at: string | null
          name: string
          owner_id: string
          priority_strategy: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filter?: NonNullable<Json>
          id?: string
          is_active?: boolean
          last_built_at?: string | null
          name: string
          owner_id: string
          priority_strategy?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          filter?: NonNullable<Json>
          id?: string
          is_active?: boolean
          last_built_at?: string | null
          name?: string
          owner_id?: string
          priority_strategy?: string
          updated_at?: string
        }
        Relationships: []
      }
      digital_signatures: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          expires_at: string | null
          file_url: string | null
          id: string
          signed_at: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          expires_at?: string | null
          file_url?: string | null
          id?: string
          signed_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          expires_at?: string | null
          file_url?: string | null
          id?: string
          signed_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "digital_signatures_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_signatures_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_signatures_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_signatures_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      document_signers: {
        Row: {
          created_at: string
          document_id: string
          email: string
          id: string
          name: string
          sign_order: number | null
          signed_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_id: string
          email: string
          id?: string
          name: string
          sign_order?: number | null
          signed_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          document_id?: string
          email?: string
          id?: string
          name?: string
          sign_order?: number | null
          signed_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_signers_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "digital_signatures"
            referencedColumns: ["id"]
          },
        ]
      }
      duplicate_block_logs: {
        Row: {
          auditor: string
          block_type: string
          confidence_score: number
          created_at: string
          details: Json | null
          entity_name: string
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          auditor?: string
          block_type: string
          confidence_score?: number
          created_at?: string
          details?: Json | null
          entity_name: string
          id?: string
          status?: string
        }
        Update: {
          auditor?: string
          block_type?: string
          confidence_score?: number
          created_at?: string
          details?: Json | null
          entity_name?: string
          id?: string
          status?: string
        }
        Relationships: []
      }
      edge_call_failures: {
        Row: {
          context: NonNullable<Json>
          created_at: string
          error_message: string | null
          function_name: string
          id: string
          target_function: string | null
        }
        ComputedFields: never
        Insert: {
          context?: NonNullable<Json>
          created_at?: string
          error_message?: string | null
          function_name: string
          id?: string
          target_function?: string | null
        }
        Update: {
          context?: NonNullable<Json>
          created_at?: string
          error_message?: string | null
          function_name?: string
          id?: string
          target_function?: string | null
        }
        Relationships: []
      }
      edge_job_locks: {
        Row: {
          job_name: string
          locked_at: string
          request_id: string | null
        }
        ComputedFields: never
        Insert: {
          job_name: string
          locked_at?: string
          request_id?: string | null
        }
        Update: {
          job_name?: string
          locked_at?: string
          request_id?: string | null
        }
        Relationships: []
      }
      edge_retry_events: {
        Row: {
          attempt: number
          created_at: string
          delay_ms: number | null
          error_message: string | null
          error_name: string | null
          function_name: string
          id: string
          operation: string
          outcome: string
          request_id: string | null
          status_code: number | null
          total_attempts: number | null
        }
        ComputedFields: never
        Insert: {
          attempt: number
          created_at?: string
          delay_ms?: number | null
          error_message?: string | null
          error_name?: string | null
          function_name: string
          id?: string
          operation: string
          outcome: string
          request_id?: string | null
          status_code?: number | null
          total_attempts?: number | null
        }
        Update: {
          attempt?: number
          created_at?: string
          delay_ms?: number | null
          error_message?: string | null
          error_name?: string | null
          function_name?: string
          id?: string
          operation?: string
          outcome?: string
          request_id?: string | null
          status_code?: number | null
          total_attempts?: number | null
        }
        Relationships: []
      }
      email_bulk_drafts: {
        Row: {
          approved: boolean
          body: string
          client_id: string | null
          created_at: string
          error: string | null
          id: string
          job_id: string
          last_error_at: string | null
          last_error_message: string | null
          next_retry_at: string | null
          personalization_notes: string | null
          recipient_email: string | null
          recipient_name: string | null
          recovered_at: string | null
          retry_count: number
          sale_id: string | null
          sent_at: string | null
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          body?: string
          client_id?: string | null
          created_at?: string
          error?: string | null
          id?: string
          job_id: string
          last_error_at?: string | null
          last_error_message?: string | null
          next_retry_at?: string | null
          personalization_notes?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          recovered_at?: string | null
          retry_count?: number
          sale_id?: string | null
          sent_at?: string | null
          subject?: string
          updated_at?: string
        }
        Update: {
          approved?: boolean
          body?: string
          client_id?: string | null
          created_at?: string
          error?: string | null
          id?: string
          job_id?: string
          last_error_at?: string | null
          last_error_message?: string | null
          next_retry_at?: string | null
          personalization_notes?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          recovered_at?: string | null
          retry_count?: number
          sale_id?: string | null
          sent_at?: string | null
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_bulk_drafts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "email_bulk_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      email_bulk_jobs: {
        Row: {
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          language: string
          owner_id: string
          prompt: string
          status: string
          target_count: number
          tone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          language?: string
          owner_id: string
          prompt: string
          status?: string
          target_count?: number
          tone?: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          language?: string
          owner_id?: string
          prompt?: string
          status?: string
          target_count?: number
          tone?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_engagement_score_history: {
        Row: {
          captured_at: string
          id: string
          sale_id: string
          score: number
          tier: string
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          id?: string
          sale_id: string
          score: number
          tier: string
        }
        Update: {
          captured_at?: string
          id?: string
          sale_id?: string
          score?: number
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_engagement_score_history_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_engagement_score_history_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      email_engagement_scores: {
        Row: {
          avg_response_minutes: number | null
          click_rate: number
          created_at: string
          id: string
          last_calculated_at: string
          open_rate: number
          recency_days: number | null
          reply_rate: number
          sale_id: string
          score: number
          tier: string
          total_clicks: number
          total_opens: number
          total_replies: number
          total_sent: number
        }
        ComputedFields: never
        Insert: {
          avg_response_minutes?: number | null
          click_rate?: number
          created_at?: string
          id?: string
          last_calculated_at?: string
          open_rate?: number
          recency_days?: number | null
          reply_rate?: number
          sale_id: string
          score?: number
          tier?: string
          total_clicks?: number
          total_opens?: number
          total_replies?: number
          total_sent?: number
        }
        Update: {
          avg_response_minutes?: number | null
          click_rate?: number
          created_at?: string
          id?: string
          last_calculated_at?: string
          open_rate?: number
          recency_days?: number | null
          reply_rate?: number
          sale_id?: string
          score?: number
          tier?: string
          total_clicks?: number
          total_opens?: number
          total_replies?: number
          total_sent?: number
        }
        Relationships: [
          {
            foreignKeyName: "email_engagement_scores_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_engagement_scores_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      email_logs: {
        Row: {
          created_at: string
          error_message: string | null
          function_name: string
          id: string
          metadata: Json | null
          recipient_email: string
          status: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          function_name: string
          id?: string
          metadata?: Json | null
          recipient_email: string
          status?: string
          subject?: string | null
        }
        Update: {
          created_at?: string
          error_message?: string | null
          function_name?: string
          id?: string
          metadata?: Json | null
          recipient_email?: string
          status?: string
          subject?: string | null
        }
        Relationships: []
      }
      email_opt_outs: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: NonNullable<Json>
          owner_id: string | null
          reason: string | null
          source: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: NonNullable<Json>
          owner_id?: string | null
          reason?: string | null
          source?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: NonNullable<Json>
          owner_id?: string | null
          reason?: string | null
          source?: string
        }
        Relationships: []
      }
      email_tracking_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          metadata: Json | null
          recipient_email: string
          sale_id: string | null
          salesperson_id: string | null
          subject: string
          tracked_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type?: string
          id?: string
          metadata?: Json | null
          recipient_email: string
          sale_id?: string | null
          salesperson_id?: string | null
          subject: string
          tracked_at?: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          metadata?: Json | null
          recipient_email?: string
          sale_id?: string | null
          salesperson_id?: string | null
          subject?: string
          tracked_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_tracking_events_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_tracking_events_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_tracking_events_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_tracking_events_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_tracking_events_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_tracking_events_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      embedded_report_tokens: {
        Row: {
          allowed_domains: string[] | null
          created_at: string
          created_by: string
          expires_at: string | null
          id: string
          is_active: boolean
          last_viewed_at: string | null
          public_token: string
          report_id: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          allowed_domains?: string[] | null
          created_at?: string
          created_by: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          last_viewed_at?: string | null
          public_token?: string
          report_id: string
          view_count?: number
        }
        Update: {
          allowed_domains?: string[] | null
          created_at?: string
          created_by?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          last_viewed_at?: string | null
          public_token?: string
          report_id?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "embedded_report_tokens_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "custom_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_score_history: {
        Row: {
          captured_at: string
          contact_id: string
          contact_type: string
          created_at: string
          id: string
          score: number
          tier: string
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          contact_id: string
          contact_type: string
          created_at?: string
          id?: string
          score: number
          tier: string
        }
        Update: {
          captured_at?: string
          contact_id?: string
          contact_type?: string
          created_at?: string
          id?: string
          score?: number
          tier?: string
        }
        Relationships: []
      }
      enriched_company_intelligence: {
        Row: {
          company_name: string
          created_at: string | null
          domain: string | null
          estimated_annual_revenue: string | null
          funding_stage: string | null
          headcount_range: string | null
          hq_location: string | null
          id: string
          industry: string | null
          last_enriched_at: string | null
          linkedin_url: string | null
          tech_stack: string[] | null
          total_funding: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_name: string
          created_at?: string | null
          domain?: string | null
          estimated_annual_revenue?: string | null
          funding_stage?: string | null
          headcount_range?: string | null
          hq_location?: string | null
          id?: string
          industry?: string | null
          last_enriched_at?: string | null
          linkedin_url?: string | null
          tech_stack?: string[] | null
          total_funding?: string | null
          updated_at?: string | null
        }
        Update: {
          company_name?: string
          created_at?: string | null
          domain?: string | null
          estimated_annual_revenue?: string | null
          funding_stage?: string | null
          headcount_range?: string | null
          hq_location?: string | null
          id?: string
          industry?: string | null
          last_enriched_at?: string | null
          linkedin_url?: string | null
          tech_stack?: string[] | null
          total_funding?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      entity_versions: {
        Row: {
          change_summary: string | null
          changed_at: string
          changed_by: string | null
          data: NonNullable<Json>
          entity_id: string
          entity_type: string
          id: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          change_summary?: string | null
          changed_at?: string
          changed_by?: string | null
          data?: NonNullable<Json>
          entity_id: string
          entity_type: string
          id?: string
          version_number: number
        }
        Update: {
          change_summary?: string | null
          changed_at?: string
          changed_by?: string | null
          data?: NonNullable<Json>
          entity_id?: string
          entity_type?: string
          id?: string
          version_number?: number
        }
        Relationships: []
      }
      error_log_alerts: {
        Row: {
          alerted_at: string
          category: string | null
          component: string | null
          error_log_id: string
          id: string
          notified_admin_count: number
          severity: string | null
        }
        ComputedFields: never
        Insert: {
          alerted_at?: string
          category?: string | null
          component?: string | null
          error_log_id: string
          id?: string
          notified_admin_count?: number
          severity?: string | null
        }
        Update: {
          alerted_at?: string
          category?: string | null
          component?: string | null
          error_log_id?: string
          id?: string
          notified_admin_count?: number
          severity?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "error_log_alerts_error_log_id_fkey"
            columns: ["error_log_id"]
            isOneToOne: true
            referencedRelation: "error_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      error_logs: {
        Row: {
          category: string
          component: string | null
          created_at: string
          id: string
          message: string
          metadata: Json | null
          severity: string
          stack_trace: string | null
          url: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          component?: string | null
          created_at?: string
          id?: string
          message: string
          metadata?: Json | null
          severity?: string
          stack_trace?: string | null
          url?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          category?: string
          component?: string | null
          created_at?: string
          id?: string
          message?: string
          metadata?: Json | null
          severity?: string
          stack_trace?: string | null
          url?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      evento_destinos: {
        Row: {
          ativo: boolean
          criado_em: string
          max_tentativas: number
          nome: string
          nome_chave: string
          segredo_env: string
          tipos: string[]
          url: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          max_tentativas?: number
          nome: string
          nome_chave?: string
          segredo_env: string
          tipos?: string[]
          url: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          max_tentativas?: number
          nome?: string
          nome_chave?: string
          segredo_env?: string
          tipos?: string[]
          url?: string
        }
        Relationships: []
      }
      evento_inbox: {
        Row: {
          dados: NonNullable<Json>
          evento_id: string
          ids: NonNullable<Json>
          motivo: string | null
          ocorrido_em: string | null
          origem: string | null
          processado_em: string | null
          recebido_em: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          dados?: NonNullable<Json>
          evento_id: string
          ids?: NonNullable<Json>
          motivo?: string | null
          ocorrido_em?: string | null
          origem?: string | null
          processado_em?: string | null
          recebido_em?: string
          tipo: string
        }
        Update: {
          dados?: NonNullable<Json>
          evento_id?: string
          ids?: NonNullable<Json>
          motivo?: string | null
          ocorrido_em?: string | null
          origem?: string | null
          processado_em?: string | null
          recebido_em?: string
          tipo?: string
        }
        Relationships: []
      }
      evento_inbox_erros: {
        Row: {
          erro: string
          evento_id: string
          primeiro_em: string
          resolvido_em: string | null
          tentativas: number
          tipo: string
          ultimo_em: string
        }
        ComputedFields: never
        Insert: {
          erro: string
          evento_id: string
          primeiro_em?: string
          resolvido_em?: string | null
          tentativas?: number
          tipo: string
          ultimo_em?: string
        }
        Update: {
          erro?: string
          evento_id?: string
          primeiro_em?: string
          resolvido_em?: string | null
          tentativas?: number
          tipo?: string
          ultimo_em?: string
        }
        Relationships: [
          {
            foreignKeyName: "evento_inbox_erros_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: true
            referencedRelation: "evento_inbox"
            referencedColumns: ["evento_id"]
          },
        ]
      }
      evento_publicacao_falha: {
        Row: {
          chave_negocio: string | null
          criado_em: string
          dados: Json | null
          evento_id: string | null
          id: number
          ids: Json | null
          motivo: string
          origem: string | null
          republicado_em: string | null
          tipo: string
          versao: number | null
        }
        ComputedFields: never
        Insert: {
          chave_negocio?: string | null
          criado_em?: string
          dados?: Json | null
          evento_id?: string | null
          id?: number
          ids?: Json | null
          motivo: string
          origem?: string | null
          republicado_em?: string | null
          tipo: string
          versao?: number | null
        }
        Update: {
          chave_negocio?: string | null
          criado_em?: string
          dados?: Json | null
          evento_id?: string | null
          id?: number
          ids?: Json | null
          motivo?: string
          origem?: string | null
          republicado_em?: string | null
          tipo?: string
          versao?: number | null
        }
        Relationships: []
      }
      executive_briefings: {
        Row: {
          briefing_date: string
          created_at: string
          created_by: string | null
          generated_by: string
          headline: string
          id: string
          key_risks: NonNullable<Json>
          key_wins: NonNullable<Json>
          narrative: string
          pulse_score: number
          recommended_actions: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          briefing_date?: string
          created_at?: string
          created_by?: string | null
          generated_by?: string
          headline: string
          id?: string
          key_risks?: NonNullable<Json>
          key_wins?: NonNullable<Json>
          narrative?: string
          pulse_score?: number
          recommended_actions?: NonNullable<Json>
        }
        Update: {
          briefing_date?: string
          created_at?: string
          created_by?: string | null
          generated_by?: string
          headline?: string
          id?: string
          key_risks?: NonNullable<Json>
          key_wins?: NonNullable<Json>
          narrative?: string
          pulse_score?: number
          recommended_actions?: NonNullable<Json>
        }
        Relationships: []
      }
      expansion_opportunities: {
        Row: {
          account_id: string
          confidence_score: number
          created_at: string
          estimated_value: number
          id: string
          notes: string | null
          owner_salesperson_id: string | null
          playbook_id: string | null
          status: Database["public"]["Enums"]["expansion_opp_status"]
          type: Database["public"]["Enums"]["expansion_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          confidence_score?: number
          created_at?: string
          estimated_value?: number
          id?: string
          notes?: string | null
          owner_salesperson_id?: string | null
          playbook_id?: string | null
          status?: Database["public"]["Enums"]["expansion_opp_status"]
          type?: Database["public"]["Enums"]["expansion_type"]
          updated_at?: string
        }
        Update: {
          account_id?: string
          confidence_score?: number
          created_at?: string
          estimated_value?: number
          id?: string
          notes?: string | null
          owner_salesperson_id?: string | null
          playbook_id?: string | null
          status?: Database["public"]["Enums"]["expansion_opp_status"]
          type?: Database["public"]["Enums"]["expansion_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expansion_opportunities_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expansion_opportunities_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expansion_opportunities_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expansion_opportunities_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expansion_opportunities_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expansion_opportunities_playbook_id_fkey"
            columns: ["playbook_id"]
            isOneToOne: false
            referencedRelation: "expansion_playbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      expansion_playbooks: {
        Row: {
          created_at: string
          description: string | null
          expansion_type: Database["public"]["Enums"]["expansion_type"]
          id: string
          is_active: boolean
          name: string
          recommended_action: string | null
          trigger_config: NonNullable<Json>
          trigger_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          expansion_type?: Database["public"]["Enums"]["expansion_type"]
          id?: string
          is_active?: boolean
          name: string
          recommended_action?: string | null
          trigger_config?: NonNullable<Json>
          trigger_type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          expansion_type?: Database["public"]["Enums"]["expansion_type"]
          id?: string
          is_active?: boolean
          name?: string
          recommended_action?: string | null
          trigger_config?: NonNullable<Json>
          trigger_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      experiment_assignments: {
        Row: {
          assigned_at: string | null
          experiment_id: string
          user_id: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string | null
          experiment_id: string
          user_id: string
          variant_id: string
        }
        Update: {
          assigned_at?: string | null
          experiment_id?: string
          user_id?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "experiment_assignments_experiment_id_fkey"
            columns: ["experiment_id"]
            isOneToOne: false
            referencedRelation: "experiments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experiment_assignments_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "experiment_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      experiment_variants: {
        Row: {
          config: Json | null
          experiment_id: string
          id: string
          name: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          config?: Json | null
          experiment_id: string
          id?: string
          name: string
          weight?: number
        }
        Update: {
          config?: Json | null
          experiment_id?: string
          id?: string
          name?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "experiment_variants_experiment_id_fkey"
            columns: ["experiment_id"]
            isOneToOne: false
            referencedRelation: "experiments"
            referencedColumns: ["id"]
          },
        ]
      }
      experiments: {
        Row: {
          created_at: string | null
          description: string | null
          end_date: string | null
          id: string
          is_active: boolean | null
          name: string
          start_date: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          start_date?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          start_date?: string | null
        }
        Relationships: []
      }
      external_seller_map: {
        Row: {
          created_at: string
          external_email: string | null
          external_id: string
          external_name: string | null
          external_source: string
          id: string
          salesperson_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_email?: string | null
          external_id: string
          external_name?: string | null
          external_source?: string
          id?: string
          salesperson_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          external_email?: string | null
          external_id?: string
          external_name?: string | null
          external_source?: string
          id?: string
          salesperson_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "external_seller_map_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_seller_map_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_seller_map_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_seller_map_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          allowed_roles: string[] | null
          created_at: string | null
          description: string | null
          id: string
          is_enabled: boolean
          key: string
          metadata: Json | null
          rollout_percentage: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allowed_roles?: string[] | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_enabled?: boolean
          key: string
          metadata?: Json | null
          rollout_percentage?: number
          updated_at?: string
        }
        Update: {
          allowed_roles?: string[] | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_enabled?: boolean
          key?: string
          metadata?: Json | null
          rollout_percentage?: number
          updated_at?: string
        }
        Relationships: []
      }
      feed_comments: {
        Row: {
          content: string
          created_at: string
          feed_item_id: string
          id: string
          salesperson_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          feed_item_id: string
          id?: string
          salesperson_id: string
        }
        Update: {
          content?: string
          created_at?: string
          feed_item_id?: string
          id?: string
          salesperson_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_comments_feed_item_id_fkey"
            columns: ["feed_item_id"]
            isOneToOne: false
            referencedRelation: "victory_feed"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_comments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_comments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_comments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_comments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_reactions: {
        Row: {
          created_at: string
          feed_item_id: string
          id: string
          reaction: string
          salesperson_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feed_item_id: string
          id?: string
          reaction?: string
          salesperson_id: string
        }
        Update: {
          created_at?: string
          feed_item_id?: string
          id?: string
          reaction?: string
          salesperson_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_reactions_feed_item_id_fkey"
            columns: ["feed_item_id"]
            isOneToOne: false
            referencedRelation: "victory_feed"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_reactions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_reactions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_reactions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_reactions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_up_audit_logs: {
        Row: {
          action_type: string
          created_at: string | null
          details: Json | null
          id: string
          retry_count: number | null
          sale_id: string | null
          status: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string | null
          details?: Json | null
          id?: string
          retry_count?: number | null
          sale_id?: string | null
          status?: string | null
          user_id?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          retry_count?: number | null
          sale_id?: string | null
          status?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "follow_up_audit_logs_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_up_audit_logs_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_up_notifications: {
        Row: {
          audit_log_id: string | null
          created_at: string | null
          id: string
          message: string | null
          sale_id: string | null
          status: string | null
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          audit_log_id?: string | null
          created_at?: string | null
          id?: string
          message?: string | null
          sale_id?: string | null
          status?: string | null
          type: string
          user_id?: string | null
        }
        Update: {
          audit_log_id?: string | null
          created_at?: string | null
          id?: string
          message?: string | null
          sale_id?: string | null
          status?: string | null
          type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "follow_up_notifications_audit_log_id_fkey"
            columns: ["audit_log_id"]
            isOneToOne: false
            referencedRelation: "follow_up_audit_logs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_up_notifications_audit_log_id_fkey"
            columns: ["audit_log_id"]
            isOneToOne: false
            referencedRelation: "follow_up_audit_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_up_notifications_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_up_notifications_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_up_settings: {
        Row: {
          auto_reactivate_class_a: boolean | null
          auto_reactivate_since: string | null
          cadence_alerts_enabled: boolean
          cadence_alerts_since: string | null
          cadence_days: number[] | null
          created_at: string | null
          current_whatsapp_version_id: string | null
          id: string
          updated_at: string | null
          whatsapp_template: string | null
        }
        ComputedFields: never
        Insert: {
          auto_reactivate_class_a?: boolean | null
          auto_reactivate_since?: string | null
          cadence_alerts_enabled?: boolean
          cadence_alerts_since?: string | null
          cadence_days?: number[] | null
          created_at?: string | null
          current_whatsapp_version_id?: string | null
          id?: string
          updated_at?: string | null
          whatsapp_template?: string | null
        }
        Update: {
          auto_reactivate_class_a?: boolean | null
          auto_reactivate_since?: string | null
          cadence_alerts_enabled?: boolean
          cadence_alerts_since?: string | null
          cadence_days?: number[] | null
          created_at?: string | null
          current_whatsapp_version_id?: string | null
          id?: string
          updated_at?: string | null
          whatsapp_template?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "follow_up_settings_current_whatsapp_version_id_fkey"
            columns: ["current_whatsapp_version_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_template_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_up_templates: {
        Row: {
          content: string
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
          variables: Json | null
          version: number | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
          variables?: Json | null
          version?: number | null
        }
        Update: {
          content?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
          variables?: Json | null
          version?: number | null
        }
        Relationships: []
      }
      follow_up_territory_rules: {
        Row: {
          cadence_id: string | null
          created_at: string | null
          id: string
          priority: number | null
          salesperson_id: string | null
          territory: string | null
          updated_at: string | null
          whatsapp_template_id: string | null
        }
        ComputedFields: never
        Insert: {
          cadence_id?: string | null
          created_at?: string | null
          id?: string
          priority?: number | null
          salesperson_id?: string | null
          territory?: string | null
          updated_at?: string | null
          whatsapp_template_id?: string | null
        }
        Update: {
          cadence_id?: string | null
          created_at?: string | null
          id?: string
          priority?: number | null
          salesperson_id?: string | null
          territory?: string | null
          updated_at?: string | null
          whatsapp_template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "follow_up_territory_rules_whatsapp_template_id_fkey"
            columns: ["whatsapp_template_id"]
            isOneToOne: false
            referencedRelation: "follow_up_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      forecast_accuracy: {
        Row: {
          actual_amount: number
          actual_deals: number
          bias: string
          computed_at: string
          id: string
          mape: number
          snapshot_id: string
          variance_amount: number | null
          variance_pct: number
        }
        ComputedFields: never
        Insert: {
          actual_amount?: number
          actual_deals?: number
          bias?: string
          computed_at?: string
          id?: string
          mape?: number
          snapshot_id: string
          variance_amount?: never
          variance_pct?: number
        }
        Update: {
          actual_amount?: number
          actual_deals?: number
          bias?: string
          computed_at?: string
          id?: string
          mape?: number
          snapshot_id?: string
          variance_amount?: never
          variance_pct?: number
        }
        Relationships: [
          {
            foreignKeyName: "forecast_accuracy_snapshot_id_fkey"
            columns: ["snapshot_id"]
            isOneToOne: true
            referencedRelation: "forecast_snapshots"
            referencedColumns: ["id"]
          },
        ]
      }
      forecast_confidence_scores: {
        Row: {
          avg_mape: number
          bias_trend: string
          computed_at: string
          confidence_score: number
          id: string
          owner_id: string | null
          period_count: number
          source: string
        }
        ComputedFields: never
        Insert: {
          avg_mape?: number
          bias_trend?: string
          computed_at?: string
          confidence_score?: number
          id?: string
          owner_id?: string | null
          period_count?: number
          source: string
        }
        Update: {
          avg_mape?: number
          bias_trend?: string
          computed_at?: string
          confidence_score?: number
          id?: string
          owner_id?: string | null
          period_count?: number
          source?: string
        }
        Relationships: []
      }
      forecast_deal_contributions: {
        Row: {
          category: string
          created_at: string
          forecast_id: string
          id: string
          probability: number
          reasoning: string | null
          sale_id: string
          weighted_amount: number
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          forecast_id: string
          id?: string
          probability?: number
          reasoning?: string | null
          sale_id: string
          weighted_amount?: number
        }
        Update: {
          category?: string
          created_at?: string
          forecast_id?: string
          id?: string
          probability?: number
          reasoning?: string | null
          sale_id?: string
          weighted_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "forecast_deal_contributions_forecast_id_fkey"
            columns: ["forecast_id"]
            isOneToOne: false
            referencedRelation: "revenue_forecasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "forecast_deal_contributions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "forecast_deal_contributions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      forecast_narrative_dead_letters: {
        Row: {
          created_at: string
          error_detail: string | null
          forecast_id: string | null
          http_status: number | null
          id: string
          reason: string
          request_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_detail?: string | null
          forecast_id?: string | null
          http_status?: number | null
          id?: string
          reason: string
          request_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          error_detail?: string | null
          forecast_id?: string | null
          http_status?: number | null
          id?: string
          reason?: string
          request_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      forecast_snapshots: {
        Row: {
          best_case_amount: number
          commit_amount: number
          created_at: string
          forecast_amount: number
          forecast_deals: number
          id: string
          owner_id: string | null
          period_end: string
          period_start: string
          segment: string | null
          snapshot_at: string
          source: string
          weighted_amount: number
        }
        ComputedFields: never
        Insert: {
          best_case_amount?: number
          commit_amount?: number
          created_at?: string
          forecast_amount?: number
          forecast_deals?: number
          id?: string
          owner_id?: string | null
          period_end: string
          period_start: string
          segment?: string | null
          snapshot_at?: string
          source?: string
          weighted_amount?: number
        }
        Update: {
          best_case_amount?: number
          commit_amount?: number
          created_at?: string
          forecast_amount?: number
          forecast_deals?: number
          id?: string
          owner_id?: string | null
          period_end?: string
          period_start?: string
          segment?: string | null
          snapshot_at?: string
          source?: string
          weighted_amount?: number
        }
        Relationships: []
      }
      geo_access_logs: {
        Row: {
          attempted_path: string | null
          blocked: boolean | null
          city: string | null
          country_code: string | null
          country_name: string | null
          created_at: string
          id: string
          ip_address: string
          region: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          attempted_path?: string | null
          blocked?: boolean | null
          city?: string | null
          country_code?: string | null
          country_name?: string | null
          created_at?: string
          id?: string
          ip_address: string
          region?: string | null
          user_agent?: string | null
        }
        Update: {
          attempted_path?: string | null
          blocked?: boolean | null
          city?: string | null
          country_code?: string | null
          country_name?: string | null
          created_at?: string
          id?: string
          ip_address?: string
          region?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      geo_blocked_regions: {
        Row: {
          blocked_at: string | null
          blocked_by: string | null
          country_code: string
          country_name: string
          created_at: string
          id: string
          is_active: boolean | null
          reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_at?: string | null
          blocked_by?: string | null
          country_code: string
          country_name: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          reason?: string | null
          updated_at?: string
        }
        Update: {
          blocked_at?: string | null
          blocked_by?: string | null
          country_code?: string
          country_name?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      geocode_cache: {
        Row: {
          created_at: string
          found: boolean
          lat: number | null
          lng: number | null
          provider: string
          query_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          found?: boolean
          lat?: number | null
          lng?: number | null
          provider?: string
          query_key: string
        }
        Update: {
          created_at?: string
          found?: boolean
          lat?: number | null
          lng?: number | null
          provider?: string
          query_key?: string
        }
        Relationships: []
      }
      icp_data: {
        Row: {
          capital_social: number | null
          client_id: string
          created_at: string
          grupo_nicho: string | null
          icp_match_override: boolean | null
          icp_score: number | null
          id: string
          is_icp_match: boolean | null
          num_colaboradores: number | null
          ramo_atividade: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capital_social?: number | null
          client_id: string
          created_at?: string
          grupo_nicho?: string | null
          icp_match_override?: boolean | null
          icp_score?: number | null
          id?: string
          is_icp_match?: boolean | null
          num_colaboradores?: number | null
          ramo_atividade?: string | null
          updated_at?: string
        }
        Update: {
          capital_social?: number | null
          client_id?: string
          created_at?: string
          grupo_nicho?: string | null
          icp_match_override?: boolean | null
          icp_score?: number | null
          id?: string
          is_icp_match?: boolean | null
          num_colaboradores?: number | null
          ramo_atividade?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "icp_data_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "icp_data_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "icp_data_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "icp_data_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "icp_data_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      icp_parameters: {
        Row: {
          created_at: string | null
          id: string
          min_capital: number | null
          min_employees: number | null
          preferred_niches: string[] | null
          target_industries: string[] | null
          updated_at: string | null
          weight_capital: number | null
          weight_employees: number | null
          weight_industry: number | null
          weight_niche: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          min_capital?: number | null
          min_employees?: number | null
          preferred_niches?: string[] | null
          target_industries?: string[] | null
          updated_at?: string | null
          weight_capital?: number | null
          weight_employees?: number | null
          weight_industry?: number | null
          weight_niche?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          min_capital?: number | null
          min_employees?: number | null
          preferred_niches?: string[] | null
          target_industries?: string[] | null
          updated_at?: string | null
          weight_capital?: number | null
          weight_employees?: number | null
          weight_industry?: number | null
          weight_niche?: number | null
        }
        Relationships: []
      }
      inbound_reply_events: {
        Row: {
          created_at: string
          event_type: string
          from_email: string | null
          id: string
          matched_enrollment_id: string | null
          message_id: string | null
          payload: NonNullable<Json>
          provider: string
          received_at: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type?: string
          from_email?: string | null
          id?: string
          matched_enrollment_id?: string | null
          message_id?: string | null
          payload?: NonNullable<Json>
          provider: string
          received_at?: string
          subject?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          from_email?: string | null
          id?: string
          matched_enrollment_id?: string | null
          message_id?: string | null
          payload?: NonNullable<Json>
          provider?: string
          received_at?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inbound_reply_events_matched_enrollment_id_fkey"
            columns: ["matched_enrollment_id"]
            isOneToOne: false
            referencedRelation: "sequence_enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      indicadores_360_chaves: {
        Row: {
          ativo: boolean
          chave_hash: string
          criado_em: string
          empresa_id: string | null
          expira_em: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          chave_hash: string
          criado_em?: string
          empresa_id?: string | null
          expira_em?: string | null
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          chave_hash?: string
          criado_em?: string
          empresa_id?: string | null
          expira_em?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      integration_autotest_jobs: {
        Row: {
          failed: number | null
          finished_at: string | null
          id: string
          results: Json | null
          started_at: string
          status: string
          succeeded: number | null
          total: number | null
        }
        ComputedFields: never
        Insert: {
          failed?: number | null
          finished_at?: string | null
          id?: string
          results?: Json | null
          started_at?: string
          status?: string
          succeeded?: number | null
          total?: number | null
        }
        Update: {
          failed?: number | null
          finished_at?: string | null
          id?: string
          results?: Json | null
          started_at?: string
          status?: string
          succeeded?: number | null
          total?: number | null
        }
        Relationships: []
      }
      integration_autotest_settings: {
        Row: {
          enabled: boolean
          failure_window_minutes: number
          id: string
          interval_minutes: number
          singleton: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          failure_window_minutes?: number
          id?: string
          interval_minutes?: number
          singleton?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          enabled?: boolean
          failure_window_minutes?: number
          id?: string
          interval_minutes?: number
          singleton?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      integration_connections: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          created_by: string | null
          enabled: boolean
          id: string
          kind: Database["public"]["Enums"]["integration_kind"]
          label: string
          secret_refs: string[]
          source: Database["public"]["Enums"]["integration_source"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          id?: string
          kind?: Database["public"]["Enums"]["integration_kind"]
          label: string
          secret_refs?: string[]
          source?: Database["public"]["Enums"]["integration_source"]
          updated_at?: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          id?: string
          kind?: Database["public"]["Enums"]["integration_kind"]
          label?: string
          secret_refs?: string[]
          source?: Database["public"]["Enums"]["integration_source"]
          updated_at?: string
        }
        Relationships: []
      }
      integration_health_checks: {
        Row: {
          checked_at: string
          connection_id: string
          details: Json | null
          error: string | null
          id: string
          latency_ms: number | null
          status: Database["public"]["Enums"]["integration_health_status"]
          triggered_by: Database["public"]["Enums"]["integration_trigger"]
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          connection_id: string
          details?: Json | null
          error?: string | null
          id?: string
          latency_ms?: number | null
          status: Database["public"]["Enums"]["integration_health_status"]
          triggered_by?: Database["public"]["Enums"]["integration_trigger"]
        }
        Update: {
          checked_at?: string
          connection_id?: string
          details?: Json | null
          error?: string | null
          id?: string
          latency_ms?: number | null
          status?: Database["public"]["Enums"]["integration_health_status"]
          triggered_by?: Database["public"]["Enums"]["integration_trigger"]
        }
        Relationships: [
          {
            foreignKeyName: "integration_health_checks_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "integration_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_logs: {
        Row: {
          details: Json | null
          error_message: string | null
          event_type: string
          id: string
          integration_type: string
          metadata: Json | null
          recipient: string | null
          status: string
          timestamp: string | null
        }
        ComputedFields: never
        Insert: {
          details?: Json | null
          error_message?: string | null
          event_type: string
          id?: string
          integration_type: string
          metadata?: Json | null
          recipient?: string | null
          status: string
          timestamp?: string | null
        }
        Update: {
          details?: Json | null
          error_message?: string | null
          event_type?: string
          id?: string
          integration_type?: string
          metadata?: Json | null
          recipient?: string | null
          status?: string
          timestamp?: string | null
        }
        Relationships: []
      }
      integration_secret_refs: {
        Row: {
          created_at: string
          credential_id: string
          id: string
          key: string
          owner_id: string
          secret_ref: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credential_id: string
          id?: string
          key: string
          owner_id: string
          secret_ref: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          credential_id?: string
          id?: string
          key?: string
          owner_id?: string
          secret_ref?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_secret_refs_credential_id_fkey"
            columns: ["credential_id"]
            isOneToOne: false
            referencedRelation: "channel_credentials"
            referencedColumns: ["id"]
          },
        ]
      }
      intent_audit_logs: {
        Row: {
          created_at: string
          created_by: string | null
          details: Json | null
          event_type: string
          id: string
          lead_id: string | null
          rule_applied: Json | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          details?: Json | null
          event_type: string
          id?: string
          lead_id?: string | null
          rule_applied?: Json | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          details?: Json | null
          event_type?: string
          id?: string
          lead_id?: string | null
          rule_applied?: Json | null
        }
        Relationships: []
      }
      internal_edge_job_allowlist: {
        Row: {
          created_at: string
          function_name: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          function_name: string
          note?: string | null
        }
        Update: {
          created_at?: string
          function_name?: string
          note?: string | null
        }
        Relationships: []
      }
      inventory_levels: {
        Row: {
          created_at: string
          current_stock: number
          id: string
          last_restock_date: string | null
          lead_time_days: number | null
          max_stock_level: number
          min_stock_level: number
          product_id: string | null
          reorder_point: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_stock?: number
          id?: string
          last_restock_date?: string | null
          lead_time_days?: number | null
          max_stock_level?: number
          min_stock_level?: number
          product_id?: string | null
          reorder_point?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_stock?: number
          id?: string
          last_restock_date?: string | null
          lead_time_days?: number | null
          max_stock_level?: number
          min_stock_level?: number
          product_id?: string | null
          reorder_point?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_levels_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_levels_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
        ]
      }
      ip_whitelist: {
        Row: {
          added_by: string | null
          created_at: string | null
          description: string | null
          id: string
          ip_address: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          ip_address: string
          updated_at?: string | null
        }
        Update: {
          added_by?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          ip_address?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      known_devices: {
        Row: {
          browser: string | null
          created_at: string | null
          device_fingerprint: string
          device_name: string | null
          first_seen_at: string | null
          id: string
          ip_address: string | null
          is_trusted: boolean | null
          last_seen_at: string | null
          location: string | null
          os: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          browser?: string | null
          created_at?: string | null
          device_fingerprint: string
          device_name?: string | null
          first_seen_at?: string | null
          id?: string
          ip_address?: string | null
          is_trusted?: boolean | null
          last_seen_at?: string | null
          location?: string | null
          os?: string | null
          user_id: string
        }
        Update: {
          browser?: string | null
          created_at?: string | null
          device_fingerprint?: string
          device_name?: string | null
          first_seen_at?: string | null
          id?: string
          ip_address?: string | null
          is_trusted?: boolean | null
          last_seen_at?: string | null
          location?: string | null
          os?: string | null
          user_id?: string
        }
        Relationships: []
      }
      kudos: {
        Row: {
          created_at: string
          from_salesperson_id: string
          id: string
          is_pinned: boolean
          kudos_type: string
          message: string
          to_salesperson_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_salesperson_id: string
          id?: string
          is_pinned?: boolean
          kudos_type?: string
          message: string
          to_salesperson_id: string
        }
        Update: {
          created_at?: string
          from_salesperson_id?: string
          id?: string
          is_pinned?: boolean
          kudos_type?: string
          message?: string
          to_salesperson_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kudos_from_salesperson_id_fkey"
            columns: ["from_salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kudos_from_salesperson_id_fkey"
            columns: ["from_salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kudos_from_salesperson_id_fkey"
            columns: ["from_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kudos_from_salesperson_id_fkey"
            columns: ["from_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kudos_to_salesperson_id_fkey"
            columns: ["to_salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kudos_to_salesperson_id_fkey"
            columns: ["to_salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kudos_to_salesperson_id_fkey"
            columns: ["to_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kudos_to_salesperson_id_fkey"
            columns: ["to_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_assignments: {
        Row: {
          assigned_at: string
          id: string
          metadata: Json | null
          rule_id: string | null
          sale_id: string
          salesperson_id: string
          strategy_used: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          id?: string
          metadata?: Json | null
          rule_id?: string | null
          sale_id: string
          salesperson_id: string
          strategy_used: string
        }
        Update: {
          assigned_at?: string
          id?: string
          metadata?: Json | null
          rule_id?: string | null
          sale_id?: string
          salesperson_id?: string
          strategy_used?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_assignments_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "lead_routing_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_assignments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_assignments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_assignments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_assignments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_assignments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_assignments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_churn_risk: {
        Row: {
          detected_at: string | null
          factors: Json | null
          id: string
          risk_level: string | null
          risk_score: number | null
          sale_id: string
          status: string | null
        }
        ComputedFields: never
        Insert: {
          detected_at?: string | null
          factors?: Json | null
          id?: string
          risk_level?: string | null
          risk_score?: number | null
          sale_id: string
          status?: string | null
        }
        Update: {
          detected_at?: string | null
          factors?: Json | null
          id?: string
          risk_level?: string | null
          risk_score?: number | null
          sale_id?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_churn_risk_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_churn_risk_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_detailed_logs: {
        Row: {
          action: string
          client_id: string
          created_at: string | null
          created_by: string | null
          details: Json | null
          event_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          client_id: string
          created_at?: string | null
          created_by?: string | null
          details?: Json | null
          event_type: string
          id?: string
        }
        Update: {
          action?: string
          client_id?: string
          created_at?: string | null
          created_by?: string | null
          details?: Json | null
          event_type?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_detailed_logs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "lead_detailed_logs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_detailed_logs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_detailed_logs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_detailed_logs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_intelligence_metrics: {
        Row: {
          avg_score: number | null
          captured_at: string | null
          cold_count: number | null
          distribution: Json | null
          hot_count: number | null
          id: string
          warm_count: number | null
        }
        ComputedFields: never
        Insert: {
          avg_score?: number | null
          captured_at?: string | null
          cold_count?: number | null
          distribution?: Json | null
          hot_count?: number | null
          id?: string
          warm_count?: number | null
        }
        Update: {
          avg_score?: number | null
          captured_at?: string | null
          cold_count?: number | null
          distribution?: Json | null
          hot_count?: number | null
          id?: string
          warm_count?: number | null
        }
        Relationships: []
      }
      lead_routing_log: {
        Row: {
          client_id: string | null
          created_at: string
          from_salesperson_id: string | null
          id: string
          notes: string | null
          routing_reason: string
          to_salesperson_id: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          from_salesperson_id?: string | null
          id?: string
          notes?: string | null
          routing_reason: string
          to_salesperson_id?: string | null
        }
        Update: {
          client_id?: string | null
          created_at?: string
          from_salesperson_id?: string | null
          id?: string
          notes?: string | null
          routing_reason?: string
          to_salesperson_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_routing_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "lead_routing_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_routing_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_routing_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_routing_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_routing_log_from_salesperson_id_fkey"
            columns: ["from_salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_routing_log_from_salesperson_id_fkey"
            columns: ["from_salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_routing_log_from_salesperson_id_fkey"
            columns: ["from_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_routing_log_from_salesperson_id_fkey"
            columns: ["from_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_routing_log_to_salesperson_id_fkey"
            columns: ["to_salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_routing_log_to_salesperson_id_fkey"
            columns: ["to_salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_routing_log_to_salesperson_id_fkey"
            columns: ["to_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_routing_log_to_salesperson_id_fkey"
            columns: ["to_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_routing_rules: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          filter_job_titles: string[] | null
          filter_min_value: number | null
          filter_products: string[] | null
          filter_role: string | null
          filter_source: string | null
          filter_state: string | null
          id: string
          is_active: boolean
          name: string
          priority: number
          strategy: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          filter_job_titles?: string[] | null
          filter_min_value?: number | null
          filter_products?: string[] | null
          filter_role?: string | null
          filter_source?: string | null
          filter_state?: string | null
          id?: string
          is_active?: boolean
          name: string
          priority?: number
          strategy?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          filter_job_titles?: string[] | null
          filter_min_value?: number | null
          filter_products?: string[] | null
          filter_role?: string | null
          filter_source?: string | null
          filter_state?: string | null
          id?: string
          is_active?: boolean
          name?: string
          priority?: number
          strategy?: string
          updated_at?: string
        }
        Relationships: []
      }
      lead_score_explanations: {
        Row: {
          baseline_score: number
          calculated_at: string
          created_at: string
          id: string
          model_version: string
          narrative: string | null
          recommendations: NonNullable<Json>
          sale_id: string
          score: number
          top_drivers: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          baseline_score?: number
          calculated_at?: string
          created_at?: string
          id?: string
          model_version?: string
          narrative?: string | null
          recommendations?: NonNullable<Json>
          sale_id: string
          score: number
          top_drivers?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          baseline_score?: number
          calculated_at?: string
          created_at?: string
          id?: string
          model_version?: string
          narrative?: string | null
          recommendations?: NonNullable<Json>
          sale_id?: string
          score?: number
          top_drivers?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_score_explanations_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_score_explanations_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_score_history: {
        Row: {
          factors: NonNullable<Json>
          id: string
          recorded_at: string
          sale_id: string
          score: number
        }
        ComputedFields: never
        Insert: {
          factors?: NonNullable<Json>
          id?: string
          recorded_at?: string
          sale_id: string
          score: number
        }
        Update: {
          factors?: NonNullable<Json>
          id?: string
          recorded_at?: string
          sale_id?: string
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "lead_score_history_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_score_history_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_score_trends: {
        Row: {
          captured_at: string | null
          id: string
          sale_id: string
          score: number
        }
        ComputedFields: never
        Insert: {
          captured_at?: string | null
          id?: string
          sale_id: string
          score: number
        }
        Update: {
          captured_at?: string | null
          id?: string
          sale_id?: string
          score?: number
        }
        Relationships: []
      }
      lead_scores: {
        Row: {
          calculated_at: string
          created_at: string
          factors: NonNullable<Json>
          id: string
          sale_id: string
          score: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calculated_at?: string
          created_at?: string
          factors?: NonNullable<Json>
          id?: string
          sale_id: string
          score?: number
          updated_at?: string
        }
        Update: {
          calculated_at?: string
          created_at?: string
          factors?: NonNullable<Json>
          id?: string
          sale_id?: string
          score?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_scores_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_scores_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_source_configs: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          monthly_budget: number | null
          source_name: string
          target_cpl: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          monthly_budget?: number | null
          source_name: string
          target_cpl?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          monthly_budget?: number | null
          source_name?: string
          target_cpl?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      league_history: {
        Row: {
          created_at: string | null
          demoted: boolean | null
          id: string
          league_id: string | null
          promoted: boolean | null
          rank_achieved: number | null
          salesperson_id: string
          season_date: string | null
          xp_earned: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          demoted?: boolean | null
          id?: string
          league_id?: string | null
          promoted?: boolean | null
          rank_achieved?: number | null
          salesperson_id: string
          season_date?: string | null
          xp_earned?: number | null
        }
        Update: {
          created_at?: string | null
          demoted?: boolean | null
          id?: string
          league_id?: string | null
          promoted?: boolean | null
          rank_achieved?: number | null
          salesperson_id?: string
          season_date?: string | null
          xp_earned?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "league_history_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      league_members: {
        Row: {
          current_streak: number | null
          demoted_at: string | null
          id: string
          joined_at: string
          last_reset_xp: number | null
          league_id: string
          max_streak: number | null
          promoted_at: string | null
          salesperson_id: string
          updated_at: string
          weekly_xp: number
        }
        ComputedFields: never
        Insert: {
          current_streak?: number | null
          demoted_at?: string | null
          id?: string
          joined_at?: string
          last_reset_xp?: number | null
          league_id: string
          max_streak?: number | null
          promoted_at?: string | null
          salesperson_id: string
          updated_at?: string
          weekly_xp?: number
        }
        Update: {
          current_streak?: number | null
          demoted_at?: string | null
          id?: string
          joined_at?: string
          last_reset_xp?: number | null
          league_id?: string
          max_streak?: number | null
          promoted_at?: string | null
          salesperson_id?: string
          updated_at?: string
          weekly_xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "league_members_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_members_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_members_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_members_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_members_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      leagues: {
        Row: {
          color: string
          created_at: string
          demotion_slots: number
          icon: string
          id: string
          min_xp: number
          name: string
          promotion_slots: number
          tier: number
          xp_bonus_percent: number
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          demotion_slots?: number
          icon?: string
          id?: string
          min_xp?: number
          name: string
          promotion_slots?: number
          tier?: number
          xp_bonus_percent?: number
        }
        Update: {
          color?: string
          created_at?: string
          demotion_slots?: number
          icon?: string
          id?: string
          min_xp?: number
          name?: string
          promotion_slots?: number
          tier?: number
          xp_bonus_percent?: number
        }
        Relationships: []
      }
      login_alerts: {
        Row: {
          acknowledged: boolean | null
          acknowledged_at: string | null
          alert_type: string | null
          browser: string | null
          created_at: string | null
          device_fingerprint: string
          email_sent: boolean | null
          email_sent_at: string | null
          id: string
          ip_address: string | null
          location: string | null
          os: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acknowledged?: boolean | null
          acknowledged_at?: string | null
          alert_type?: string | null
          browser?: string | null
          created_at?: string | null
          device_fingerprint: string
          email_sent?: boolean | null
          email_sent_at?: string | null
          id?: string
          ip_address?: string | null
          location?: string | null
          os?: string | null
          user_id: string
        }
        Update: {
          acknowledged?: boolean | null
          acknowledged_at?: string | null
          alert_type?: string | null
          browser?: string | null
          created_at?: string | null
          device_fingerprint?: string
          email_sent?: boolean | null
          email_sent_at?: string | null
          id?: string
          ip_address?: string | null
          location?: string | null
          os?: string | null
          user_id?: string
        }
        Relationships: []
      }
      login_attempts: {
        Row: {
          created_at: string | null
          email: string
          failure_reason: string | null
          id: string
          ip_address: string | null
          success: boolean | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email: string
          failure_reason?: string | null
          id?: string
          ip_address?: string | null
          success?: boolean | null
          user_agent?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          failure_reason?: string | null
          id?: string
          ip_address?: string | null
          success?: boolean | null
          user_agent?: string | null
        }
        Relationships: []
      }
      maintenance_log: {
        Row: {
          completed_at: string | null
          error_message: string | null
          id: string
          job_name: string
          metadata: Json | null
          rows_affected: number | null
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          error_message?: string | null
          id?: string
          job_name: string
          metadata?: Json | null
          rows_affected?: number | null
          started_at?: string
          status?: string
        }
        Update: {
          completed_at?: string | null
          error_message?: string | null
          id?: string
          job_name?: string
          metadata?: Json | null
          rows_affected?: number | null
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      message_templates: {
        Row: {
          body: string
          category: string | null
          channel: string
          created_at: string
          id: string
          is_active: boolean | null
          name: string
          pipeline_stage: string | null
          salesperson_id: string
          subject: string | null
          updated_at: string
          usage_count: number | null
          variables: string[] | null
        }
        ComputedFields: never
        Insert: {
          body: string
          category?: string | null
          channel?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          name: string
          pipeline_stage?: string | null
          salesperson_id: string
          subject?: string | null
          updated_at?: string
          usage_count?: number | null
          variables?: string[] | null
        }
        Update: {
          body?: string
          category?: string | null
          channel?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          name?: string
          pipeline_stage?: string | null
          salesperson_id?: string
          subject?: string | null
          updated_at?: string
          usage_count?: number | null
          variables?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "message_templates_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_templates_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_templates_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_templates_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      mfa_verification_attempts: {
        Row: {
          created_at: string | null
          id: string
          ip_address: string | null
          method: string
          success: boolean | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          ip_address?: string | null
          method: string
          success?: boolean | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          ip_address?: string | null
          method?: string
          success?: boolean | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      migration_log: {
        Row: {
          executed_at: string | null
          id: number
          migration_name: string
          notes: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          executed_at?: string | null
          id?: number
          migration_name: string
          notes?: string | null
          status: string
        }
        Update: {
          executed_at?: string | null
          id?: number
          migration_name?: string
          notes?: string | null
          status?: string
        }
        Relationships: []
      }
      monthly_sales_summary: {
        Row: {
          deals: number | null
          demo_deals: number
          demo_lost_deals: number
          demo_revenue: number
          demo_won_deals: number
          lost_deals: number
          month: string
          revenue: number | null
          updated_at: string | null
          won_deals: number | null
        }
        ComputedFields: never
        Insert: {
          deals?: number | null
          demo_deals?: number
          demo_lost_deals?: number
          demo_revenue?: number
          demo_won_deals?: number
          lost_deals?: number
          month: string
          revenue?: number | null
          updated_at?: string | null
          won_deals?: number | null
        }
        Update: {
          deals?: number | null
          demo_deals?: number
          demo_lost_deals?: number
          demo_revenue?: number
          demo_won_deals?: number
          lost_deals?: number
          month?: string
          revenue?: number | null
          updated_at?: string | null
          won_deals?: number | null
        }
        Relationships: []
      }
      mood_entries: {
        Row: {
          created_at: string
          entry_date: string
          id: string
          mood_value: number
          salesperson_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_date?: string
          id?: string
          mood_value: number
          salesperson_id: string
        }
        Update: {
          created_at?: string
          entry_date?: string
          id?: string
          mood_value?: number
          salesperson_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mood_entries_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mood_entries_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mood_entries_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mood_entries_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      mql_qualifications: {
        Row: {
          authority_level: string | null
          budget_range: string | null
          competitors: string[] | null
          created_at: string | null
          decision_process: string | null
          id: string
          need_urgency: string | null
          nurture_reason: string | null
          pain_points: string[] | null
          qualification_status: string | null
          qualified_by: string | null
          sale_id: string | null
          timeline: string | null
          unqualified_reason: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          authority_level?: string | null
          budget_range?: string | null
          competitors?: string[] | null
          created_at?: string | null
          decision_process?: string | null
          id?: string
          need_urgency?: string | null
          nurture_reason?: string | null
          pain_points?: string[] | null
          qualification_status?: string | null
          qualified_by?: string | null
          sale_id?: string | null
          timeline?: string | null
          unqualified_reason?: string | null
          updated_at?: string | null
        }
        Update: {
          authority_level?: string | null
          budget_range?: string | null
          competitors?: string[] | null
          created_at?: string | null
          decision_process?: string | null
          id?: string
          need_urgency?: string | null
          nurture_reason?: string | null
          pain_points?: string[] | null
          qualification_status?: string | null
          qualified_by?: string | null
          sale_id?: string | null
          timeline?: string | null
          unqualified_reason?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mql_qualifications_qualified_by_fkey"
            columns: ["qualified_by"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mql_qualifications_qualified_by_fkey"
            columns: ["qualified_by"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mql_qualifications_qualified_by_fkey"
            columns: ["qualified_by"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mql_qualifications_qualified_by_fkey"
            columns: ["qualified_by"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mql_qualifications_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mql_qualifications_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          consecutive_days_threshold: number
          created_at: string
          email: string
          frequency: string
          id: string
          inactive_threshold_days: number
          is_active: boolean
          notify_at_risk_goals: boolean
          notify_inactive_clients: boolean
          notify_stagnant_deals: boolean
          preferred_time: string
          stagnant_threshold_days: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          consecutive_days_threshold?: number
          created_at?: string
          email: string
          frequency?: string
          id?: string
          inactive_threshold_days?: number
          is_active?: boolean
          notify_at_risk_goals?: boolean
          notify_inactive_clients?: boolean
          notify_stagnant_deals?: boolean
          preferred_time?: string
          stagnant_threshold_days?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          consecutive_days_threshold?: number
          created_at?: string
          email?: string
          frequency?: string
          id?: string
          inactive_threshold_days?: number
          is_active?: boolean
          notify_at_risk_goals?: boolean
          notify_inactive_clients?: boolean
          notify_stagnant_deals?: boolean
          preferred_time?: string
          stagnant_threshold_days?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          action_label: string | null
          action_url: string | null
          archived_at: string | null
          category: string
          created_at: string
          expires_at: string | null
          icon: string | null
          id: string
          message: string | null
          metadata: Json | null
          priority: string
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_label?: string | null
          action_url?: string | null
          archived_at?: string | null
          category?: string
          created_at?: string
          expires_at?: string | null
          icon?: string | null
          id?: string
          message?: string | null
          metadata?: Json | null
          priority?: string
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          action_label?: string | null
          action_url?: string | null
          archived_at?: string | null
          category?: string
          created_at?: string
          expires_at?: string | null
          icon?: string | null
          id?: string
          message?: string | null
          metadata?: Json | null
          priority?: string
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      nps_surveys: {
        Row: {
          client_name: string
          comment: string | null
          created_at: string
          id: string
          responded_at: string | null
          sale_id: string | null
          salesperson_id: string | null
          score: number | null
          score_ces: number | null
          sent_at: string | null
          status: string
          survey_type: string
        }
        ComputedFields: never
        Insert: {
          client_name: string
          comment?: string | null
          created_at?: string
          id?: string
          responded_at?: string | null
          sale_id?: string | null
          salesperson_id?: string | null
          score?: number | null
          score_ces?: number | null
          sent_at?: string | null
          status?: string
          survey_type?: string
        }
        Update: {
          client_name?: string
          comment?: string | null
          created_at?: string
          id?: string
          responded_at?: string | null
          sale_id?: string | null
          salesperson_id?: string | null
          score?: number | null
          score_ces?: number | null
          sent_at?: string | null
          status?: string
          survey_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "nps_surveys_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nps_surveys_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nps_surveys_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nps_surveys_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nps_surveys_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nps_surveys_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      objection_library: {
        Row: {
          best_response_recording_id: string | null
          best_response_text: string | null
          frequency_count: number
          id: string
          last_seen_at: string
          objection_type: string
          pattern_text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          best_response_recording_id?: string | null
          best_response_text?: string | null
          frequency_count?: number
          id?: string
          last_seen_at?: string
          objection_type: string
          pattern_text: string
          updated_at?: string
        }
        Update: {
          best_response_recording_id?: string | null
          best_response_text?: string | null
          frequency_count?: number
          id?: string
          last_seen_at?: string
          objection_type?: string
          pattern_text?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "objection_library_best_response_recording_id_fkey"
            columns: ["best_response_recording_id"]
            isOneToOne: false
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      objections_library: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          effectiveness_score: number | null
          id: string
          objection: string
          response: string
          tags: string[] | null
          updated_at: string
          usage_count: number | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          created_by?: string | null
          effectiveness_score?: number | null
          id?: string
          objection: string
          response: string
          tags?: string[] | null
          updated_at?: string
          usage_count?: number | null
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          effectiveness_score?: number | null
          id?: string
          objection?: string
          response?: string
          tags?: string[] | null
          updated_at?: string
          usage_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "objections_library_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "objections_library_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "objections_library_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "objections_library_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_journeys: {
        Row: {
          account_id: string
          completed_at: string | null
          created_at: string
          current_step: number
          id: string
          owner_salesperson_id: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["onboarding_status"]
          template_key: string
          total_steps: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          completed_at?: string | null
          created_at?: string
          current_step?: number
          id?: string
          owner_salesperson_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["onboarding_status"]
          template_key?: string
          total_steps?: number
          updated_at?: string
        }
        Update: {
          account_id?: string
          completed_at?: string | null
          created_at?: string
          current_step?: number
          id?: string
          owner_salesperson_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["onboarding_status"]
          template_key?: string
          total_steps?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_journeys_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_journeys_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_journeys_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_journeys_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_journeys_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_steps: {
        Row: {
          completed_at: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          journey_id: string
          order_index: number
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          journey_id: string
          order_index?: number
          status?: string
          title: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          journey_id?: string
          order_index?: number
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_steps_journey_id_fkey"
            columns: ["journey_id"]
            isOneToOne: false
            referencedRelation: "onboarding_journeys"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_mudanca: {
        Row: {
          canal: string
          id: string
          quote_id: string
          registrado_em: string
          registrado_por: string | null
          resolvida_em: string | null
          task_id: string | null
          texto: string
        }
        ComputedFields: never
        Insert: {
          canal: string
          id?: string
          quote_id: string
          registrado_em?: string
          registrado_por?: string | null
          resolvida_em?: string | null
          task_id?: string | null
          texto: string
        }
        Update: {
          canal?: string
          id?: string
          quote_id?: string
          registrado_em?: string
          registrado_por?: string | null
          resolvida_em?: string | null
          task_id?: string | null
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_mudanca_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_mudanca_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          color_name: string | null
          cortesia: boolean
          created_at: string
          eh_frete: boolean
          fornecimento: string | null
          gifts_item_id: string | null
          gifts_produto_id: string | null
          gifts_variante_id: string | null
          gravacao_definida_em: string | null
          gravacao_definida_por: string | null
          gravacao_externa: boolean | null
          id: string
          local_aplicacao: string | null
          ncm: string | null
          order_id: string
          personalizacao: Json | null
          product_name: string
          quantidade_personalizada: number | null
          quantity: number
          sku: string | null
          tamanho: string | null
          tecnica: string | null
          total_price: number | null
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          color_name?: string | null
          cortesia?: boolean
          created_at?: string
          eh_frete?: boolean
          fornecimento?: string | null
          gifts_item_id?: string | null
          gifts_produto_id?: string | null
          gifts_variante_id?: string | null
          gravacao_definida_em?: string | null
          gravacao_definida_por?: string | null
          gravacao_externa?: boolean | null
          id?: string
          local_aplicacao?: string | null
          ncm?: string | null
          order_id: string
          personalizacao?: Json | null
          product_name: string
          quantidade_personalizada?: number | null
          quantity?: number
          sku?: string | null
          tamanho?: string | null
          tecnica?: string | null
          total_price?: number | null
          unit_price?: number
        }
        Update: {
          color_name?: string | null
          cortesia?: boolean
          created_at?: string
          eh_frete?: boolean
          fornecimento?: string | null
          gifts_item_id?: string | null
          gifts_produto_id?: string | null
          gifts_variante_id?: string | null
          gravacao_definida_em?: string | null
          gravacao_definida_por?: string | null
          gravacao_externa?: boolean | null
          id?: string
          local_aplicacao?: string | null
          ncm?: string | null
          order_id?: string
          personalizacao?: Json | null
          product_name?: string
          quantidade_personalizada?: number | null
          quantity?: number
          sku?: string | null
          tamanho?: string | null
          tecnica?: string | null
          total_price?: number | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "vw_pedidos_reais"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_events: {
        Row: {
          created_at: string
          description: string | null
          id: string
          order_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          order_id: string
          status: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_status_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "vw_pedidos_reais"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          cancellation_reason: string | null
          client_id: string | null
          cliente_cnpj: string | null
          cliente_inscricao_estadual: string | null
          cliente_razao_social: string | null
          condicao_pagamento: string | null
          created_at: string
          credit_decided_at: string | null
          credit_limit_approved: number | null
          credit_max_installments: number | null
          credit_notes: string | null
          credit_refusal_reason: string | null
          credit_status: string
          data_evento: string | null
          eh_teste: boolean
          entregas: Json | null
          etapa: string | null
          etapa_em: string | null
          id: string
          inicio_contagem: string | null
          metadata: Json | null
          modo_fiscal: string | null
          modo_fiscal_a_conferir: string | null
          modo_fiscal_em: string | null
          modo_fiscal_motivo: string | null
          modo_fiscal_versao: number | null
          notes: string | null
          order_number: string
          prazo_avaliacao_id: string | null
          prazo_prometido: string | null
          prioridade_producao: string | null
          quote_id: string | null
          salesperson_id: string | null
          shipping: number
          sinal_percentual: number | null
          sinal_valor: number | null
          singu_contato_id: string | null
          singu_empresa_id: string | null
          status: string
          subtotal: number
          tipo_pedido: string | null
          total: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cancellation_reason?: string | null
          client_id?: string | null
          cliente_cnpj?: string | null
          cliente_inscricao_estadual?: string | null
          cliente_razao_social?: string | null
          condicao_pagamento?: string | null
          created_at?: string
          credit_decided_at?: string | null
          credit_limit_approved?: number | null
          credit_max_installments?: number | null
          credit_notes?: string | null
          credit_refusal_reason?: string | null
          credit_status?: string
          data_evento?: string | null
          eh_teste?: boolean
          entregas?: Json | null
          etapa?: string | null
          etapa_em?: string | null
          id?: string
          inicio_contagem?: string | null
          metadata?: Json | null
          modo_fiscal?: string | null
          modo_fiscal_a_conferir?: string | null
          modo_fiscal_em?: string | null
          modo_fiscal_motivo?: string | null
          modo_fiscal_versao?: number | null
          notes?: string | null
          order_number: string
          prazo_avaliacao_id?: string | null
          prazo_prometido?: string | null
          prioridade_producao?: string | null
          quote_id?: string | null
          salesperson_id?: string | null
          shipping?: number
          sinal_percentual?: number | null
          sinal_valor?: number | null
          singu_contato_id?: string | null
          singu_empresa_id?: string | null
          status?: string
          subtotal?: number
          tipo_pedido?: string | null
          total?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          cancellation_reason?: string | null
          client_id?: string | null
          cliente_cnpj?: string | null
          cliente_inscricao_estadual?: string | null
          cliente_razao_social?: string | null
          condicao_pagamento?: string | null
          created_at?: string
          credit_decided_at?: string | null
          credit_limit_approved?: number | null
          credit_max_installments?: number | null
          credit_notes?: string | null
          credit_refusal_reason?: string | null
          credit_status?: string
          data_evento?: string | null
          eh_teste?: boolean
          entregas?: Json | null
          etapa?: string | null
          etapa_em?: string | null
          id?: string
          inicio_contagem?: string | null
          metadata?: Json | null
          modo_fiscal?: string | null
          modo_fiscal_a_conferir?: string | null
          modo_fiscal_em?: string | null
          modo_fiscal_motivo?: string | null
          modo_fiscal_versao?: number | null
          notes?: string | null
          order_number?: string
          prazo_avaliacao_id?: string | null
          prazo_prometido?: string | null
          prioridade_producao?: string | null
          quote_id?: string | null
          salesperson_id?: string | null
          shipping?: number
          sinal_percentual?: number | null
          sinal_valor?: number | null
          singu_contato_id?: string | null
          singu_empresa_id?: string | null
          status?: string
          subtotal?: number
          tipo_pedido?: string | null
          total?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_prazo_avaliacao_id_fkey"
            columns: ["prazo_avaliacao_id"]
            isOneToOne: false
            referencedRelation: "comercial_politica_avaliacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      outbound_messages: {
        Row: {
          body: string | null
          channel: string
          created_at: string
          delivered_at: string | null
          enrollment_id: string | null
          error: string | null
          id: string
          metadata: NonNullable<Json>
          owner_id: string
          provider: string
          provider_message_id: string | null
          read_at: string | null
          sent_at: string | null
          status: string
          step_id: string | null
          template_id: string | null
          to_number: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          channel: string
          created_at?: string
          delivered_at?: string | null
          enrollment_id?: string | null
          error?: string | null
          id?: string
          metadata?: NonNullable<Json>
          owner_id: string
          provider: string
          provider_message_id?: string | null
          read_at?: string | null
          sent_at?: string | null
          status?: string
          step_id?: string | null
          template_id?: string | null
          to_number: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          channel?: string
          created_at?: string
          delivered_at?: string | null
          enrollment_id?: string | null
          error?: string | null
          id?: string
          metadata?: NonNullable<Json>
          owner_id?: string
          provider?: string
          provider_message_id?: string | null
          read_at?: string | null
          sent_at?: string | null
          status?: string
          step_id?: string | null
          template_id?: string | null
          to_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "outbound_messages_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "sequence_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outbound_messages_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "sequence_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      outbox: {
        Row: {
          chave_unica: string
          dados: NonNullable<Json>
          evento_id: string
          ids: NonNullable<Json>
          ocorrido_em: string
          origem: string
          tipo: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          chave_unica: string
          dados?: NonNullable<Json>
          evento_id?: string
          ids?: NonNullable<Json>
          ocorrido_em?: string
          origem: string
          tipo: string
          versao?: number
        }
        Update: {
          chave_unica?: string
          dados?: NonNullable<Json>
          evento_id?: string
          ids?: NonNullable<Json>
          ocorrido_em?: string
          origem?: string
          tipo?: string
          versao?: number
        }
        Relationships: []
      }
      outbox_entregas: {
        Row: {
          destino: string
          entregue_em: string | null
          evento_id: string
          proxima_tentativa_em: string
          reservado_em: string | null
          status: string
          tentativas: number
          ultimo_erro: string | null
        }
        ComputedFields: never
        Insert: {
          destino: string
          entregue_em?: string | null
          evento_id: string
          proxima_tentativa_em?: string
          reservado_em?: string | null
          status?: string
          tentativas?: number
          ultimo_erro?: string | null
        }
        Update: {
          destino?: string
          entregue_em?: string | null
          evento_id?: string
          proxima_tentativa_em?: string
          reservado_em?: string | null
          status?: string
          tentativas?: number
          ultimo_erro?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outbox_entregas_destino_fkey"
            columns: ["destino"]
            isOneToOne: false
            referencedRelation: "evento_destinos"
            referencedColumns: ["nome"]
          },
          {
            foreignKeyName: "outbox_entregas_destino_fkey"
            columns: ["destino"]
            isOneToOne: false
            referencedRelation: "evento_fila_saude"
            referencedColumns: ["destino"]
          },
          {
            foreignKeyName: "outbox_entregas_destino_fkey"
            columns: ["destino"]
            isOneToOne: false
            referencedRelation: "evento_rota_saude"
            referencedColumns: ["destino"]
          },
          {
            foreignKeyName: "outbox_entregas_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "outbox"
            referencedColumns: ["evento_id"]
          },
        ]
      }
      page_analytics: {
        Row: {
          created_at: string
          device_type: string | null
          duration_seconds: number | null
          entered_at: string
          exited_at: string | null
          id: string
          interactions: number | null
          page_title: string | null
          referrer_route: string | null
          route: string
          salesperson_id: string | null
          session_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_type?: string | null
          duration_seconds?: number | null
          entered_at?: string
          exited_at?: string | null
          id?: string
          interactions?: number | null
          page_title?: string | null
          referrer_route?: string | null
          route: string
          salesperson_id?: string | null
          session_id?: string | null
        }
        Update: {
          created_at?: string
          device_type?: string | null
          duration_seconds?: number | null
          entered_at?: string
          exited_at?: string | null
          id?: string
          interactions?: number | null
          page_title?: string | null
          referrer_route?: string | null
          route?: string
          salesperson_id?: string | null
          session_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "page_analytics_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_analytics_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_analytics_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_analytics_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      password_history: {
        Row: {
          created_at: string | null
          id: string
          password_hash: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          password_hash: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          password_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      password_reset_requests: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          ip_address: string | null
          rejection_reason: string | null
          requested_at: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_agent: string | null
          user_email: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          rejection_reason?: string | null
          requested_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_agent?: string | null
          user_email: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          rejection_reason?: string | null
          requested_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_agent?: string | null
          user_email?: string
          user_id?: string | null
        }
        Relationships: []
      }
      pedido_envio_parcial: {
        Row: {
          decidido_em: string | null
          decidido_por: string | null
          id: string
          itens: NonNullable<Json>
          motivo: string
          observacao: string | null
          order_id: string
          solicitado_em: string
          solicitado_por: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          decidido_em?: string | null
          decidido_por?: string | null
          id?: string
          itens: NonNullable<Json>
          motivo: string
          observacao?: string | null
          order_id: string
          solicitado_em?: string
          solicitado_por?: string | null
          status?: string
        }
        Update: {
          decidido_em?: string | null
          decidido_por?: string | null
          id?: string
          itens?: NonNullable<Json>
          motivo?: string
          observacao?: string | null
          order_id?: string
          solicitado_em?: string
          solicitado_por?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "pedido_envio_parcial_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_envio_parcial_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "vw_pedidos_reais"
            referencedColumns: ["id"]
          },
        ]
      }
      pedido_fato: {
        Row: {
          criado_em: string
          detalhe: string | null
          etapa: string | null
          evento_id: string
          id: number
          ocorrido_em: string
          order_id: string
          order_item_id: string | null
          quantidade: number | null
          referencia: string | null
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          detalhe?: string | null
          etapa?: string | null
          evento_id: string
          id?: never
          ocorrido_em: string
          order_id: string
          order_item_id?: string | null
          quantidade?: number | null
          referencia?: string | null
          tipo: string
          titulo: string
        }
        Update: {
          criado_em?: string
          detalhe?: string | null
          etapa?: string | null
          evento_id?: string
          id?: never
          ocorrido_em?: string
          order_id?: string
          order_item_id?: string | null
          quantidade?: number | null
          referencia?: string | null
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "pedido_fato_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_fato_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "vw_pedidos_reais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_fato_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_bets: {
        Row: {
          bet_type: string
          created_at: string
          current_value: number
          description: string | null
          ends_at: string
          id: string
          resolved_at: string | null
          salesperson_id: string
          starts_at: string
          status: string
          target_value: number
          updated_at: string
          xp_multiplier: number
          xp_wagered: number
        }
        ComputedFields: never
        Insert: {
          bet_type: string
          created_at?: string
          current_value?: number
          description?: string | null
          ends_at: string
          id?: string
          resolved_at?: string | null
          salesperson_id: string
          starts_at?: string
          status?: string
          target_value: number
          updated_at?: string
          xp_multiplier?: number
          xp_wagered?: number
        }
        Update: {
          bet_type?: string
          created_at?: string
          current_value?: number
          description?: string | null
          ends_at?: string
          id?: string
          resolved_at?: string | null
          salesperson_id?: string
          starts_at?: string
          status?: string
          target_value?: number
          updated_at?: string
          xp_multiplier?: number
          xp_wagered?: number
        }
        Relationships: [
          {
            foreignKeyName: "performance_bets_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_bets_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_bets_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_bets_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_impact_factors: {
        Row: {
          description: string | null
          factor_name: string | null
          id: string
          impact_score: number | null
          recorded_at: string | null
          salesperson_id: string
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          factor_name?: string | null
          id?: string
          impact_score?: number | null
          recorded_at?: string | null
          salesperson_id: string
        }
        Update: {
          description?: string | null
          factor_name?: string | null
          id?: string
          impact_score?: number | null
          recorded_at?: string | null
          salesperson_id?: string
        }
        Relationships: []
      }
      permissions: {
        Row: {
          action: string
          created_at: string
          description: string | null
          id: string
          name: string
          resource: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          resource: string
        }
        Update: {
          action?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          resource?: string
        }
        Relationships: []
      }
      person_intelligence: {
        Row: {
          created_at: string | null
          current_title: string | null
          email: string
          full_name: string | null
          id: string
          job_change_detected_at: string | null
          last_verified_at: string | null
          linkedin_url: string | null
          previous_titles: Json | null
          promotion_detected_at: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          current_title?: string | null
          email: string
          full_name?: string | null
          id?: string
          job_change_detected_at?: string | null
          last_verified_at?: string | null
          linkedin_url?: string | null
          previous_titles?: Json | null
          promotion_detected_at?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          current_title?: string | null
          email?: string
          full_name?: string | null
          id?: string
          job_change_detected_at?: string | null
          last_verified_at?: string | null
          linkedin_url?: string | null
          previous_titles?: Json | null
          promotion_detected_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      personal_assistant_briefings: {
        Row: {
          briefing_date: string
          content: string
          context_snapshot: Json | null
          created_at: string
          id: string
          model: string | null
          salesperson_id: string
          token_count: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          briefing_date?: string
          content: string
          context_snapshot?: Json | null
          created_at?: string
          id?: string
          model?: string | null
          salesperson_id: string
          token_count?: number | null
          updated_at?: string
        }
        Update: {
          briefing_date?: string
          content?: string
          context_snapshot?: Json | null
          created_at?: string
          id?: string
          model?: string | null
          salesperson_id?: string
          token_count?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      personal_assistant_nudges: {
        Row: {
          content: string
          context_snapshot: Json | null
          created_at: string
          feedback: string
          feedback_at: string | null
          id: string
          model: string | null
          salesperson_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content: string
          context_snapshot?: Json | null
          created_at?: string
          feedback?: string
          feedback_at?: string | null
          id?: string
          model?: string | null
          salesperson_id: string
          updated_at?: string
        }
        Update: {
          content?: string
          context_snapshot?: Json | null
          created_at?: string
          feedback?: string
          feedback_at?: string | null
          id?: string
          model?: string | null
          salesperson_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_assistant_nudges_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_assistant_nudges_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_assistant_nudges_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_assistant_nudges_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_coverage_recommendations: {
        Row: {
          acted_on: boolean
          acted_on_at: string | null
          acted_on_by: string | null
          action: string
          ai_generated: boolean
          created_at: string
          expected_impact_amount: number
          id: string
          priority: string
          snapshot_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          acted_on?: boolean
          acted_on_at?: string | null
          acted_on_by?: string | null
          action: string
          ai_generated?: boolean
          created_at?: string
          expected_impact_amount?: number
          id?: string
          priority?: string
          snapshot_id: string
          title: string
        }
        Update: {
          acted_on?: boolean
          acted_on_at?: string | null
          acted_on_by?: string | null
          action?: string
          ai_generated?: boolean
          created_at?: string
          expected_impact_amount?: number
          id?: string
          priority?: string
          snapshot_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_coverage_recommendations_snapshot_id_fkey"
            columns: ["snapshot_id"]
            isOneToOne: false
            referencedRelation: "pipeline_coverage_snapshots"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_coverage_snapshots: {
        Row: {
          calculated_at: string
          coverage_ratio: number
          created_at: string
          deals_count: number
          gap_to_target: number
          health: string
          id: string
          owner_id: string | null
          period_end: string
          period_start: string
          pipeline_amount: number
          quota_amount: number
          segment: string | null
          stage: string | null
          target_ratio: number
          weighted_pipeline: number
        }
        ComputedFields: never
        Insert: {
          calculated_at?: string
          coverage_ratio?: number
          created_at?: string
          deals_count?: number
          gap_to_target?: number
          health?: string
          id?: string
          owner_id?: string | null
          period_end: string
          period_start: string
          pipeline_amount?: number
          quota_amount?: number
          segment?: string | null
          stage?: string | null
          target_ratio?: number
          weighted_pipeline?: number
        }
        Update: {
          calculated_at?: string
          coverage_ratio?: number
          created_at?: string
          deals_count?: number
          gap_to_target?: number
          health?: string
          id?: string
          owner_id?: string | null
          period_end?: string
          period_start?: string
          pipeline_amount?: number
          quota_amount?: number
          segment?: string | null
          stage?: string | null
          target_ratio?: number
          weighted_pipeline?: number
        }
        Relationships: []
      }
      pipeline_inspection_snapshots: {
        Row: {
          days_in_stage: number
          days_since_activity: number | null
          health_score: number | null
          id: string
          inspected_at: string
          last_activity_at: string | null
          risk_flags: NonNullable<Json>
          sale_id: string
          stage: string
        }
        ComputedFields: never
        Insert: {
          days_in_stage?: number
          days_since_activity?: number | null
          health_score?: number | null
          id?: string
          inspected_at?: string
          last_activity_at?: string | null
          risk_flags?: NonNullable<Json>
          sale_id: string
          stage: string
        }
        Update: {
          days_in_stage?: number
          days_since_activity?: number | null
          health_score?: number | null
          id?: string
          inspected_at?: string
          last_activity_at?: string | null
          risk_flags?: NonNullable<Json>
          sale_id?: string
          stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_inspection_snapshots_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_inspection_snapshots_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_inspections: {
        Row: {
          amount_at_inspection: number | null
          created_at: string | null
          forecast_category_at_inspection:
            | Database["public"]["Enums"]["forecast_category"]
            | null
          id: string
          inspector_id: string | null
          next_steps_agreed: string[] | null
          notes: string | null
          risk_signals: Json | null
          sale_id: string | null
          status_at_inspection: string | null
        }
        ComputedFields: never
        Insert: {
          amount_at_inspection?: number | null
          created_at?: string | null
          forecast_category_at_inspection?:
            | Database["public"]["Enums"]["forecast_category"]
            | null
          id?: string
          inspector_id?: string | null
          next_steps_agreed?: string[] | null
          notes?: string | null
          risk_signals?: Json | null
          sale_id?: string | null
          status_at_inspection?: string | null
        }
        Update: {
          amount_at_inspection?: number | null
          created_at?: string | null
          forecast_category_at_inspection?:
            | Database["public"]["Enums"]["forecast_category"]
            | null
          id?: string
          inspector_id?: string | null
          next_steps_agreed?: string[] | null
          notes?: string | null
          risk_signals?: Json | null
          sale_id?: string | null
          status_at_inspection?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_inspections_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_inspections_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_stages: {
        Row: {
          color: string
          created_at: string
          id: string
          is_final: boolean
          label: string
          name: string
          pipeline_id: string
          probability: number
          stage_order: number
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          is_final?: boolean
          label: string
          name: string
          pipeline_id: string
          probability?: number
          stage_order?: number
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          is_final?: boolean
          label?: string
          name?: string
          pipeline_id?: string
          probability?: number
          stage_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_stages_pipeline_id_fkey"
            columns: ["pipeline_id"]
            isOneToOne: false
            referencedRelation: "pipelines"
            referencedColumns: ["id"]
          },
        ]
      }
      pipelines: {
        Row: {
          color: string
          created_at: string
          description: string | null
          display_order: number
          icon: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          description?: string | null
          display_order?: number
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          description?: string | null
          display_order?: number
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      plan_rollback_ddl: {
        Row: {
          captured_at: string | null
          ddl: string | null
          etapa: number
          id: number
          object_name: string
          object_type: string
        }
        ComputedFields: never
        Insert: {
          captured_at?: string | null
          ddl?: string | null
          etapa: number
          id?: number
          object_name: string
          object_type: string
        }
        Update: {
          captured_at?: string | null
          ddl?: string | null
          etapa?: number
          id?: number
          object_name?: string
          object_type?: string
        }
        Relationships: []
      }
      playbook_items: {
        Row: {
          asset_id: string | null
          content: string
          created_at: string
          id: string
          is_required: boolean
          item_order: number
          item_type: string
          playbook_id: string
          target_outcome: string | null
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          content: string
          created_at?: string
          id?: string
          is_required?: boolean
          item_order?: number
          item_type?: string
          playbook_id: string
          target_outcome?: string | null
        }
        Update: {
          asset_id?: string | null
          content?: string
          created_at?: string
          id?: string
          is_required?: boolean
          item_order?: number
          item_type?: string
          playbook_id?: string
          target_outcome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "playbook_items_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "sales_enablement_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_items_playbook_id_fkey"
            columns: ["playbook_id"]
            isOneToOne: false
            referencedRelation: "playbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_progress: {
        Row: {
          completed_at: string
          completed_by: string | null
          id: string
          playbook_item_id: string
          sale_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          completed_by?: string | null
          id?: string
          playbook_item_id: string
          sale_id: string
        }
        Update: {
          completed_at?: string
          completed_by?: string | null
          id?: string
          playbook_item_id?: string
          sale_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playbook_progress_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_progress_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_progress_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_progress_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_progress_playbook_item_id_fkey"
            columns: ["playbook_item_id"]
            isOneToOne: false
            referencedRelation: "playbook_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_progress_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_progress_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      playbooks: {
        Row: {
          created_at: string
          description: string | null
          id: string
          stage: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          stage: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          stage?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      portfolio_settings: {
        Row: {
          description: string | null
          id: string
          is_public: boolean
          setting_key: string
          setting_value: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string
          is_public?: boolean
          setting_key: string
          setting_value: string
          updated_at?: string
        }
        Update: {
          description?: string | null
          id?: string
          is_public?: boolean
          setting_key?: string
          setting_value?: string
          updated_at?: string
        }
        Relationships: []
      }
      price_alerts: {
        Row: {
          alert_type: string
          created_at: string
          id: string
          is_read: boolean
          new_price: number
          old_price: number | null
          price_change_percent: number | null
          product_id: string | null
          supplier_id: string | null
        }
        ComputedFields: never
        Insert: {
          alert_type: string
          created_at?: string
          id?: string
          is_read?: boolean
          new_price: number
          old_price?: number | null
          price_change_percent?: number | null
          product_id?: string | null
          supplier_id?: string | null
        }
        Update: {
          alert_type?: string
          created_at?: string
          id?: string
          is_read?: boolean
          new_price?: number
          old_price?: number | null
          price_change_percent?: number | null
          product_id?: string | null
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "price_alerts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_alerts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_alerts_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_alerts_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_active_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      price_history: {
        Row: {
          created_at: string
          id: string
          new_price: number
          old_price: number
          price_change_percent: number | null
          product_id: string | null
          recorded_at: string
          supplier_id: string | null
          supplier_product_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          new_price: number
          old_price: number
          price_change_percent?: never
          product_id?: string | null
          recorded_at?: string
          supplier_id?: string | null
          supplier_product_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          new_price?: number
          old_price?: number
          price_change_percent?: never
          product_id?: string | null
          recorded_at?: string
          supplier_id?: string | null
          supplier_product_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "price_history_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_history_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_history_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_history_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_active_suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_history_supplier_product_id_fkey"
            columns: ["supplier_product_id"]
            isOneToOne: false
            referencedRelation: "supplier_products"
            referencedColumns: ["id"]
          },
        ]
      }
      price_protection_rules: {
        Row: {
          auto_apply: boolean | null
          created_at: string | null
          id: string
          is_active: boolean | null
          min_margin_pct: number | null
          product_id: string | null
          target_position: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_apply?: boolean | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          min_margin_pct?: number | null
          product_id?: string | null
          target_position?: string | null
          updated_at?: string
        }
        Update: {
          auto_apply?: boolean | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          min_margin_pct?: number | null
          product_id?: string | null
          target_position?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_protection_rules_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_protection_rules_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_rules: {
        Row: {
          active: boolean | null
          created_at: string | null
          discount_percentage: number | null
          id: string
          min_quantity: number | null
          name: string
          product_id: string | null
          rule_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          discount_percentage?: number | null
          id?: string
          min_quantity?: number | null
          name: string
          product_id?: string | null
          rule_type: string
          updated_at?: string
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          discount_percentage?: number | null
          id?: string
          min_quantity?: number | null
          name?: string
          product_id?: string | null
          rule_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pricing_rules_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_rules_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
        ]
      }
      prize_wheel_prizes: {
        Row: {
          color: string
          created_at: string
          id: string
          is_active: boolean
          label: string
          prize_type: string
          prize_value: number
          probability: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          label: string
          prize_type: string
          prize_value: number
          probability?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          prize_type?: string
          prize_value?: number
          probability?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      prize_wheel_spins: {
        Row: {
          id: string
          prize_label: string
          prize_type: string
          prize_value: number
          request_id: string | null
          salesperson_id: string
          spun_at: string
          trigger_type: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          prize_label: string
          prize_type: string
          prize_value?: number
          request_id?: string | null
          salesperson_id: string
          spun_at?: string
          trigger_type?: string
        }
        Update: {
          id?: string
          prize_label?: string
          prize_type?: string
          prize_value?: number
          request_id?: string | null
          salesperson_id?: string
          spun_at?: string
          trigger_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "prize_wheel_spins_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prize_wheel_spins_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prize_wheel_spins_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prize_wheel_spins_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      product_stock_log: {
        Row: {
          change_amount: number
          created_at: string | null
          id: string
          product_id: string | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          change_amount: number
          created_at?: string | null
          id?: string
          product_id?: string | null
          reason?: string | null
        }
        Update: {
          change_amount?: number
          created_at?: string | null
          id?: string
          product_id?: string | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_stock_log_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_stock_log_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_usage: {
        Row: {
          client_id: string
          feature_name: string
          id: string
          last_used_at: string | null
          period_end: string | null
          period_start: string | null
          usage_count: number | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          feature_name: string
          id?: string
          last_used_at?: string | null
          period_end?: string | null
          period_start?: string | null
          usage_count?: number | null
        }
        Update: {
          client_id?: string
          feature_name?: string
          id?: string
          last_used_at?: string | null
          period_end?: string | null
          period_start?: string | null
          usage_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_usage_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "product_usage_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_usage_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_usage_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_usage_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      product_usage_events: {
        Row: {
          account_id: string
          event_type: string
          feature_key: string
          id: string
          metadata: NonNullable<Json>
          occurred_at: string
          user_email: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          event_type?: string
          feature_key: string
          id?: string
          metadata?: NonNullable<Json>
          occurred_at?: string
          user_email?: string | null
        }
        Update: {
          account_id?: string
          event_type?: string
          feature_key?: string
          id?: string
          metadata?: NonNullable<Json>
          occurred_at?: string
          user_email?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_usage_events_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      product_usage_summary: {
        Row: {
          account_id: string
          adoption_score: number
          computed_at: string
          dau: number
          last_login_at: string | null
          mau: number
          top_features: NonNullable<Json>
          wau: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          adoption_score?: number
          computed_at?: string
          dau?: number
          last_login_at?: string | null
          mau?: number
          top_features?: NonNullable<Json>
          wau?: number
        }
        Update: {
          account_id?: string
          adoption_score?: number
          computed_at?: string
          dau?: number
          last_login_at?: string | null
          mau?: number
          top_features?: NonNullable<Json>
          wau?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_usage_summary_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string
          cost_synced_at: string | null
          created_at: string
          default_cost: number | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          id: string
          min_stock_level: number | null
          name: string
          price: number
          rating: number
          sales_count: number
          sku: string | null
          status: string
          stock_quantity: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          cost_synced_at?: string | null
          created_at?: string
          default_cost?: number | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          id?: string
          min_stock_level?: number | null
          name: string
          price?: number
          rating?: number
          sales_count?: number
          sku?: string | null
          status?: string
          stock_quantity?: number | null
          updated_at?: string
        }
        Update: {
          category?: string
          cost_synced_at?: string | null
          created_at?: string
          default_cost?: number | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          id?: string
          min_stock_level?: number | null
          name?: string
          price?: number
          rating?: number
          sales_count?: number
          sku?: string | null
          status?: string
          stock_quantity?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      progressive_goals: {
        Row: {
          completed_levels: number
          created_at: string
          current_level: number
          current_progress: number
          current_target: number
          goal_type: string
          id: string
          multiplier: number
          salesperson_id: string
          total_xp_earned: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_levels?: number
          created_at?: string
          current_level?: number
          current_progress?: number
          current_target?: number
          goal_type?: string
          id?: string
          multiplier?: number
          salesperson_id: string
          total_xp_earned?: number
          updated_at?: string
        }
        Update: {
          completed_levels?: number
          created_at?: string
          current_level?: number
          current_progress?: number
          current_target?: number
          goal_type?: string
          id?: string
          multiplier?: number
          salesperson_id?: string
          total_xp_earned?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "progressive_goals_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progressive_goals_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progressive_goals_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progressive_goals_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_cadences: {
        Row: {
          cadence_id: string
          completed_at: string | null
          created_at: string
          current_step: number
          enrolled_via_rule_id: string | null
          enrollment_source: string
          funnel_stage: string | null
          id: string
          next_action_date: string | null
          paused_at: string | null
          paused_reason: string | null
          prioridade: string | null
          quote_id: string | null
          sale_id: string | null
          salesperson_id: string | null
          started_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cadence_id: string
          completed_at?: string | null
          created_at?: string
          current_step?: number
          enrolled_via_rule_id?: string | null
          enrollment_source?: string
          funnel_stage?: string | null
          id?: string
          next_action_date?: string | null
          paused_at?: string | null
          paused_reason?: string | null
          prioridade?: string | null
          quote_id?: string | null
          sale_id?: string | null
          salesperson_id?: string | null
          started_at?: string
          status?: string
          updated_at?: string
        }
        Update: {
          cadence_id?: string
          completed_at?: string | null
          created_at?: string
          current_step?: number
          enrolled_via_rule_id?: string | null
          enrollment_source?: string
          funnel_stage?: string | null
          id?: string
          next_action_date?: string | null
          paused_at?: string | null
          paused_reason?: string | null
          prioridade?: string | null
          quote_id?: string | null
          sale_id?: string | null
          salesperson_id?: string | null
          started_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_cadences_cadence_id_fkey"
            columns: ["cadence_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_cadences_enrolled_via_rule_id_fkey"
            columns: ["enrolled_via_rule_id"]
            isOneToOne: false
            referencedRelation: "cadence_enrollment_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_cadences_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_cadences_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_cadences_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_cadences_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_cadences_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_cadences_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_cadences_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      qbr_reports: {
        Row: {
          ai_narrative: string | null
          generated_at: string
          generated_by: string | null
          id: string
          metrics: NonNullable<Json>
          period_end: string
          period_label: string
          period_start: string
          recommendations: NonNullable<Json>
          salesperson_id: string | null
        }
        ComputedFields: never
        Insert: {
          ai_narrative?: string | null
          generated_at?: string
          generated_by?: string | null
          id?: string
          metrics?: NonNullable<Json>
          period_end: string
          period_label: string
          period_start: string
          recommendations?: NonNullable<Json>
          salesperson_id?: string | null
        }
        Update: {
          ai_narrative?: string | null
          generated_at?: string
          generated_by?: string | null
          id?: string
          metrics?: NonNullable<Json>
          period_end?: string
          period_label?: string
          period_start?: string
          recommendations?: NonNullable<Json>
          salesperson_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "qbr_reports_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qbr_reports_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qbr_reports_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qbr_reports_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      qbr_schedule: {
        Row: {
          account_id: string
          auto_generate: boolean
          created_at: string
          frequency: Database["public"]["Enums"]["qbr_frequency"]
          id: string
          is_active: boolean
          last_qbr_at: string | null
          next_qbr_at: string | null
          owner_salesperson_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          auto_generate?: boolean
          created_at?: string
          frequency?: Database["public"]["Enums"]["qbr_frequency"]
          id?: string
          is_active?: boolean
          last_qbr_at?: string | null
          next_qbr_at?: string | null
          owner_salesperson_id?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          auto_generate?: boolean
          created_at?: string
          frequency?: Database["public"]["Enums"]["qbr_frequency"]
          id?: string
          is_active?: boolean
          last_qbr_at?: string | null
          next_qbr_at?: string | null
          owner_salesperson_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "qbr_schedule_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qbr_schedule_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qbr_schedule_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qbr_schedule_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qbr_schedule_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      query_telemetry: {
        Row: {
          count_mode: string | null
          created_at: string
          duration_ms: number
          error_message: string | null
          id: string
          operation: string
          query_limit: number | null
          query_offset: number | null
          record_count: number | null
          rpc_name: string | null
          severity: string
          table_name: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          count_mode?: string | null
          created_at?: string
          duration_ms?: number
          error_message?: string | null
          id?: string
          operation?: string
          query_limit?: number | null
          query_offset?: number | null
          record_count?: number | null
          rpc_name?: string | null
          severity?: string
          table_name?: string | null
          user_id?: string | null
        }
        Update: {
          count_mode?: string | null
          created_at?: string
          duration_ms?: number
          error_message?: string | null
          id?: string
          operation?: string
          query_limit?: number | null
          query_offset?: number | null
          record_count?: number | null
          rpc_name?: string | null
          severity?: string
          table_name?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      quota_attainment_actions: {
        Row: {
          action_type: string
          created_at: string
          description: string | null
          expected_impact: number
          forecast_id: string
          id: string
          priority: number
          title: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string
          description?: string | null
          expected_impact?: number
          forecast_id: string
          id?: string
          priority?: number
          title: string
        }
        Update: {
          action_type?: string
          created_at?: string
          description?: string | null
          expected_impact?: number
          forecast_id?: string
          id?: string
          priority?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "quota_attainment_actions_forecast_id_fkey"
            columns: ["forecast_id"]
            isOneToOne: false
            referencedRelation: "quota_attainment_forecasts"
            referencedColumns: ["id"]
          },
        ]
      }
      quota_attainment_alerts: {
        Row: {
          acknowledged: boolean
          created_at: string
          id: string
          message: string
          prediction_id: string
          recommended_action: string | null
          salesperson_id: string
          severity: string
        }
        ComputedFields: never
        Insert: {
          acknowledged?: boolean
          created_at?: string
          id?: string
          message: string
          prediction_id: string
          recommended_action?: string | null
          salesperson_id: string
          severity?: string
        }
        Update: {
          acknowledged?: boolean
          created_at?: string
          id?: string
          message?: string
          prediction_id?: string
          recommended_action?: string | null
          salesperson_id?: string
          severity?: string
        }
        Relationships: [
          {
            foreignKeyName: "quota_attainment_alerts_prediction_id_fkey"
            columns: ["prediction_id"]
            isOneToOne: false
            referencedRelation: "quota_attainment_predictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_attainment_alerts_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_attainment_alerts_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_attainment_alerts_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_attainment_alerts_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      quota_attainment_forecasts: {
        Row: {
          attainment_probability: number
          closed: number
          computed_at: string
          days_remaining: number
          id: string
          p10: number
          p50: number
          p90: number
          pace_per_day: number
          period_end: string
          period_start: string
          quota: number
          risk_level: string
          salesperson_id: string
          simulations: number
          weighted_open: number
        }
        ComputedFields: never
        Insert: {
          attainment_probability?: number
          closed?: number
          computed_at?: string
          days_remaining?: number
          id?: string
          p10?: number
          p50?: number
          p90?: number
          pace_per_day?: number
          period_end: string
          period_start: string
          quota?: number
          risk_level?: string
          salesperson_id: string
          simulations?: number
          weighted_open?: number
        }
        Update: {
          attainment_probability?: number
          closed?: number
          computed_at?: string
          days_remaining?: number
          id?: string
          p10?: number
          p50?: number
          p90?: number
          pace_per_day?: number
          period_end?: string
          period_start?: string
          quota?: number
          risk_level?: string
          salesperson_id?: string
          simulations?: number
          weighted_open?: number
        }
        Relationships: [
          {
            foreignKeyName: "quota_attainment_forecasts_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_attainment_forecasts_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_attainment_forecasts_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_attainment_forecasts_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      quota_attainment_predictions: {
        Row: {
          attainment_probability: number
          calculated_at: string
          closed_amount: number
          current_pace_per_day: number
          factors: NonNullable<Json>
          id: string
          pace_required_per_day: number
          period_end: string
          period_start: string
          predicted_amount: number
          quota_amount: number
          risk_level: string
          salesperson_id: string
          scenario_optimistic: number
          scenario_pessimistic: number
          scenario_realistic: number
          weighted_pipeline: number
        }
        ComputedFields: never
        Insert: {
          attainment_probability?: number
          calculated_at?: string
          closed_amount?: number
          current_pace_per_day?: number
          factors?: NonNullable<Json>
          id?: string
          pace_required_per_day?: number
          period_end: string
          period_start: string
          predicted_amount?: number
          quota_amount?: number
          risk_level?: string
          salesperson_id: string
          scenario_optimistic?: number
          scenario_pessimistic?: number
          scenario_realistic?: number
          weighted_pipeline?: number
        }
        Update: {
          attainment_probability?: number
          calculated_at?: string
          closed_amount?: number
          current_pace_per_day?: number
          factors?: NonNullable<Json>
          id?: string
          pace_required_per_day?: number
          period_end?: string
          period_start?: string
          predicted_amount?: number
          quota_amount?: number
          risk_level?: string
          salesperson_id?: string
          scenario_optimistic?: number
          scenario_pessimistic?: number
          scenario_realistic?: number
          weighted_pipeline?: number
        }
        Relationships: [
          {
            foreignKeyName: "quota_attainment_predictions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_attainment_predictions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_attainment_predictions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_attainment_predictions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_client_approval_evidence: {
        Row: {
          auth_dkim: string | null
          auth_dmarc: string | null
          auth_spf: string | null
          created_at: string
          crm_contact_id: string | null
          file_name: string | null
          file_sha256: string | null
          file_size: number | null
          id: string
          in_reply_to: string | null
          is_free_email: boolean | null
          message_id: string | null
          mime_type: string | null
          override_at: string | null
          override_by: string | null
          override_reason: string | null
          quote_id: string
          received_at: string | null
          sender_domain: string | null
          sender_email: string
          sender_name: string | null
          singu_contact_id: string | null
          source: string
          storage_path: string | null
          subject: string | null
          suggested_classification: string
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          auth_dkim?: string | null
          auth_dmarc?: string | null
          auth_spf?: string | null
          created_at?: string
          crm_contact_id?: string | null
          file_name?: string | null
          file_sha256?: string | null
          file_size?: number | null
          id?: string
          in_reply_to?: string | null
          is_free_email?: never
          message_id?: string | null
          mime_type?: string | null
          override_at?: string | null
          override_by?: string | null
          override_reason?: string | null
          quote_id: string
          received_at?: string | null
          sender_domain?: never
          sender_email: string
          sender_name?: string | null
          singu_contact_id?: string | null
          source: string
          storage_path?: string | null
          subject?: string | null
          suggested_classification?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          auth_dkim?: string | null
          auth_dmarc?: string | null
          auth_spf?: string | null
          created_at?: string
          crm_contact_id?: string | null
          file_name?: string | null
          file_sha256?: string | null
          file_size?: number | null
          id?: string
          in_reply_to?: string | null
          is_free_email?: never
          message_id?: string | null
          mime_type?: string | null
          override_at?: string | null
          override_by?: string | null
          override_reason?: string | null
          quote_id?: string
          received_at?: string | null
          sender_domain?: never
          sender_email?: string
          sender_name?: string | null
          singu_contact_id?: string | null
          source?: string
          storage_path?: string | null
          subject?: string | null
          suggested_classification?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quote_client_approval_evidence_crm_contact_id_fkey"
            columns: ["crm_contact_id"]
            isOneToOne: false
            referencedRelation: "account_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_client_approval_evidence_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_conversion_audit: {
        Row: {
          actor_user_id: string | null
          created_at: string
          error_code: string | null
          error_message: string | null
          id: string
          idempotent: boolean
          latency_ms: number | null
          new_status: string | null
          order_id: string | null
          order_number: string | null
          previous_status: string | null
          quote_id: string
          request_id: string | null
          reused_order: boolean
          sale_id: string | null
          success: boolean
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          idempotent?: boolean
          latency_ms?: number | null
          new_status?: string | null
          order_id?: string | null
          order_number?: string | null
          previous_status?: string | null
          quote_id: string
          request_id?: string | null
          reused_order?: boolean
          sale_id?: string | null
          success: boolean
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          idempotent?: boolean
          latency_ms?: number | null
          new_status?: string | null
          order_id?: string | null
          order_number?: string | null
          previous_status?: string | null
          quote_id?: string
          request_id?: string | null
          reused_order?: boolean
          sale_id?: string | null
          success?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "quote_conversion_audit_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_conversion_audit_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "vw_pedidos_reais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_conversion_audit_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_conversion_audit_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_conversion_audit_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_items: {
        Row: {
          billing_period: string | null
          color_name: string | null
          created_at: string | null
          discount_amount: number | null
          gifts_item_id: string | null
          id: string
          is_recurring: boolean | null
          product_id: string | null
          product_name: string
          quantity: number
          quote_id: string
          sku: string | null
          total_price: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          billing_period?: string | null
          color_name?: string | null
          created_at?: string | null
          discount_amount?: number | null
          gifts_item_id?: string | null
          id?: string
          is_recurring?: boolean | null
          product_id?: string | null
          product_name: string
          quantity?: number
          quote_id: string
          sku?: string | null
          total_price: number
          unit_price: number
        }
        Update: {
          billing_period?: string | null
          color_name?: string | null
          created_at?: string | null
          discount_amount?: number | null
          gifts_item_id?: string | null
          id?: string
          is_recurring?: boolean | null
          product_id?: string | null
          product_name?: string
          quantity?: number
          quote_id?: string
          sku?: string | null
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "quote_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_items_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_sync_inbound_log: {
        Row: {
          correlation_key: string | null
          created_at: string
          error_message: string | null
          event: string | null
          external_quote_id: string | null
          http_status: number
          id: string
          payload: NonNullable<Json>
          quote_id: string | null
          received_at: string
          source: string
          status: string
        }
        ComputedFields: never
        Insert: {
          correlation_key?: string | null
          created_at?: string
          error_message?: string | null
          event?: string | null
          external_quote_id?: string | null
          http_status: number
          id?: string
          payload?: NonNullable<Json>
          quote_id?: string | null
          received_at?: string
          source?: string
          status: string
        }
        Update: {
          correlation_key?: string | null
          created_at?: string
          error_message?: string | null
          event?: string | null
          external_quote_id?: string | null
          http_status?: number
          id?: string
          payload?: NonNullable<Json>
          quote_id?: string | null
          received_at?: string
          source?: string
          status?: string
        }
        Relationships: []
      }
      quote_sync_logs: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          error_message: string | null
          external_quote_id: string | null
          id: string
          quote_number: string | null
          source: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          error_message?: string | null
          external_quote_id?: string | null
          id?: string
          quote_number?: string | null
          source?: string | null
          status?: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          error_message?: string | null
          external_quote_id?: string | null
          id?: string
          quote_number?: string | null
          source?: string | null
          status?: string
        }
        Relationships: []
      }
      quotes: {
        Row: {
          approval_channel: string | null
          approval_evidence_id: string | null
          approved_at: string | null
          approved_by: string | null
          aprovacao_em_espera: Json | null
          billing_status: string | null
          cadencia_id: string | null
          client_email: string | null
          client_id: string | null
          client_name: string
          client_phone: string | null
          contract_end_date: string | null
          contract_start_date: string | null
          created_at: string
          created_by: string | null
          currency: string | null
          dados_pedido: Json | null
          data_evento: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          discount_amount: number | null
          discount_percent: number | null
          eh_teste: boolean
          exchange_rate: number | null
          external_quote_id: string | null
          external_reference: string | null
          external_seller_id: string | null
          gifts_situacao_em: string | null
          id: string
          items: Json | null
          last_synced_at: string | null
          lembrete_aprovacao_em: string | null
          lembrete_aprovacao_task_id: string | null
          notes: string | null
          pdf_url: string | null
          prioridade: string | null
          provas_superadas: string[]
          quote_number: string | null
          reaberto_em: string | null
          rejected_at: string | null
          rejection_reason: string | null
          sale_id: string | null
          seller_name: string | null
          sent_at: string | null
          singu_contato_id: string | null
          singu_empresa_id: string | null
          source: string | null
          status: string
          subscription_type: string | null
          subtotal: number | null
          sync_status: string | null
          synced_from_external: boolean | null
          title: string
          total_value: number
          updated_at: string
          valid_until: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          approval_channel?: string | null
          approval_evidence_id?: string | null
          approved_at?: string | null
          approved_by?: string | null
          aprovacao_em_espera?: Json | null
          billing_status?: string | null
          cadencia_id?: string | null
          client_email?: string | null
          client_id?: string | null
          client_name: string
          client_phone?: string | null
          contract_end_date?: string | null
          contract_start_date?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          dados_pedido?: Json | null
          data_evento?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          discount_amount?: number | null
          discount_percent?: number | null
          eh_teste?: boolean
          exchange_rate?: number | null
          external_quote_id?: string | null
          external_reference?: string | null
          external_seller_id?: string | null
          gifts_situacao_em?: string | null
          id?: string
          items?: Json | null
          last_synced_at?: string | null
          lembrete_aprovacao_em?: string | null
          lembrete_aprovacao_task_id?: string | null
          notes?: string | null
          pdf_url?: string | null
          prioridade?: string | null
          provas_superadas?: string[]
          quote_number?: string | null
          reaberto_em?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          sale_id?: string | null
          seller_name?: string | null
          sent_at?: string | null
          singu_contato_id?: string | null
          singu_empresa_id?: string | null
          source?: string | null
          status?: string
          subscription_type?: string | null
          subtotal?: number | null
          sync_status?: string | null
          synced_from_external?: boolean | null
          title: string
          total_value?: number
          updated_at?: string
          valid_until?: string | null
          version?: number
        }
        Update: {
          approval_channel?: string | null
          approval_evidence_id?: string | null
          approved_at?: string | null
          approved_by?: string | null
          aprovacao_em_espera?: Json | null
          billing_status?: string | null
          cadencia_id?: string | null
          client_email?: string | null
          client_id?: string | null
          client_name?: string
          client_phone?: string | null
          contract_end_date?: string | null
          contract_start_date?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          dados_pedido?: Json | null
          data_evento?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          discount_amount?: number | null
          discount_percent?: number | null
          eh_teste?: boolean
          exchange_rate?: number | null
          external_quote_id?: string | null
          external_reference?: string | null
          external_seller_id?: string | null
          gifts_situacao_em?: string | null
          id?: string
          items?: Json | null
          last_synced_at?: string | null
          lembrete_aprovacao_em?: string | null
          lembrete_aprovacao_task_id?: string | null
          notes?: string | null
          pdf_url?: string | null
          prioridade?: string | null
          provas_superadas?: string[]
          quote_number?: string | null
          reaberto_em?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          sale_id?: string | null
          seller_name?: string | null
          sent_at?: string | null
          singu_contato_id?: string | null
          singu_empresa_id?: string | null
          source?: string | null
          status?: string
          subscription_type?: string | null
          subtotal?: number | null
          sync_status?: string | null
          synced_from_external?: boolean | null
          title?: string
          total_value?: number
          updated_at?: string
          valid_until?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "quotes_approval_evidence_id_fkey"
            columns: ["approval_evidence_id"]
            isOneToOne: false
            referencedRelation: "quote_client_approval_evidence"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_cadencia_id_fkey"
            columns: ["cadencia_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "quotes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes_inbound: {
        Row: {
          client_id: string | null
          client_name: string | null
          created_at: string
          event_at: string | null
          id: string
          last_correlation_key: string | null
          last_event: string | null
          quote_id: string
          quote_number: string | null
          raw_payload: NonNullable<Json>
          received_at: string
          seller_email: string | null
          source: string
          source_updated_at: string | null
          status: string | null
          total: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          client_name?: string | null
          created_at?: string
          event_at?: string | null
          id?: string
          last_correlation_key?: string | null
          last_event?: string | null
          quote_id: string
          quote_number?: string | null
          raw_payload?: NonNullable<Json>
          received_at?: string
          seller_email?: string | null
          source?: string
          source_updated_at?: string | null
          status?: string | null
          total?: number | null
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          client_name?: string | null
          created_at?: string
          event_at?: string | null
          id?: string
          last_correlation_key?: string | null
          last_event?: string | null
          quote_id?: string
          quote_number?: string | null
          raw_payload?: NonNullable<Json>
          received_at?: string
          seller_email?: string | null
          source?: string
          source_updated_at?: string | null
          status?: string | null
          total?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      race_badges: {
        Row: {
          badge_code: string
          earned_at: string
          id: string
          salesperson_id: string
          season_id: string | null
        }
        ComputedFields: never
        Insert: {
          badge_code: string
          earned_at?: string
          id?: string
          salesperson_id: string
          season_id?: string | null
        }
        Update: {
          badge_code?: string
          earned_at?: string
          id?: string
          salesperson_id?: string
          season_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "race_badges_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_badges_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_badges_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_badges_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_badges_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_leaderboard_view"
            referencedColumns: ["season_id"]
          },
          {
            foreignKeyName: "race_badges_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_badges_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_spectator_view"
            referencedColumns: ["season_id"]
          },
        ]
      }
      race_cars: {
        Row: {
          car_number: number
          car_style: string
          created_at: string
          id: string
          nickname: string | null
          preset_id: string | null
          primary_color: string
          salesperson_id: string
          secondary_color: string
          total_overtakes: number
          total_races: number
          total_wins: number
          updated_at: string
          victory_quote: string | null
        }
        ComputedFields: never
        Insert: {
          car_number: number
          car_style?: string
          created_at?: string
          id?: string
          nickname?: string | null
          preset_id?: string | null
          primary_color?: string
          salesperson_id: string
          secondary_color?: string
          total_overtakes?: number
          total_races?: number
          total_wins?: number
          updated_at?: string
          victory_quote?: string | null
        }
        Update: {
          car_number?: number
          car_style?: string
          created_at?: string
          id?: string
          nickname?: string | null
          preset_id?: string | null
          primary_color?: string
          salesperson_id?: string
          secondary_color?: string
          total_overtakes?: number
          total_races?: number
          total_wins?: number
          updated_at?: string
          victory_quote?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "race_cars_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_cars_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_cars_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_cars_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      race_daily_snapshots: {
        Row: {
          created_at: string
          deals_count: number
          id: string
          progress: number
          rank: number
          salesperson_id: string
          score: number | null
          season_id: string
          snapshot_date: string
          total_sales: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deals_count?: number
          id?: string
          progress?: number
          rank: number
          salesperson_id: string
          score?: number | null
          season_id: string
          snapshot_date?: string
          total_sales?: number
        }
        Update: {
          created_at?: string
          deals_count?: number
          id?: string
          progress?: number
          rank?: number
          salesperson_id?: string
          score?: number | null
          season_id?: string
          snapshot_date?: string
          total_sales?: number
        }
        Relationships: [
          {
            foreignKeyName: "race_daily_snapshots_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_leaderboard_view"
            referencedColumns: ["season_id"]
          },
          {
            foreignKeyName: "race_daily_snapshots_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_daily_snapshots_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_spectator_view"
            referencedColumns: ["season_id"]
          },
        ]
      }
      race_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          metadata: NonNullable<Json>
          salesperson_id: string
          season_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
          salesperson_id: string
          season_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
          salesperson_id?: string
          season_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "race_events_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_events_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_events_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_events_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_events_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_leaderboard_view"
            referencedColumns: ["season_id"]
          },
          {
            foreignKeyName: "race_events_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_events_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_spectator_view"
            referencedColumns: ["season_id"]
          },
        ]
      }
      race_overlay_telemetry: {
        Row: {
          created_at: string
          id: string
          last_viewed_at: string
          overlay_name: string
          user_id: string
          viewed_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_viewed_at?: string
          overlay_name: string
          user_id: string
          viewed_count?: number
        }
        Update: {
          created_at?: string
          id?: string
          last_viewed_at?: string
          overlay_name?: string
          user_id?: string
          viewed_count?: number
        }
        Relationships: []
      }
      race_powerups: {
        Row: {
          collected_at: string
          effect_data: NonNullable<Json>
          id: string
          powerup_type: string
          salesperson_id: string
          season_id: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          collected_at?: string
          effect_data?: NonNullable<Json>
          id?: string
          powerup_type: string
          salesperson_id: string
          season_id: string
          used_at?: string | null
        }
        Update: {
          collected_at?: string
          effect_data?: NonNullable<Json>
          id?: string
          powerup_type?: string
          salesperson_id?: string
          season_id?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "race_powerups_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_powerups_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_powerups_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_powerups_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_powerups_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_leaderboard_view"
            referencedColumns: ["season_id"]
          },
          {
            foreignKeyName: "race_powerups_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_powerups_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_spectator_view"
            referencedColumns: ["season_id"]
          },
        ]
      }
      race_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          reactor_user_id: string
          season_id: string | null
          target_car_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          reactor_user_id: string
          season_id?: string | null
          target_car_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          reactor_user_id?: string
          season_id?: string | null
          target_car_id?: string
        }
        Relationships: []
      }
      race_rivalries_persistent: {
        Row: {
          car_id: string
          created_at: string
          id: string
          rival_car_id: string
          season_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          car_id: string
          created_at?: string
          id?: string
          rival_car_id: string
          season_id: string
          updated_at?: string
        }
        Update: {
          car_id?: string
          created_at?: string
          id?: string
          rival_car_id?: string
          season_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "race_rivalries_persistent_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "race_cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_rivalries_persistent_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "race_leaderboard_view"
            referencedColumns: ["car_id"]
          },
          {
            foreignKeyName: "race_rivalries_persistent_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "race_spectator_view"
            referencedColumns: ["car_id"]
          },
          {
            foreignKeyName: "race_rivalries_persistent_rival_car_id_fkey"
            columns: ["rival_car_id"]
            isOneToOne: false
            referencedRelation: "race_cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_rivalries_persistent_rival_car_id_fkey"
            columns: ["rival_car_id"]
            isOneToOne: false
            referencedRelation: "race_leaderboard_view"
            referencedColumns: ["car_id"]
          },
          {
            foreignKeyName: "race_rivalries_persistent_rival_car_id_fkey"
            columns: ["rival_car_id"]
            isOneToOne: false
            referencedRelation: "race_spectator_view"
            referencedColumns: ["car_id"]
          },
          {
            foreignKeyName: "race_rivalries_persistent_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_leaderboard_view"
            referencedColumns: ["season_id"]
          },
          {
            foreignKeyName: "race_rivalries_persistent_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_rivalries_persistent_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_spectator_view"
            referencedColumns: ["season_id"]
          },
        ]
      }
      race_scoring_rules: {
        Row: {
          created_at: string
          id: string
          label: string | null
          metric_code: string
          month: string | null
          points_per_unit: number
          season_id: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label?: string | null
          metric_code: string
          month?: string | null
          points_per_unit?: number
          season_id: string
          weight?: number
        }
        Update: {
          created_at?: string
          id?: string
          label?: string | null
          metric_code?: string
          month?: string | null
          points_per_unit?: number
          season_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "race_scoring_rules_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_leaderboard_view"
            referencedColumns: ["season_id"]
          },
          {
            foreignKeyName: "race_scoring_rules_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_scoring_rules_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_spectator_view"
            referencedColumns: ["season_id"]
          },
        ]
      }
      race_seasons: {
        Row: {
          created_at: string
          end_date: string
          goal_amount: number
          id: string
          name: string
          role_type: string
          start_date: string
          status: string
          track_type: string
          updated_at: string
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date: string
          goal_amount?: number
          id?: string
          name: string
          role_type?: string
          start_date: string
          status?: string
          track_type?: string
          updated_at?: string
          winner_id?: string | null
        }
        Update: {
          created_at?: string
          end_date?: string
          goal_amount?: number
          id?: string
          name?: string
          role_type?: string
          start_date?: string
          status?: string
          track_type?: string
          updated_at?: string
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "race_seasons_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_seasons_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_seasons_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_seasons_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      race_team_members: {
        Row: {
          car_id: string
          id: string
          joined_at: string
          team_id: string
        }
        ComputedFields: never
        Insert: {
          car_id: string
          id?: string
          joined_at?: string
          team_id: string
        }
        Update: {
          car_id?: string
          id?: string
          joined_at?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "race_team_members_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "race_cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_team_members_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "race_leaderboard_view"
            referencedColumns: ["car_id"]
          },
          {
            foreignKeyName: "race_team_members_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "race_spectator_view"
            referencedColumns: ["car_id"]
          },
          {
            foreignKeyName: "race_team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "race_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      race_teams: {
        Row: {
          color_primary: string
          color_secondary: string
          created_at: string
          emoji: string | null
          id: string
          name: string
          season_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color_primary?: string
          color_secondary?: string
          created_at?: string
          emoji?: string | null
          id?: string
          name: string
          season_id: string
          updated_at?: string
        }
        Update: {
          color_primary?: string
          color_secondary?: string
          created_at?: string
          emoji?: string | null
          id?: string
          name?: string
          season_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "race_teams_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_leaderboard_view"
            referencedColumns: ["season_id"]
          },
          {
            foreignKeyName: "race_teams_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_teams_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_spectator_view"
            referencedColumns: ["season_id"]
          },
        ]
      }
      race_unlocks: {
        Row: {
          id: string
          unlock_key: string
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          unlock_key: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          id?: string
          unlock_key?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: []
      }
      race_user_daily_checkins: {
        Row: {
          checkin_date: string
          created_at: string
          id: string
          reward_granted: boolean
          season_id: string
          streak_days: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checkin_date?: string
          created_at?: string
          id?: string
          reward_granted?: boolean
          season_id: string
          streak_days?: number
          user_id: string
        }
        Update: {
          checkin_date?: string
          created_at?: string
          id?: string
          reward_granted?: boolean
          season_id?: string
          streak_days?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "race_user_daily_checkins_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_leaderboard_view"
            referencedColumns: ["season_id"]
          },
          {
            foreignKeyName: "race_user_daily_checkins_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_user_daily_checkins_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_spectator_view"
            referencedColumns: ["season_id"]
          },
        ]
      }
      race_user_preferences: {
        Row: {
          audio_muted: boolean
          calm_mode: boolean
          created_at: string
          id: string
          tour_completed: boolean
          updated_at: string
          user_id: string
          view_mode: string
        }
        ComputedFields: never
        Insert: {
          audio_muted?: boolean
          calm_mode?: boolean
          created_at?: string
          id?: string
          tour_completed?: boolean
          updated_at?: string
          user_id: string
          view_mode?: string
        }
        Update: {
          audio_muted?: boolean
          calm_mode?: boolean
          created_at?: string
          id?: string
          tour_completed?: boolean
          updated_at?: string
          user_id?: string
          view_mode?: string
        }
        Relationships: []
      }
      rank_change_notifications: {
        Row: {
          context: string | null
          created_at: string
          id: string
          is_read: boolean | null
          new_rank: number
          old_rank: number
          overtaken_by_id: string
          salesperson_id: string
        }
        ComputedFields: never
        Insert: {
          context?: string | null
          created_at?: string
          id?: string
          is_read?: boolean | null
          new_rank: number
          old_rank: number
          overtaken_by_id: string
          salesperson_id: string
        }
        Update: {
          context?: string | null
          created_at?: string
          id?: string
          is_read?: boolean | null
          new_rank?: number
          old_rank?: number
          overtaken_by_id?: string
          salesperson_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rank_change_notifications_overtaken_by_id_fkey"
            columns: ["overtaken_by_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rank_change_notifications_overtaken_by_id_fkey"
            columns: ["overtaken_by_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rank_change_notifications_overtaken_by_id_fkey"
            columns: ["overtaken_by_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rank_change_notifications_overtaken_by_id_fkey"
            columns: ["overtaken_by_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rank_change_notifications_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rank_change_notifications_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rank_change_notifications_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rank_change_notifications_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      ranking_notifications: {
        Row: {
          created_at: string
          gap_to_first: number
          gap_to_next: number
          id: string
          message: string
          next_competitor_name: string | null
          period_start: string
          rank: number
          read_at: string | null
          salesperson_id: string
          total_sales: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gap_to_first?: number
          gap_to_next?: number
          id?: string
          message: string
          next_competitor_name?: string | null
          period_start: string
          rank: number
          read_at?: string | null
          salesperson_id: string
          total_sales?: number
        }
        Update: {
          created_at?: string
          gap_to_first?: number
          gap_to_next?: number
          id?: string
          message?: string
          next_competitor_name?: string | null
          period_start?: string
          rank?: number
          read_at?: string | null
          salesperson_id?: string
          total_sales?: number
        }
        Relationships: [
          {
            foreignKeyName: "ranking_notifications_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranking_notifications_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranking_notifications_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranking_notifications_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_logs: {
        Row: {
          action: string
          blocked: boolean | null
          created_at: string | null
          id: string
          identifier: string
          identifier_type: string
          request_count: number | null
          window_end: string | null
          window_start: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          blocked?: boolean | null
          created_at?: string | null
          id?: string
          identifier: string
          identifier_type?: string
          request_count?: number | null
          window_end?: string | null
          window_start?: string | null
        }
        Update: {
          action?: string
          blocked?: boolean | null
          created_at?: string | null
          id?: string
          identifier?: string
          identifier_type?: string
          request_count?: number | null
          window_end?: string | null
          window_start?: string | null
        }
        Relationships: []
      }
      rate_limit_settings: {
        Row: {
          action: string
          block_duration_seconds: number
          created_at: string | null
          id: string
          is_active: boolean | null
          max_requests: number
          updated_at: string | null
          window_seconds: number
        }
        ComputedFields: never
        Insert: {
          action: string
          block_duration_seconds?: number
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          max_requests?: number
          updated_at?: string | null
          window_seconds?: number
        }
        Update: {
          action?: string
          block_duration_seconds?: number
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          max_requests?: number
          updated_at?: string | null
          window_seconds?: number
        }
        Relationships: []
      }
      reauthentication_requests: {
        Row: {
          action_type: string
          created_at: string | null
          expires_at: string
          id: string
          ip_address: string | null
          user_agent: string | null
          user_id: string
          verified: boolean | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string | null
          expires_at: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          user_id: string
          verified?: boolean | null
          verified_at?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string | null
          expires_at?: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          user_id?: string
          verified?: boolean | null
          verified_at?: string | null
        }
        Relationships: []
      }
      renewals: {
        Row: {
          account_id: string
          auto_renew: boolean
          contract_value: number
          created_at: string
          currency: string
          id: string
          notes: string | null
          notice_period_days: number
          owner_salesperson_id: string | null
          renewal_date: string
          status: Database["public"]["Enums"]["renewal_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          auto_renew?: boolean
          contract_value?: number
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          notice_period_days?: number
          owner_salesperson_id?: string | null
          renewal_date: string
          status?: Database["public"]["Enums"]["renewal_status"]
          updated_at?: string
        }
        Update: {
          account_id?: string
          auto_renew?: boolean
          contract_value?: number
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          notice_period_days?: number
          owner_salesperson_id?: string | null
          renewal_date?: string
          status?: Database["public"]["Enums"]["renewal_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "renewals_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "renewals_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "renewals_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "renewals_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "renewals_owner_salesperson_id_fkey"
            columns: ["owner_salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      report_embed_rate: {
        Row: {
          hit_at: string
          id: string
          token_id: string
        }
        ComputedFields: never
        Insert: {
          hit_at?: string
          id?: string
          token_id: string
        }
        Update: {
          hit_at?: string
          id?: string
          token_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_embed_rate_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "report_embed_tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      report_embed_tokens: {
        Row: {
          allowed_origins: string[]
          created_at: string
          created_by: string
          expires_at: string | null
          id: string
          last_viewed_at: string | null
          rate_limit_per_minute: number
          rate_limit_window_seconds: number
          report_id: string
          revoked: boolean
          token: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          allowed_origins?: string[]
          created_at?: string
          created_by: string
          expires_at?: string | null
          id?: string
          last_viewed_at?: string | null
          rate_limit_per_minute?: number
          rate_limit_window_seconds?: number
          report_id: string
          revoked?: boolean
          token: string
          view_count?: number
        }
        Update: {
          allowed_origins?: string[]
          created_at?: string
          created_by?: string
          expires_at?: string | null
          id?: string
          last_viewed_at?: string | null
          rate_limit_per_minute?: number
          rate_limit_window_seconds?: number
          report_id?: string
          revoked?: boolean
          token?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "report_embed_tokens_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "custom_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      report_executions: {
        Row: {
          duration_ms: number | null
          error_message: string | null
          executed_at: string
          file_url: string | null
          id: string
          recipients_sent: string[] | null
          report_id: string
          rows_count: number | null
          schedule_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          duration_ms?: number | null
          error_message?: string | null
          executed_at?: string
          file_url?: string | null
          id?: string
          recipients_sent?: string[] | null
          report_id: string
          rows_count?: number | null
          schedule_id?: string | null
          status?: string
        }
        Update: {
          duration_ms?: number | null
          error_message?: string | null
          executed_at?: string
          file_url?: string | null
          id?: string
          recipients_sent?: string[] | null
          report_id?: string
          rows_count?: number | null
          schedule_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_executions_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "custom_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_executions_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "report_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      report_schedules: {
        Row: {
          created_at: string
          created_by: string
          day_of_month: number | null
          day_of_week: number | null
          format: string
          frequency: string
          id: string
          is_active: boolean
          last_run_at: string | null
          next_run_at: string | null
          recipients: string[]
          report_id: string
          time_of_day: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          day_of_month?: number | null
          day_of_week?: number | null
          format?: string
          frequency: string
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          next_run_at?: string | null
          recipients?: string[]
          report_id: string
          time_of_day?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          day_of_month?: number | null
          day_of_week?: number | null
          format?: string
          frequency?: string
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          next_run_at?: string | null
          recipients?: string[]
          report_id?: string
          time_of_day?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_schedules_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "custom_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      revenue_forecasts: {
        Row: {
          ai_summary: string | null
          best_case_amount: number
          calculated_at: string
          commit_amount: number
          confidence_score: number
          created_at: string
          deals_count: number
          factors: NonNullable<Json>
          gap_to_goal: number
          goal_amount: number
          id: string
          model_version: string | null
          owner_id: string | null
          period_end: string
          period_start: string
          period_type: string
          updated_at: string
          upside_amount: number
          weighted_pipeline: number
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string | null
          best_case_amount?: number
          calculated_at?: string
          commit_amount?: number
          confidence_score?: number
          created_at?: string
          deals_count?: number
          factors?: NonNullable<Json>
          gap_to_goal?: number
          goal_amount?: number
          id?: string
          model_version?: string | null
          owner_id?: string | null
          period_end: string
          period_start: string
          period_type: string
          updated_at?: string
          upside_amount?: number
          weighted_pipeline?: number
        }
        Update: {
          ai_summary?: string | null
          best_case_amount?: number
          calculated_at?: string
          commit_amount?: number
          confidence_score?: number
          created_at?: string
          deals_count?: number
          factors?: NonNullable<Json>
          gap_to_goal?: number
          goal_amount?: number
          id?: string
          model_version?: string | null
          owner_id?: string | null
          period_end?: string
          period_start?: string
          period_type?: string
          updated_at?: string
          upside_amount?: number
          weighted_pipeline?: number
        }
        Relationships: [
          {
            foreignKeyName: "revenue_forecasts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revenue_forecasts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revenue_forecasts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revenue_forecasts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          created_at: string
          id: string
          permission_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          permission_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string
          id?: string
          permission_id?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_notifications_audit: {
        Row: {
          channel: string | null
          created_at: string | null
          error_log: string | null
          id: string
          message_sent: string | null
          notification_type: string | null
          recipient_id: string | null
          recipient_rank_at_time: number | null
          sale_amount: number | null
          sale_id: string | null
          seller_id: string | null
          seller_name: string | null
          seller_rank_at_time: number | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          created_at?: string | null
          error_log?: string | null
          id?: string
          message_sent?: string | null
          notification_type?: string | null
          recipient_id?: string | null
          recipient_rank_at_time?: number | null
          sale_amount?: number | null
          sale_id?: string | null
          seller_id?: string | null
          seller_name?: string | null
          seller_rank_at_time?: number | null
          status?: string | null
        }
        Update: {
          channel?: string | null
          created_at?: string | null
          error_log?: string | null
          id?: string
          message_sent?: string | null
          notification_type?: string | null
          recipient_id?: string | null
          recipient_rank_at_time?: number | null
          sale_amount?: number | null
          sale_id?: string | null
          seller_id?: string | null
          seller_name?: string | null
          seller_rank_at_time?: number | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sale_notifications_audit_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_notifications_audit_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_notifications_audit_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_notifications_audit_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_notifications_audit_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_notifications_audit_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_notifications_audit_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_notifications_audit_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_notifications_audit_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_notifications_audit_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          account_id: string | null
          ai_prediction_reasoning: string | null
          ai_prediction_score: number | null
          amount: number
          broadcast_sent_at: string | null
          category: string
          client_id: string | null
          client_name: string
          closed_at: string | null
          closer_id: string | null
          competitor_name: string | null
          competitor_price_at_deal: number | null
          cost_source: string | null
          cost_synced_at: string | null
          created_at: string
          deal_status: Database["public"]["Enums"]["deal_status"] | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          eh_teste: boolean
          enrichment_data: Json | null
          enrichment_status: string | null
          external_deal_id: string | null
          forecast_category:
            | Database["public"]["Enums"]["forecast_category"]
            | null
          id: string
          is_first_sale: boolean | null
          loss_reason: string | null
          lost_to_competitor_id: string | null
          margin_amount: number | null
          markup_pct: number | null
          notes: string | null
          pipeline_id: string | null
          product_id: string | null
          product_name: string
          salesperson_id: string | null
          script_variant: string | null
          sdr_id: string | null
          segment: string | null
          sku: string | null
          source: string | null
          stage: string | null
          status: string
          stock_reduced: boolean | null
          territory_id: string | null
          total_cost: number | null
          unit_cost: number | null
          updated_at: string
          version: number
          whatsapp_last_interaction: string | null
          whatsapp_status: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          ai_prediction_reasoning?: string | null
          ai_prediction_score?: number | null
          amount: number
          broadcast_sent_at?: string | null
          category?: string
          client_id?: string | null
          client_name: string
          closed_at?: string | null
          closer_id?: string | null
          competitor_name?: string | null
          competitor_price_at_deal?: number | null
          cost_source?: string | null
          cost_synced_at?: string | null
          created_at?: string
          deal_status?: never
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          eh_teste?: boolean
          enrichment_data?: Json | null
          enrichment_status?: string | null
          external_deal_id?: string | null
          forecast_category?:
            | Database["public"]["Enums"]["forecast_category"]
            | null
          id?: string
          is_first_sale?: boolean | null
          loss_reason?: string | null
          lost_to_competitor_id?: string | null
          margin_amount?: never
          markup_pct?: never
          notes?: string | null
          pipeline_id?: string | null
          product_id?: string | null
          product_name: string
          salesperson_id?: string | null
          script_variant?: string | null
          sdr_id?: string | null
          segment?: string | null
          sku?: string | null
          source?: string | null
          stage?: string | null
          status?: string
          stock_reduced?: boolean | null
          territory_id?: string | null
          total_cost?: number | null
          unit_cost?: number | null
          updated_at?: string
          version?: number
          whatsapp_last_interaction?: string | null
          whatsapp_status?: string | null
        }
        Update: {
          account_id?: string | null
          ai_prediction_reasoning?: string | null
          ai_prediction_score?: number | null
          amount?: number
          broadcast_sent_at?: string | null
          category?: string
          client_id?: string | null
          client_name?: string
          closed_at?: string | null
          closer_id?: string | null
          competitor_name?: string | null
          competitor_price_at_deal?: number | null
          cost_source?: string | null
          cost_synced_at?: string | null
          created_at?: string
          deal_status?: never
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          eh_teste?: boolean
          enrichment_data?: Json | null
          enrichment_status?: string | null
          external_deal_id?: string | null
          forecast_category?:
            | Database["public"]["Enums"]["forecast_category"]
            | null
          id?: string
          is_first_sale?: boolean | null
          loss_reason?: string | null
          lost_to_competitor_id?: string | null
          margin_amount?: never
          markup_pct?: never
          notes?: string | null
          pipeline_id?: string | null
          product_id?: string | null
          product_name?: string
          salesperson_id?: string | null
          script_variant?: string | null
          sdr_id?: string | null
          segment?: string | null
          sku?: string | null
          source?: string | null
          stage?: string | null
          status?: string
          stock_reduced?: boolean | null
          territory_id?: string | null
          total_cost?: number | null
          unit_cost?: number | null
          updated_at?: string
          version?: number
          whatsapp_last_interaction?: string | null
          whatsapp_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "sales_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_lost_to_competitor_id_fkey"
            columns: ["lost_to_competitor_id"]
            isOneToOne: false
            referencedRelation: "competitors_registry"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_pipeline_id_fkey"
            columns: ["pipeline_id"]
            isOneToOne: false
            referencedRelation: "pipelines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_territory_id_fkey"
            columns: ["territory_id"]
            isOneToOne: false
            referencedRelation: "territories"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_battles: {
        Row: {
          battle_type: string
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          metric: string
          starts_at: string
          status: string
          target_value: number | null
          title: string
          winner_id: string | null
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          battle_type?: string
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          metric?: string
          starts_at?: string
          status?: string
          target_value?: number | null
          title: string
          winner_id?: string | null
          xp_reward?: number
        }
        Update: {
          battle_type?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          metric?: string
          starts_at?: string
          status?: string
          target_value?: number | null
          title?: string
          winner_id?: string | null
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_battles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_battles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_battles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_battles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_battles_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_battles_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_battles_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_battles_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_enablement_assets: {
        Row: {
          asset_type: string
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          file_url: string | null
          funnel_stage: string | null
          id: string
          is_active: boolean
          tags: string[] | null
          thumbnail_url: string | null
          title: string
          updated_at: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          asset_type?: string
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_url?: string | null
          funnel_stage?: string | null
          id?: string
          is_active?: boolean
          tags?: string[] | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          asset_type?: string
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_url?: string | null
          funnel_stage?: string | null
          id?: string
          is_active?: boolean
          tags?: string[] | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: []
      }
      sales_goals: {
        Row: {
          created_at: string
          goal_amount: number
          id: string
          month: string
          salesperson_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          goal_amount?: number
          id?: string
          month: string
          salesperson_id: string
        }
        Update: {
          created_at?: string
          goal_amount?: number
          id?: string
          month?: string
          salesperson_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_goals_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_goals_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_goals_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_goals_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_outbox: {
        Row: {
          attempts: number
          created_at: string
          delivered_at: string | null
          event: string
          id: string
          last_error: string | null
          next_attempt_at: string
          order_id: string
          payload: NonNullable<Json>
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          event?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          order_id: string
          payload: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          event?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          order_id?: string
          payload?: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_outbox_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_outbox_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "vw_pedidos_reais"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_streaks: {
        Row: {
          current_streak: number
          id: string
          last_sale_date: string | null
          longest_streak: number
          salesperson_id: string
          updated_at: string
          xp_multiplier: number
        }
        ComputedFields: never
        Insert: {
          current_streak?: number
          id?: string
          last_sale_date?: string | null
          longest_streak?: number
          salesperson_id: string
          updated_at?: string
          xp_multiplier?: number
        }
        Update: {
          current_streak?: number
          id?: string
          last_sale_date?: string | null
          longest_streak?: number
          salesperson_id?: string
          updated_at?: string
          xp_multiplier?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_streaks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_streaks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_streaks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_streaks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_territories: {
        Row: {
          conquered_at: string | null
          created_at: string
          current_owner_id: string | null
          id: string
          is_contested: boolean
          territory_name: string
          territory_type: string
          total_deals: number
          total_revenue: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conquered_at?: string | null
          created_at?: string
          current_owner_id?: string | null
          id?: string
          is_contested?: boolean
          territory_name: string
          territory_type?: string
          total_deals?: number
          total_revenue?: number
          updated_at?: string
        }
        Update: {
          conquered_at?: string | null
          created_at?: string
          current_owner_id?: string | null
          id?: string
          is_contested?: boolean
          territory_name?: string
          territory_type?: string
          total_deals?: number
          total_revenue?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_territories_current_owner_id_fkey"
            columns: ["current_owner_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_territories_current_owner_id_fkey"
            columns: ["current_owner_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_territories_current_owner_id_fkey"
            columns: ["current_owner_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_territories_current_owner_id_fkey"
            columns: ["current_owner_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      salespeople: {
        Row: {
          auth_user_id: string | null
          avatar_url: string | null
          commission_rate: number
          created_at: string
          eh_teste: boolean
          email: string | null
          id: string
          is_active: boolean
          name: string
          notify_sales_email: boolean | null
          notify_sales_in_app: boolean | null
          role: Database["public"]["Enums"]["salesperson_role"]
          score_total: number
          squad_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          avatar_url?: string | null
          commission_rate?: number
          created_at?: string
          eh_teste?: boolean
          email?: string | null
          id?: string
          is_active?: boolean
          name: string
          notify_sales_email?: boolean | null
          notify_sales_in_app?: boolean | null
          role?: Database["public"]["Enums"]["salesperson_role"]
          score_total?: number
          squad_id?: string | null
          updated_at?: string
        }
        Update: {
          auth_user_id?: string | null
          avatar_url?: string | null
          commission_rate?: number
          created_at?: string
          eh_teste?: boolean
          email?: string | null
          id?: string
          is_active?: boolean
          name?: string
          notify_sales_email?: boolean | null
          notify_sales_in_app?: boolean | null
          role?: Database["public"]["Enums"]["salesperson_role"]
          score_total?: number
          squad_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "salespeople_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "squads"
            referencedColumns: ["id"]
          },
        ]
      }
      salesperson_badges: {
        Row: {
          badge_id: string
          earned_at: string
          id: string
          is_showcase: boolean
          salesperson_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          earned_at?: string
          id?: string
          is_showcase?: boolean
          salesperson_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          id?: string
          is_showcase?: boolean
          salesperson_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "salesperson_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "collectible_badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_badges_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_badges_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_badges_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_badges_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      salesperson_coaching_aggregates: {
        Row: {
          avg_objections: number | null
          avg_overall: number | null
          avg_questions: number | null
          avg_sentiment: number | null
          avg_talk: number | null
          calls_analyzed: number
          id: string
          last_calculated_at: string
          period_end: string
          period_start: string
          salesperson_id: string
          top_recurring_gap: string | null
          trend_delta: number | null
          trend_direction: string
        }
        ComputedFields: never
        Insert: {
          avg_objections?: number | null
          avg_overall?: number | null
          avg_questions?: number | null
          avg_sentiment?: number | null
          avg_talk?: number | null
          calls_analyzed?: number
          id?: string
          last_calculated_at?: string
          period_end: string
          period_start: string
          salesperson_id: string
          top_recurring_gap?: string | null
          trend_delta?: number | null
          trend_direction?: string
        }
        Update: {
          avg_objections?: number | null
          avg_overall?: number | null
          avg_questions?: number | null
          avg_sentiment?: number | null
          avg_talk?: number | null
          calls_analyzed?: number
          id?: string
          last_calculated_at?: string
          period_end?: string
          period_start?: string
          salesperson_id?: string
          top_recurring_gap?: string | null
          trend_delta?: number | null
          trend_direction?: string
        }
        Relationships: []
      }
      salesperson_commission_configs: {
        Row: {
          created_at: string | null
          month: string
          rate: number
          salesperson_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          month: string
          rate: number
          salesperson_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          month?: string
          rate?: number
          salesperson_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "salesperson_commission_configs_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_commission_configs_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_commission_configs_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_commission_configs_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      salesperson_custom_field_values: {
        Row: {
          boolean_value: boolean | null
          field_id: string
          id: string
          numeric_value: number | null
          salesperson_id: string
          text_value: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          boolean_value?: boolean | null
          field_id: string
          id?: string
          numeric_value?: number | null
          salesperson_id: string
          text_value?: string | null
          updated_at?: string
        }
        Update: {
          boolean_value?: boolean | null
          field_id?: string
          id?: string
          numeric_value?: number | null
          salesperson_id?: string
          text_value?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "salesperson_custom_field_values_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "team_custom_fields"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_custom_field_values_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_custom_field_values_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_custom_field_values_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_custom_field_values_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      salesperson_leagues: {
        Row: {
          created_at: string
          demoted_at: string | null
          id: string
          league: Database["public"]["Enums"]["sales_league"]
          points: number
          promoted_at: string | null
          salesperson_id: string
          season_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          demoted_at?: string | null
          id?: string
          league?: Database["public"]["Enums"]["sales_league"]
          points?: number
          promoted_at?: string | null
          salesperson_id: string
          season_number?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          demoted_at?: string | null
          id?: string
          league?: Database["public"]["Enums"]["sales_league"]
          points?: number
          promoted_at?: string | null
          salesperson_id?: string
          season_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "salesperson_leagues_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_leagues_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_leagues_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_leagues_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      salesperson_performance_telemetry: {
        Row: {
          captured_at: string | null
          id: string
          metric_type: string | null
          metric_value: number | null
          salesperson_id: string
        }
        ComputedFields: never
        Insert: {
          captured_at?: string | null
          id?: string
          metric_type?: string | null
          metric_value?: number | null
          salesperson_id: string
        }
        Update: {
          captured_at?: string | null
          id?: string
          metric_type?: string | null
          metric_value?: number | null
          salesperson_id?: string
        }
        Relationships: []
      }
      salesperson_preferences: {
        Row: {
          ai_assistant_avatar: string | null
          ai_assistant_name: string
          contact_rules: Json | null
          created_at: string
          id: string
          response_mode: string
          salesperson_id: string
          updated_at: string
          voice_id: string | null
          voice_name: string | null
        }
        ComputedFields: never
        Insert: {
          ai_assistant_avatar?: string | null
          ai_assistant_name?: string
          contact_rules?: Json | null
          created_at?: string
          id?: string
          response_mode?: string
          salesperson_id: string
          updated_at?: string
          voice_id?: string | null
          voice_name?: string | null
        }
        Update: {
          ai_assistant_avatar?: string | null
          ai_assistant_name?: string
          contact_rules?: Json | null
          created_at?: string
          id?: string
          response_mode?: string
          salesperson_id?: string
          updated_at?: string
          voice_id?: string | null
          voice_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "salesperson_preferences_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_preferences_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_preferences_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_preferences_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      salesperson_xp: {
        Row: {
          created_at: string
          current_level: number
          id: string
          salesperson_id: string
          total_xp: number
          updated_at: string
          xp_to_next_level: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_level?: number
          id?: string
          salesperson_id: string
          total_xp?: number
          updated_at?: string
          xp_to_next_level?: number
        }
        Update: {
          created_at?: string
          current_level?: number
          id?: string
          salesperson_id?: string
          total_xp?: number
          updated_at?: string
          xp_to_next_level?: number
        }
        Relationships: [
          {
            foreignKeyName: "salesperson_xp_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_xp_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_xp_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salesperson_xp_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_filters: {
        Row: {
          created_at: string
          entity_type: string
          filters: NonNullable<Json>
          id: string
          is_default: boolean
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_type: string
          filters?: NonNullable<Json>
          id?: string
          is_default?: boolean
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          entity_type?: string
          filters?: NonNullable<Json>
          id?: string
          is_default?: boolean
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      scheduled_report_runs: {
        Row: {
          delivery_error: string | null
          error_message: string | null
          file_path: string | null
          finished_at: string | null
          id: string
          recipients_sent: number | null
          rows_count: number | null
          schedule_id: string
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          delivery_error?: string | null
          error_message?: string | null
          file_path?: string | null
          finished_at?: string | null
          id?: string
          recipients_sent?: number | null
          rows_count?: number | null
          schedule_id: string
          started_at?: string
          status?: string
        }
        Update: {
          delivery_error?: string | null
          error_message?: string | null
          file_path?: string | null
          finished_at?: string | null
          id?: string
          recipients_sent?: number | null
          rows_count?: number | null
          schedule_id?: string
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_report_runs_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "scheduled_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_reports: {
        Row: {
          created_at: string
          created_by: string
          day_of_month: number | null
          day_of_week: number | null
          enabled: boolean
          format: string
          frequency: string
          hour_of_day: number
          id: string
          last_run_at: string | null
          name: string
          next_run_at: string | null
          recipients: string[]
          report_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          day_of_month?: number | null
          day_of_week?: number | null
          enabled?: boolean
          format?: string
          frequency?: string
          hour_of_day?: number
          id?: string
          last_run_at?: string | null
          name: string
          next_run_at?: string | null
          recipients?: string[]
          report_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          day_of_month?: number | null
          day_of_week?: number | null
          enabled?: boolean
          format?: string
          frequency?: string
          hour_of_day?: number
          id?: string
          last_run_at?: string | null
          name?: string
          next_run_at?: string | null
          recipients?: string[]
          report_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_reports_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "custom_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_sends: {
        Row: {
          attempts: number
          channel: string
          created_at: string
          error: string | null
          id: string
          next_retry_at: string | null
          optimization_source: string
          owner_id: string
          payload: NonNullable<Json>
          sale_id: string
          scheduled_for: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          channel: string
          created_at?: string
          error?: string | null
          id?: string
          next_retry_at?: string | null
          optimization_source?: string
          owner_id: string
          payload?: NonNullable<Json>
          sale_id: string
          scheduled_for: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          channel?: string
          created_at?: string
          error?: string | null
          id?: string
          next_retry_at?: string | null
          optimization_source?: string
          owner_id?: string
          payload?: NonNullable<Json>
          sale_id?: string
          scheduled_for?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_sends_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_sends_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      score_change_logs: {
        Row: {
          api_token_id: string | null
          change_value: number
          changed_by: string
          created_at: string
          field_name: string
          id: string
          new_value: number
          old_value: number
          operation: string
          salesperson_id: string
        }
        ComputedFields: never
        Insert: {
          api_token_id?: string | null
          change_value?: number
          changed_by?: string
          created_at?: string
          field_name?: string
          id?: string
          new_value?: number
          old_value?: number
          operation: string
          salesperson_id: string
        }
        Update: {
          api_token_id?: string | null
          change_value?: number
          changed_by?: string
          created_at?: string
          field_name?: string
          id?: string
          new_value?: number
          old_value?: number
          operation?: string
          salesperson_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "score_change_logs_api_token_id_fkey"
            columns: ["api_token_id"]
            isOneToOne: false
            referencedRelation: "api_tokens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_change_logs_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_change_logs_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_change_logs_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_change_logs_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      sdr_alert_configs: {
        Row: {
          created_at: string
          id: string
          is_active: boolean | null
          metric_type: string
          threshold_value: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          metric_type: string
          threshold_value: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          metric_type?: string
          threshold_value?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sdr_alert_history: {
        Row: {
          admin_emails: string[]
          created_at: string
          id: string
          sdr_details: NonNullable<Json>
          sdrs_notified: number
          threshold_used: number
          triggered_by: string | null
        }
        ComputedFields: never
        Insert: {
          admin_emails?: string[]
          created_at?: string
          id?: string
          sdr_details?: NonNullable<Json>
          sdrs_notified?: number
          threshold_used?: number
          triggered_by?: string | null
        }
        Update: {
          admin_emails?: string[]
          created_at?: string
          id?: string
          sdr_details?: NonNullable<Json>
          sdrs_notified?: number
          threshold_used?: number
          triggered_by?: string | null
        }
        Relationships: []
      }
      sdr_performance_settings: {
        Row: {
          created_at: string | null
          id: string
          outcome_mix_alert_enabled: boolean | null
          rejection_rate_threshold: number | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          outcome_mix_alert_enabled?: boolean | null
          rejection_rate_threshold?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          outcome_mix_alert_enabled?: boolean | null
          rejection_rate_threshold?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      security_alert_history: {
        Row: {
          access_count: number
          alert_type: string
          created_at: string
          id: string
          recipients: string[]
          threshold_used: number
          time_window_hours: number
        }
        ComputedFields: never
        Insert: {
          access_count: number
          alert_type?: string
          created_at?: string
          id?: string
          recipients: string[]
          threshold_used: number
          time_window_hours: number
        }
        Update: {
          access_count?: number
          alert_type?: string
          created_at?: string
          id?: string
          recipients?: string[]
          threshold_used?: number
          time_window_hours?: number
        }
        Relationships: []
      }
      security_alert_settings: {
        Row: {
          cooldown_hours: number
          created_at: string
          id: string
          spike_threshold: number
          time_window_hours: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cooldown_hours?: number
          created_at?: string
          id?: string
          spike_threshold?: number
          time_window_hours?: number
          updated_at?: string
        }
        Update: {
          cooldown_hours?: number
          created_at?: string
          id?: string
          spike_threshold?: number
          time_window_hours?: number
          updated_at?: string
        }
        Relationships: []
      }
      security_events: {
        Row: {
          created_at: string | null
          description: string
          event_type: string
          id: string
          ip_address: unknown
          metadata: Json | null
          severity: string
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description: string
          event_type: string
          id?: string
          ip_address?: unknown
          metadata?: Json | null
          severity: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string
          event_type?: string
          id?: string
          ip_address?: unknown
          metadata?: Json | null
          severity?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      semantic_index: {
        Row: {
          content: string
          content_hash: string | null
          embedding: string | null
          entity_id: string
          entity_type: string
          id: string
          metadata: NonNullable<Json>
          salesperson_id: string | null
          source_updated_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content: string
          content_hash?: string | null
          embedding?: string | null
          entity_id: string
          entity_type: string
          id?: string
          metadata?: NonNullable<Json>
          salesperson_id?: string | null
          source_updated_at?: string | null
          updated_at?: string
        }
        Update: {
          content?: string
          content_hash?: string | null
          embedding?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          metadata?: NonNullable<Json>
          salesperson_id?: string | null
          source_updated_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      send_time_profiles: {
        Row: {
          best_dow: number
          best_hour: number
          confidence: number
          created_at: string
          dow_distribution: NonNullable<Json>
          hour_distribution: NonNullable<Json>
          id: string
          last_calculated_at: string
          sale_id: string
          sample_size: number
          tz: string
        }
        ComputedFields: never
        Insert: {
          best_dow?: number
          best_hour?: number
          confidence?: number
          created_at?: string
          dow_distribution?: NonNullable<Json>
          hour_distribution?: NonNullable<Json>
          id?: string
          last_calculated_at?: string
          sale_id: string
          sample_size?: number
          tz?: string
        }
        Update: {
          best_dow?: number
          best_hour?: number
          confidence?: number
          created_at?: string
          dow_distribution?: NonNullable<Json>
          hour_distribution?: NonNullable<Json>
          id?: string
          last_calculated_at?: string
          sale_id?: string
          sample_size?: number
          tz?: string
        }
        Relationships: [
          {
            foreignKeyName: "send_time_profiles_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "send_time_profiles_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      sequence_enrollments: {
        Row: {
          auto_pause_reason: string | null
          auto_paused_at: string | null
          completed_at: string | null
          contact_id: string
          contact_type: string
          created_at: string
          current_step: number
          enrolled_by: string | null
          exit_reason: string | null
          id: string
          last_executed_at: string | null
          metadata: NonNullable<Json>
          next_action_at: string | null
          optimized_for_at: string | null
          sequence_id: string
          started_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_pause_reason?: string | null
          auto_paused_at?: string | null
          completed_at?: string | null
          contact_id: string
          contact_type: string
          created_at?: string
          current_step?: number
          enrolled_by?: string | null
          exit_reason?: string | null
          id?: string
          last_executed_at?: string | null
          metadata?: NonNullable<Json>
          next_action_at?: string | null
          optimized_for_at?: string | null
          sequence_id: string
          started_at?: string
          status?: string
          updated_at?: string
        }
        Update: {
          auto_pause_reason?: string | null
          auto_paused_at?: string | null
          completed_at?: string | null
          contact_id?: string
          contact_type?: string
          created_at?: string
          current_step?: number
          enrolled_by?: string | null
          exit_reason?: string | null
          id?: string
          last_executed_at?: string | null
          metadata?: NonNullable<Json>
          next_action_at?: string | null
          optimized_for_at?: string | null
          sequence_id?: string
          started_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sequence_enrollments_sequence_id_fkey"
            columns: ["sequence_id"]
            isOneToOne: false
            referencedRelation: "sequences"
            referencedColumns: ["id"]
          },
        ]
      }
      sequence_step_assignments: {
        Row: {
          assigned_at: string
          enrollment_id: string
          id: string
          step_id: string
          variant_id: string | null
          variant_label: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          enrollment_id: string
          id?: string
          step_id: string
          variant_id?: string | null
          variant_label?: string | null
        }
        Update: {
          assigned_at?: string
          enrollment_id?: string
          id?: string
          step_id?: string
          variant_id?: string | null
          variant_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sequence_step_assignments_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "sequence_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sequence_step_assignments_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "sequence_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sequence_step_assignments_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "sequence_step_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sequence_step_assignments_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "sequence_variant_performance"
            referencedColumns: ["variant_id"]
          },
        ]
      }
      sequence_step_executions: {
        Row: {
          channel: string | null
          created_at: string
          engagement: NonNullable<Json>
          enrollment_id: string
          error_message: string | null
          executed_at: string
          id: string
          replied_at: string | null
          status: string
          step_id: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          created_at?: string
          engagement?: NonNullable<Json>
          enrollment_id: string
          error_message?: string | null
          executed_at?: string
          id?: string
          replied_at?: string | null
          status: string
          step_id: string
          variant_id?: string | null
        }
        Update: {
          channel?: string | null
          created_at?: string
          engagement?: NonNullable<Json>
          enrollment_id?: string
          error_message?: string | null
          executed_at?: string
          id?: string
          replied_at?: string | null
          status?: string
          step_id?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sequence_step_executions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "sequence_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sequence_step_executions_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "sequence_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sequence_step_executions_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "sequence_step_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sequence_step_executions_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "sequence_variant_performance"
            referencedColumns: ["variant_id"]
          },
        ]
      }
      sequence_step_variants: {
        Row: {
          body: string | null
          created_at: string
          id: string
          label: string
          step_id: string
          subject: string | null
          traffic_weight: number
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          label: string
          step_id: string
          subject?: string | null
          traffic_weight?: number
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          label?: string
          step_id?: string
          subject?: string | null
          traffic_weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "sequence_step_variants_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "sequence_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      sequence_steps: {
        Row: {
          body: string | null
          channel: string
          conditions: NonNullable<Json>
          created_at: string
          delay_days: number
          delay_hours: number
          id: string
          sequence_id: string
          step_order: number
          subject: string | null
          template_id: string | null
          whatsapp_template_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          channel: string
          conditions?: NonNullable<Json>
          created_at?: string
          delay_days?: number
          delay_hours?: number
          id?: string
          sequence_id: string
          step_order: number
          subject?: string | null
          template_id?: string | null
          whatsapp_template_id?: string | null
        }
        Update: {
          body?: string | null
          channel?: string
          conditions?: NonNullable<Json>
          created_at?: string
          delay_days?: number
          delay_hours?: number
          id?: string
          sequence_id?: string
          step_order?: number
          subject?: string | null
          template_id?: string | null
          whatsapp_template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sequence_steps_sequence_id_fkey"
            columns: ["sequence_id"]
            isOneToOne: false
            referencedRelation: "sequences"
            referencedColumns: ["id"]
          },
        ]
      }
      sequences: {
        Row: {
          auto_pause_on_bounce: boolean
          auto_pause_on_reply: boolean
          channel_mix: string[]
          created_at: string
          description: string | null
          enabled: boolean
          exit_on_meeting: boolean
          exit_on_reply: boolean
          id: string
          name: string
          owner_id: string
          send_time_optimization: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_pause_on_bounce?: boolean
          auto_pause_on_reply?: boolean
          channel_mix?: string[]
          created_at?: string
          description?: string | null
          enabled?: boolean
          exit_on_meeting?: boolean
          exit_on_reply?: boolean
          id?: string
          name: string
          owner_id: string
          send_time_optimization?: boolean
          updated_at?: string
        }
        Update: {
          auto_pause_on_bounce?: boolean
          auto_pause_on_reply?: boolean
          channel_mix?: string[]
          created_at?: string
          description?: string | null
          enabled?: boolean
          exit_on_meeting?: boolean
          exit_on_reply?: boolean
          id?: string
          name?: string
          owner_id?: string
          send_time_optimization?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      session_activity: {
        Row: {
          action: string
          created_at: string | null
          id: string
          ip_address: unknown
          metadata: Json | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          ip_address?: unknown
          metadata?: Json | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          ip_address?: unknown
          metadata?: Json | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      skill_assessments: {
        Row: {
          created_at: string
          current_level: string
          factors: NonNullable<Json>
          gap_count_30d: number
          gap_count_90d: number
          id: string
          last_assessed_at: string
          salesperson_id: string
          score: number
          skill: string
          trend: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_level?: string
          factors?: NonNullable<Json>
          gap_count_30d?: number
          gap_count_90d?: number
          id?: string
          last_assessed_at?: string
          salesperson_id: string
          score?: number
          skill: string
          trend?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_level?: string
          factors?: NonNullable<Json>
          gap_count_30d?: number
          gap_count_90d?: number
          id?: string
          last_assessed_at?: string
          salesperson_id?: string
          score?: number
          skill?: string
          trend?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "skill_assessments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_assessments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_assessments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_assessments_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      skill_development_tracks: {
        Row: {
          ai_plan: string | null
          created_at: string
          current_level: string
          estimated_weeks: number
          id: string
          milestones: NonNullable<Json>
          priority: number
          salesperson_id: string
          skill: string
          target_level: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_plan?: string | null
          created_at?: string
          current_level?: string
          estimated_weeks?: number
          id?: string
          milestones?: NonNullable<Json>
          priority?: number
          salesperson_id: string
          skill: string
          target_level?: string
          updated_at?: string
        }
        Update: {
          ai_plan?: string | null
          created_at?: string
          current_level?: string
          estimated_weeks?: number
          id?: string
          milestones?: NonNullable<Json>
          priority?: number
          salesperson_id?: string
          skill?: string
          target_level?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "skill_development_tracks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_development_tracks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_development_tracks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_development_tracks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      sla_policies: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          max_hours: number
          stage: string
          updated_at: string
          warning_hours: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          max_hours?: number
          stage: string
          updated_at?: string
          warning_hours?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          max_hours?: number
          stage?: string
          updated_at?: string
          warning_hours?: number
        }
        Relationships: []
      }
      sla_violations: {
        Row: {
          created_at: string
          detected_at: string
          hours_in_stage: number
          id: string
          metadata: Json | null
          policy_id: string | null
          resolved_at: string | null
          sale_id: string
          stage: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detected_at?: string
          hours_in_stage?: number
          id?: string
          metadata?: Json | null
          policy_id?: string | null
          resolved_at?: string | null
          sale_id: string
          stage: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          detected_at?: string
          hours_in_stage?: number
          id?: string
          metadata?: Json | null
          policy_id?: string | null
          resolved_at?: string | null
          sale_id?: string
          stage?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sla_violations_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "sla_policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sla_violations_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sla_violations_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      slow_query_alerts: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          calls: number
          created_at: string
          detection_count: number
          first_detected_at: string
          id: string
          last_detected_at: string
          max_exec_ms: number
          mean_exec_ms: number
          query_hash: string
          query_preview: string
          threshold_mean_ms: number
          threshold_min_calls: number
          total_exec_ms: number
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          calls: number
          created_at?: string
          detection_count?: number
          first_detected_at?: string
          id?: string
          last_detected_at?: string
          max_exec_ms: number
          mean_exec_ms: number
          query_hash: string
          query_preview: string
          threshold_mean_ms: number
          threshold_min_calls: number
          total_exec_ms: number
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          calls?: number
          created_at?: string
          detection_count?: number
          first_detected_at?: string
          id?: string
          last_detected_at?: string
          max_exec_ms?: number
          mean_exec_ms?: number
          query_hash?: string
          query_preview?: string
          threshold_mean_ms?: number
          threshold_min_calls?: number
          total_exec_ms?: number
        }
        Relationships: []
      }
      sms_verification_codes: {
        Row: {
          code: string
          created_at: string | null
          expires_at: string
          id: string
          phone_number: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          expires_at: string
          id?: string
          phone_number: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string | null
          expires_at?: string
          id?: string
          phone_number?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      squad_members: {
        Row: {
          added_at: string
          squad_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          squad_id: string
          user_id: string
        }
        Update: {
          added_at?: string
          squad_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "squad_members_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "squads"
            referencedColumns: ["id"]
          },
        ]
      }
      squads: {
        Row: {
          color: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      stage_bottleneck_insights: {
        Row: {
          ai_summary: string | null
          calculated_at: string
          conversion_rate: number
          created_at: string
          id: string
          owner_id: string | null
          recommendations: NonNullable<Json>
          severity: string
          stage: string
          top_loss_reasons: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string | null
          calculated_at?: string
          conversion_rate?: number
          created_at?: string
          id?: string
          owner_id?: string | null
          recommendations?: NonNullable<Json>
          severity?: string
          stage: string
          top_loss_reasons?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          ai_summary?: string | null
          calculated_at?: string
          conversion_rate?: number
          created_at?: string
          id?: string
          owner_id?: string | null
          recommendations?: NonNullable<Json>
          severity?: string
          stage?: string
          top_loss_reasons?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      stage_conversion_metrics: {
        Row: {
          avg_transition_days: number
          calculated_at: string
          conversion_rate: number
          converted_count: number
          created_at: string
          entered_count: number
          from_stage: string
          id: string
          lost_count: number
          owner_id: string | null
          period_end: string
          period_start: string
          to_stage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avg_transition_days?: number
          calculated_at?: string
          conversion_rate?: number
          converted_count?: number
          created_at?: string
          entered_count?: number
          from_stage: string
          id?: string
          lost_count?: number
          owner_id?: string | null
          period_end: string
          period_start: string
          to_stage: string
          updated_at?: string
        }
        Update: {
          avg_transition_days?: number
          calculated_at?: string
          conversion_rate?: number
          converted_count?: number
          created_at?: string
          entered_count?: number
          from_stage?: string
          id?: string
          lost_count?: number
          owner_id?: string | null
          period_end?: string
          period_start?: string
          to_stage?: string
          updated_at?: string
        }
        Relationships: []
      }
      stage_inactivity_rules: {
        Row: {
          created_at: string
          critical_days: number
          enabled: boolean
          id: string
          label: string
          mild_days: number
          moderate_days: number
          stage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          critical_days: number
          enabled?: boolean
          id?: string
          label: string
          mild_days: number
          moderate_days: number
          stage: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          critical_days?: number
          enabled?: boolean
          id?: string
          label?: string
          mild_days?: number
          moderate_days?: number
          stage?: string
          updated_at?: string
        }
        Relationships: []
      }
      stage_probabilities: {
        Row: {
          probability: number
          stage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          probability: number
          stage: string
          updated_at?: string
        }
        Update: {
          probability?: number
          stage?: string
          updated_at?: string
        }
        Relationships: []
      }
      stage_velocity_baselines: {
        Row: {
          avg_days: number
          calculated_at: string
          computed_at: string
          created_at: string
          id: string
          median_days: number
          owner_id: string | null
          p50_hours: number
          p75_days: number
          p75_hours: number
          p90_hours: number
          sample_size: number
          segment: string
          stage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avg_days?: number
          calculated_at?: string
          computed_at?: string
          created_at?: string
          id?: string
          median_days?: number
          owner_id?: string | null
          p50_hours?: number
          p75_days?: number
          p75_hours?: number
          p90_hours?: number
          sample_size?: number
          segment?: string
          stage: string
          updated_at?: string
        }
        Update: {
          avg_days?: number
          calculated_at?: string
          computed_at?: string
          created_at?: string
          id?: string
          median_days?: number
          owner_id?: string | null
          p50_hours?: number
          p75_days?: number
          p75_hours?: number
          p90_hours?: number
          sample_size?: number
          segment?: string
          stage?: string
          updated_at?: string
        }
        Relationships: []
      }
      status_transitions: {
        Row: {
          created_at: string
          entity: string
          status_destino: string
          status_origem: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity: string
          status_destino: string
          status_origem: string
        }
        Update: {
          created_at?: string
          entity?: string
          status_destino?: string
          status_origem?: string
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          created_at: string
          id: string
          movement_type: string
          performed_by: string | null
          product_id: string | null
          quantity: number
          reason: string | null
          reference_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          movement_type: string
          performed_by?: string | null
          product_id?: string | null
          quantity: number
          reason?: string | null
          reference_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          movement_type?: string
          performed_by?: string | null
          product_id?: string | null
          quantity?: number
          reason?: string | null
          reference_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string | null
          product_id: string | null
          quantity: number
          total_price: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          order_id?: string | null
          product_id?: string | null
          quantity: number
          total_price: number
          unit_price: number
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string | null
          product_id?: string | null
          quantity?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "supplier_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "supplier_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_orders: {
        Row: {
          actual_delivery: string | null
          created_at: string
          created_by: string | null
          expected_delivery: string | null
          id: string
          notes: string | null
          order_date: string | null
          order_number: string | null
          status: string | null
          supplier_id: string | null
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_delivery?: string | null
          created_at?: string
          created_by?: string | null
          expected_delivery?: string | null
          id?: string
          notes?: string | null
          order_date?: string | null
          order_number?: string | null
          status?: string | null
          supplier_id?: string | null
          total_amount?: number
          updated_at?: string
        }
        Update: {
          actual_delivery?: string | null
          created_at?: string
          created_by?: string | null
          expected_delivery?: string | null
          id?: string
          notes?: string | null
          order_date?: string | null
          order_number?: string | null
          status?: string | null
          supplier_id?: string | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_active_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_products: {
        Row: {
          created_at: string
          currency: string | null
          id: string
          is_preferred: boolean | null
          last_price_update: string | null
          min_order_quantity: number | null
          product_id: string | null
          supplier_id: string | null
          unit_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string | null
          id?: string
          is_preferred?: boolean | null
          last_price_update?: string | null
          min_order_quantity?: number | null
          product_id?: string | null
          supplier_id?: string | null
          unit_price: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string | null
          id?: string
          is_preferred?: boolean | null
          last_price_update?: string | null
          min_order_quantity?: number | null
          product_id?: string | null
          supplier_id?: string | null
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_active_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_risk_assessments: {
        Row: {
          assessed_by: string | null
          assessment_date: string
          created_at: string
          delivery_risk: number | null
          factors: Json | null
          financial_risk: number | null
          id: string
          overall_risk: number | null
          quality_risk: number | null
          recommendations: string | null
          risk_level: string | null
          supplier_id: string | null
        }
        ComputedFields: never
        Insert: {
          assessed_by?: string | null
          assessment_date?: string
          created_at?: string
          delivery_risk?: number | null
          factors?: Json | null
          financial_risk?: number | null
          id?: string
          overall_risk?: number | null
          quality_risk?: number | null
          recommendations?: string | null
          risk_level?: string | null
          supplier_id?: string | null
        }
        Update: {
          assessed_by?: string | null
          assessment_date?: string
          created_at?: string
          delivery_risk?: number | null
          factors?: Json | null
          financial_risk?: number | null
          id?: string
          overall_risk?: number | null
          quality_risk?: number | null
          recommendations?: string | null
          risk_level?: string | null
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_risk_assessments_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_risk_assessments_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_active_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          category: string | null
          city: string | null
          cnpj: string | null
          contact_name: string | null
          country: string | null
          created_at: string
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          id: string
          is_active: boolean | null
          lead_time_days: number | null
          name: string
          notes: string | null
          payment_terms: string | null
          phone: string | null
          reliability_score: number | null
          state: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category?: string | null
          city?: string | null
          cnpj?: string | null
          contact_name?: string | null
          country?: string | null
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          lead_time_days?: number | null
          name: string
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          reliability_score?: number | null
          state?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          category?: string | null
          city?: string | null
          cnpj?: string | null
          contact_name?: string | null
          country?: string | null
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          lead_time_days?: number | null
          name?: string
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          reliability_score?: number | null
          state?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      supply_outbox: {
        Row: {
          attempts: number
          created_at: string
          delivered_at: string | null
          event: string
          id: string
          last_error: string | null
          next_attempt_at: string
          order_id: string
          order_item_id: string
          payload: NonNullable<Json>
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          event?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          order_id: string
          order_item_id: string
          payload: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          event?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          order_id?: string
          order_item_id?: string
          payload?: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supply_outbox_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supply_outbox_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "vw_pedidos_reais"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          account_id: string
          assignee_email: string | null
          created_at: string
          description: string | null
          external_id: string | null
          id: string
          metadata: NonNullable<Json>
          priority: Database["public"]["Enums"]["support_ticket_priority"]
          requester_email: string | null
          resolved_at: string | null
          sentiment: string | null
          source: string
          status: Database["public"]["Enums"]["support_ticket_status"]
          subject: string
          tags: string[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          assignee_email?: string | null
          created_at?: string
          description?: string | null
          external_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
          priority?: Database["public"]["Enums"]["support_ticket_priority"]
          requester_email?: string | null
          resolved_at?: string | null
          sentiment?: string | null
          source?: string
          status?: Database["public"]["Enums"]["support_ticket_status"]
          subject: string
          tags?: string[] | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          assignee_email?: string | null
          created_at?: string
          description?: string | null
          external_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
          priority?: Database["public"]["Enums"]["support_ticket_priority"]
          requester_email?: string | null
          resolved_at?: string | null
          sentiment?: string | null
          source?: string
          status?: Database["public"]["Enums"]["support_ticket_status"]
          subject?: string
          tags?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      task_assignments: {
        Row: {
          assigned_by: string
          assigned_to: string
          catalog_id: string
          created_at: string
          due_date: string | null
          id: string
          parent_recurrence_id: string | null
          recurrence_rule: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          squad_id: string | null
          status: Database["public"]["Enums"]["task_assignment_status"]
          submission_note: string | null
          updated_at: string
          xp_granted: number | null
        }
        ComputedFields: never
        Insert: {
          assigned_by: string
          assigned_to: string
          catalog_id: string
          created_at?: string
          due_date?: string | null
          id?: string
          parent_recurrence_id?: string | null
          recurrence_rule?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          squad_id?: string | null
          status?: Database["public"]["Enums"]["task_assignment_status"]
          submission_note?: string | null
          updated_at?: string
          xp_granted?: number | null
        }
        Update: {
          assigned_by?: string
          assigned_to?: string
          catalog_id?: string
          created_at?: string
          due_date?: string | null
          id?: string
          parent_recurrence_id?: string | null
          recurrence_rule?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          squad_id?: string | null
          status?: Database["public"]["Enums"]["task_assignment_status"]
          submission_note?: string | null
          updated_at?: string
          xp_granted?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "task_assignments_catalog_id_fkey"
            columns: ["catalog_id"]
            isOneToOne: false
            referencedRelation: "task_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_assignments_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "squads"
            referencedColumns: ["id"]
          },
        ]
      }
      task_catalog: {
        Row: {
          active: boolean
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          difficulty: Database["public"]["Enums"]["task_difficulty"]
          id: string
          title: string
          updated_at: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          difficulty?: Database["public"]["Enums"]["task_difficulty"]
          id?: string
          title: string
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          difficulty?: Database["public"]["Enums"]["task_difficulty"]
          id?: string
          title?: string
          updated_at?: string
          xp_reward?: number
        }
        Relationships: []
      }
      tasks: {
        Row: {
          client_id: string | null
          completed_at: string | null
          created_at: string
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          due_date: string
          due_time: string | null
          id: string
          priority: Database["public"]["Enums"]["task_priority"]
          sale_id: string | null
          salesperson_id: string | null
          source_insight_id: string | null
          status: Database["public"]["Enums"]["task_status"]
          task_type: Database["public"]["Enums"]["task_type"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          due_date?: string
          due_time?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["task_priority"]
          sale_id?: string | null
          salesperson_id?: string | null
          source_insight_id?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          task_type?: Database["public"]["Enums"]["task_type"]
          title: string
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          due_date?: string
          due_time?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["task_priority"]
          sale_id?: string | null
          salesperson_id?: string | null
          source_insight_id?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          task_type?: Database["public"]["Enums"]["task_type"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_source_insight_id_fkey"
            columns: ["source_insight_id"]
            isOneToOne: false
            referencedRelation: "win_loss_insights"
            referencedColumns: ["id"]
          },
        ]
      }
      team_closers: {
        Row: {
          closer_id: string
          created_at: string
          id: string
          team_id: string
        }
        ComputedFields: never
        Insert: {
          closer_id: string
          created_at?: string
          id?: string
          team_id: string
        }
        Update: {
          closer_id?: string
          created_at?: string
          id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_closers_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_closers_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_closers_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_closers_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_closers_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_closers_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "v_active_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_custom_fields: {
        Row: {
          created_at: string
          field_key: string
          field_label: string
          field_type: string
          id: string
          is_active: boolean
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field_key: string
          field_label: string
          field_type?: string
          id?: string
          is_active?: boolean
          team_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          field_key?: string
          field_label?: string
          field_type?: string
          id?: string
          is_active?: boolean
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_custom_fields_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_custom_fields_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "v_active_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          inactivity_days: number
          is_active: boolean
          name: string
          sdr_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          inactivity_days?: number
          is_active?: boolean
          name: string
          sdr_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          inactivity_days?: number
          is_active?: boolean
          name?: string
          sdr_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      territories: {
        Row: {
          conquered_at: string | null
          current_owner_id: string | null
          id: string
          name: string
          total_deals: number | null
          total_revenue: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          conquered_at?: string | null
          current_owner_id?: string | null
          id?: string
          name: string
          total_deals?: number | null
          total_revenue?: number | null
          updated_at?: string | null
        }
        Update: {
          conquered_at?: string | null
          current_owner_id?: string | null
          id?: string
          name?: string
          total_deals?: number | null
          total_revenue?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "territories_current_owner_id_fkey"
            columns: ["current_owner_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "territories_current_owner_id_fkey"
            columns: ["current_owner_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "territories_current_owner_id_fkey"
            columns: ["current_owner_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "territories_current_owner_id_fkey"
            columns: ["current_owner_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      territory_history: {
        Row: {
          conquered_at: string | null
          created_at: string
          deals_count: number
          id: string
          lost_at: string | null
          revenue_contribution: number
          salesperson_id: string
          territory_id: string
        }
        ComputedFields: never
        Insert: {
          conquered_at?: string | null
          created_at?: string
          deals_count?: number
          id?: string
          lost_at?: string | null
          revenue_contribution?: number
          salesperson_id: string
          territory_id: string
        }
        Update: {
          conquered_at?: string | null
          created_at?: string
          deals_count?: number
          id?: string
          lost_at?: string | null
          revenue_contribution?: number
          salesperson_id?: string
          territory_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "territory_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "territory_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "territory_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "territory_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "territory_history_territory_id_fkey"
            columns: ["territory_id"]
            isOneToOne: false
            referencedRelation: "territories"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_matches: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          match_order: number
          player1_id: string | null
          player1_score: number
          player2_id: string | null
          player2_score: number
          round_number: number
          started_at: string | null
          status: string
          tournament_id: string
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          match_order?: number
          player1_id?: string | null
          player1_score?: number
          player2_id?: string | null
          player2_score?: number
          round_number: number
          started_at?: string | null
          status?: string
          tournament_id: string
          winner_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          match_order?: number
          player1_id?: string | null
          player1_score?: number
          player2_id?: string | null
          player2_score?: number
          round_number?: number
          started_at?: string | null
          status?: string
          tournament_id?: string
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tournament_matches_player1_id_fkey"
            columns: ["player1_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_player1_id_fkey"
            columns: ["player1_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_player1_id_fkey"
            columns: ["player1_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_player1_id_fkey"
            columns: ["player1_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_player2_id_fkey"
            columns: ["player2_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_player2_id_fkey"
            columns: ["player2_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_player2_id_fkey"
            columns: ["player2_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_player2_id_fkey"
            columns: ["player2_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_participants: {
        Row: {
          created_at: string
          eliminated_in_round: number | null
          final_position: number | null
          id: string
          is_eliminated: boolean
          salesperson_id: string
          seed: number | null
          tournament_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          eliminated_in_round?: number | null
          final_position?: number | null
          id?: string
          is_eliminated?: boolean
          salesperson_id: string
          seed?: number | null
          tournament_id: string
        }
        Update: {
          created_at?: string
          eliminated_in_round?: number | null
          final_position?: number | null
          id?: string
          is_eliminated?: boolean
          salesperson_id?: string
          seed?: number | null
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_participants_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_participants_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_participants_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_participants_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_participants_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          bracket_type: string
          created_at: string
          created_by: string | null
          current_round: number
          description: string | null
          ends_at: string | null
          id: string
          metric_type: string
          name: string
          round_duration_days: number
          starts_at: string
          status: string
          total_rounds: number
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          bracket_type?: string
          created_at?: string
          created_by?: string | null
          current_round?: number
          description?: string | null
          ends_at?: string | null
          id?: string
          metric_type?: string
          name: string
          round_duration_days?: number
          starts_at: string
          status?: string
          total_rounds?: number
          xp_reward?: number
        }
        Update: {
          bracket_type?: string
          created_at?: string
          created_by?: string | null
          current_round?: number
          description?: string | null
          ends_at?: string | null
          id?: string
          metric_type?: string
          name?: string
          round_duration_days?: number
          starts_at?: string
          status?: string
          total_rounds?: number
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "tournaments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournaments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournaments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournaments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      twilio_call_sessions: {
        Row: {
          call_sid: string | null
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          from_number: string | null
          id: string
          owner_id: string
          price: number | null
          queue_item_id: string | null
          recording_sid: string | null
          recording_url: string | null
          sale_id: string | null
          started_at: string | null
          status: string
          to_number: string
        }
        ComputedFields: never
        Insert: {
          call_sid?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          from_number?: string | null
          id?: string
          owner_id: string
          price?: number | null
          queue_item_id?: string | null
          recording_sid?: string | null
          recording_url?: string | null
          sale_id?: string | null
          started_at?: string | null
          status?: string
          to_number: string
        }
        Update: {
          call_sid?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          from_number?: string | null
          id?: string
          owner_id?: string
          price?: number | null
          queue_item_id?: string | null
          recording_sid?: string | null
          recording_url?: string | null
          sale_id?: string | null
          started_at?: string | null
          status?: string
          to_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "twilio_call_sessions_queue_item_id_fkey"
            columns: ["queue_item_id"]
            isOneToOne: false
            referencedRelation: "dialer_queue_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "twilio_call_sessions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "twilio_call_sessions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      user_2fa: {
        Row: {
          backup_codes: Json | null
          created_at: string | null
          enabled: boolean | null
          id: string
          secret: string
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          backup_codes?: Json | null
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          secret: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          backup_codes?: Json | null
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          secret?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_2fa_backup_codes: {
        Row: {
          code: string
          created_at: string | null
          id: string
          used: boolean | null
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          id?: string
          used?: boolean | null
          used_at?: string | null
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string | null
          id?: string
          used?: boolean | null
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_2fa_log: {
        Row: {
          created_at: string | null
          id: string
          ip_address: unknown
          success: boolean
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          ip_address?: unknown
          success: boolean
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          ip_address?: unknown
          success?: boolean
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_app_settings: {
        Row: {
          created_at: string
          key: string
          updated_at: string
          user_id: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          updated_at?: string
          user_id: string
          value?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          key?: string
          updated_at?: string
          user_id?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      user_mfa_settings: {
        Row: {
          backup_codes: string[] | null
          backup_codes_generated_at: string | null
          created_at: string | null
          id: string
          migrated_to_native_mfa: boolean
          phone_number: string | null
          phone_verified_at: string | null
          preferred_method: string | null
          sms_enabled: boolean | null
          totp_enabled: boolean | null
          totp_secret: string | null
          totp_verified_at: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          backup_codes?: string[] | null
          backup_codes_generated_at?: string | null
          created_at?: string | null
          id?: string
          migrated_to_native_mfa?: boolean
          phone_number?: string | null
          phone_verified_at?: string | null
          preferred_method?: string | null
          sms_enabled?: boolean | null
          totp_enabled?: boolean | null
          totp_secret?: string | null
          totp_verified_at?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          backup_codes?: string[] | null
          backup_codes_generated_at?: string | null
          created_at?: string | null
          id?: string
          migrated_to_native_mfa?: boolean
          phone_number?: string | null
          phone_verified_at?: string | null
          preferred_method?: string | null
          sms_enabled?: boolean | null
          totp_enabled?: boolean | null
          totp_secret?: string | null
          totp_verified_at?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_winloss_preferences: {
        Row: {
          layout: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          layout?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          layout?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      v4_callback_alert_settings: {
        Row: {
          exhausted_threshold_24h: number
          failure_rate_threshold: number
          id: string
          is_active: boolean
          min_events: number
          pending_threshold: number
          singleton: boolean
          suppress_minutes: number
          updated_at: string
          updated_by: string | null
          window_minutes: number
        }
        ComputedFields: never
        Insert: {
          exhausted_threshold_24h?: number
          failure_rate_threshold?: number
          id?: string
          is_active?: boolean
          min_events?: number
          pending_threshold?: number
          singleton?: boolean
          suppress_minutes?: number
          updated_at?: string
          updated_by?: string | null
          window_minutes?: number
        }
        Update: {
          exhausted_threshold_24h?: number
          failure_rate_threshold?: number
          id?: string
          is_active?: boolean
          min_events?: number
          pending_threshold?: number
          singleton?: boolean
          suppress_minutes?: number
          updated_at?: string
          updated_by?: string | null
          window_minutes?: number
        }
        Relationships: []
      }
      v4_callback_alerts: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          details: NonNullable<Json>
          fired_at: string
          id: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          details?: NonNullable<Json>
          fired_at?: string
          id?: string
          kind: string
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          details?: NonNullable<Json>
          fired_at?: string
          id?: string
          kind?: string
        }
        Relationships: []
      }
      v4_callback_dead_letters: {
        Row: {
          attempts: number
          created_at: string
          event_type: string
          external_quote_id: string
          id: string
          last_error: string | null
          next_retry_at: string | null
          payload: NonNullable<Json>
          quote_id: string | null
          resolved_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          event_type: string
          external_quote_id: string
          id?: string
          last_error?: string | null
          next_retry_at?: string | null
          payload: NonNullable<Json>
          quote_id?: string | null
          resolved_at?: string | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          event_type?: string
          external_quote_id?: string
          id?: string
          last_error?: string | null
          next_retry_at?: string | null
          payload?: NonNullable<Json>
          quote_id?: string | null
          resolved_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "v4_callback_dead_letters_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      v4_callback_metrics: {
        Row: {
          created_at: string
          day: string
          exhausted: number
          failed: number
          id: string
          sent_ok: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day?: string
          exhausted?: number
          failed?: number
          id?: string
          sent_ok?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          day?: string
          exhausted?: number
          failed?: number
          id?: string
          sent_ok?: number
          updated_at?: string
        }
        Relationships: []
      }
      victory_feed: {
        Row: {
          created_at: string
          description: string | null
          event_type: string
          id: string
          metadata: Json | null
          salesperson_id: string
          title: string
          value: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          event_type?: string
          id?: string
          metadata?: Json | null
          salesperson_id: string
          title: string
          value?: number | null
        }
        Update: {
          created_at?: string
          description?: string | null
          event_type?: string
          id?: string
          metadata?: Json | null
          salesperson_id?: string
          title?: string
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "victory_feed_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "victory_feed_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "victory_feed_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "victory_feed_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      web_vitals_samples: {
        Row: {
          connection_type: string | null
          created_at: string
          id: string
          metric: string
          navigation_type: string | null
          rating: string
          route: string
          session_id: string | null
          user_agent: string | null
          user_id: string | null
          value: number
          viewport_width: number | null
        }
        ComputedFields: never
        Insert: {
          connection_type?: string | null
          created_at?: string
          id?: string
          metric: string
          navigation_type?: string | null
          rating: string
          route: string
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
          value: number
          viewport_width?: number | null
        }
        Update: {
          connection_type?: string | null
          created_at?: string
          id?: string
          metric?: string
          navigation_type?: string | null
          rating?: string
          route?: string
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
          value?: number
          viewport_width?: number | null
        }
        Relationships: []
      }
      webauthn_challenges: {
        Row: {
          challenge: string
          created_at: string
          expires_at: string
          id: string
          type: string
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          challenge: string
          created_at?: string
          expires_at: string
          id?: string
          type: string
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          challenge?: string
          created_at?: string
          expires_at?: string
          id?: string
          type?: string
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      webauthn_credentials: {
        Row: {
          backed_up: boolean | null
          counter: number
          created_at: string
          credential_id: string
          device_type: string | null
          friendly_name: string | null
          id: string
          last_used_at: string | null
          public_key: string
          transports: string[] | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          backed_up?: boolean | null
          counter?: number
          created_at?: string
          credential_id: string
          device_type?: string | null
          friendly_name?: string | null
          id?: string
          last_used_at?: string | null
          public_key: string
          transports?: string[] | null
          user_id: string
        }
        Update: {
          backed_up?: boolean | null
          counter?: number
          created_at?: string
          credential_id?: string
          device_type?: string | null
          friendly_name?: string | null
          id?: string
          last_used_at?: string | null
          public_key?: string
          transports?: string[] | null
          user_id?: string
        }
        Relationships: []
      }
      webhook_allowed_domains: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          pattern: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          pattern: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          pattern?: string
          updated_at?: string
        }
        Relationships: []
      }
      webhook_deliveries: {
        Row: {
          attempts: number
          created_at: string
          duration_ms: number | null
          error_message: string | null
          event_type: string
          id: string
          last_retry_at: string | null
          next_retry_at: string | null
          payload: NonNullable<Json>
          response_body: string | null
          response_status: number | null
          retry_exhausted: boolean
          success: boolean
          webhook_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          event_type: string
          id?: string
          last_retry_at?: string | null
          next_retry_at?: string | null
          payload: NonNullable<Json>
          response_body?: string | null
          response_status?: number | null
          retry_exhausted?: boolean
          success?: boolean
          webhook_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          event_type?: string
          id?: string
          last_retry_at?: string | null
          next_retry_at?: string | null
          payload?: NonNullable<Json>
          response_body?: string | null
          response_status?: number | null
          retry_exhausted?: boolean
          success?: boolean
          webhook_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_deliveries_webhook_id_fkey"
            columns: ["webhook_id"]
            isOneToOne: false
            referencedRelation: "webhooks"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_dispatch_rate: {
        Row: {
          created_at: string
          dispatched_at: string
          id: string
          subscription_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dispatched_at?: string
          id?: string
          subscription_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dispatched_at?: string
          id?: string
          subscription_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_dispatch_rate_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "winloss_webhook_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_events: {
        Row: {
          attempts: number | null
          created_at: string | null
          event_type: string
          id: string
          last_attempt_at: string | null
          next_retry_at: string | null
          payload: NonNullable<Json>
          status: string
          webhook_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number | null
          created_at?: string | null
          event_type: string
          id?: string
          last_attempt_at?: string | null
          next_retry_at?: string | null
          payload: NonNullable<Json>
          status?: string
          webhook_id: string
        }
        Update: {
          attempts?: number | null
          created_at?: string | null
          event_type?: string
          id?: string
          last_attempt_at?: string | null
          next_retry_at?: string | null
          payload?: NonNullable<Json>
          status?: string
          webhook_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_events_webhook_id_fkey"
            columns: ["webhook_id"]
            isOneToOne: false
            referencedRelation: "webhooks"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_inbound_dedupe: {
        Row: {
          correlation_key: string
          created_at: string
          event: string
          first_seen_at: string
          hit_count: number
          id: string
          payload: NonNullable<Json>
          received_at: string
          source: string
        }
        ComputedFields: never
        Insert: {
          correlation_key: string
          created_at?: string
          event: string
          first_seen_at?: string
          hit_count?: number
          id?: string
          payload?: NonNullable<Json>
          received_at?: string
          source?: string
        }
        Update: {
          correlation_key?: string
          created_at?: string
          event?: string
          first_seen_at?: string
          hit_count?: number
          id?: string
          payload?: NonNullable<Json>
          received_at?: string
          source?: string
        }
        Relationships: []
      }
      webhook_inbound_log: {
        Row: {
          correlation_key: string | null
          error_message: string | null
          event: string | null
          http_status: number
          id: string
          outcome: string
          payload_size: number | null
          received_at: string
          request_id: string | null
          source: string
        }
        ComputedFields: never
        Insert: {
          correlation_key?: string | null
          error_message?: string | null
          event?: string | null
          http_status: number
          id?: string
          outcome: string
          payload_size?: number | null
          received_at?: string
          request_id?: string | null
          source?: string
        }
        Update: {
          correlation_key?: string | null
          error_message?: string | null
          event?: string | null
          http_status?: number
          id?: string
          outcome?: string
          payload_size?: number | null
          received_at?: string
          request_id?: string | null
          source?: string
        }
        Relationships: []
      }
      webhook_logs: {
        Row: {
          attempt: number | null
          created_at: string | null
          error_message: string | null
          id: string
          request_body: Json | null
          response_body: Json | null
          response_status: number | null
          status: string
          webhook_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempt?: number | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          request_body?: Json | null
          response_body?: Json | null
          response_status?: number | null
          status: string
          webhook_id?: string | null
        }
        Update: {
          attempt?: number | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          request_body?: Json | null
          response_body?: Json | null
          response_status?: number | null
          status?: string
          webhook_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "webhook_logs_webhook_id_fkey"
            columns: ["webhook_id"]
            isOneToOne: false
            referencedRelation: "webhooks"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_outbox: {
        Row: {
          attempts: number
          created_at: string
          delivered_at: string | null
          event: string
          id: string
          last_error: string | null
          next_attempt_at: string
          payload: NonNullable<Json>
          source_id: string
          source_table: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          event: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          payload: NonNullable<Json>
          source_id: string
          source_table: string
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          event?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          payload?: NonNullable<Json>
          source_id?: string
          source_table?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      webhooks: {
        Row: {
          created_at: string | null
          created_by: string | null
          enabled: boolean | null
          events: string[]
          failure_count: number
          headers: Json | null
          id: string
          is_active: boolean
          last_failure_at: string | null
          last_success_at: string | null
          last_triggered_at: string | null
          name: string
          secret: string
          updated_at: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          enabled?: boolean | null
          events?: string[]
          failure_count?: number
          headers?: Json | null
          id?: string
          is_active?: boolean
          last_failure_at?: string | null
          last_success_at?: string | null
          last_triggered_at?: string | null
          name: string
          secret: string
          updated_at?: string | null
          url: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          enabled?: boolean | null
          events?: string[]
          failure_count?: number
          headers?: Json | null
          id?: string
          is_active?: boolean
          last_failure_at?: string | null
          last_success_at?: string | null
          last_triggered_at?: string | null
          name?: string
          secret?: string
          updated_at?: string | null
          url?: string
        }
        Relationships: []
      }
      website_visitor_logs: {
        Row: {
          company_name: string | null
          consent_record_id: string | null
          domain: string | null
          duration_seconds: number | null
          id: string
          identified_at: string | null
          ip_address: string | null
          legal_basis: string
          page_viewed: string | null
          referrer: string | null
          retention_expires_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_name?: string | null
          consent_record_id?: string | null
          domain?: string | null
          duration_seconds?: number | null
          id?: string
          identified_at?: string | null
          ip_address?: string | null
          legal_basis?: string
          page_viewed?: string | null
          referrer?: string | null
          retention_expires_at?: string | null
        }
        Update: {
          company_name?: string | null
          consent_record_id?: string | null
          domain?: string | null
          duration_seconds?: number | null
          id?: string
          identified_at?: string | null
          ip_address?: string | null
          legal_basis?: string
          page_viewed?: string | null
          referrer?: string | null
          retention_expires_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "website_visitor_logs_consent_record_id_fkey"
            columns: ["consent_record_id"]
            isOneToOne: false
            referencedRelation: "consent_records"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_challenges: {
        Row: {
          challenge_type: string
          created_at: string
          description: string | null
          end_date: string
          id: string
          is_active: boolean
          start_date: string
          target_value: number
          title: string
          updated_at: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          challenge_type?: string
          created_at?: string
          description?: string | null
          end_date: string
          id?: string
          is_active?: boolean
          start_date: string
          target_value?: number
          title: string
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          challenge_type?: string
          created_at?: string
          description?: string | null
          end_date?: string
          id?: string
          is_active?: boolean
          start_date?: string
          target_value?: number
          title?: string
          updated_at?: string
          xp_reward?: number
        }
        Relationships: []
      }
      weekly_matchups: {
        Row: {
          created_at: string
          id: string
          salesperson_a_id: string
          salesperson_b_id: string
          score_a: number
          score_b: number
          status: string
          week_start: string
          winner_id: string | null
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          salesperson_a_id: string
          salesperson_b_id: string
          score_a?: number
          score_b?: number
          status?: string
          week_start: string
          winner_id?: string | null
          xp_reward?: number
        }
        Update: {
          created_at?: string
          id?: string
          salesperson_a_id?: string
          salesperson_b_id?: string
          score_a?: number
          score_b?: number
          status?: string
          week_start?: string
          winner_id?: string | null
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "weekly_matchups_salesperson_a_id_fkey"
            columns: ["salesperson_a_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_matchups_salesperson_a_id_fkey"
            columns: ["salesperson_a_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_matchups_salesperson_a_id_fkey"
            columns: ["salesperson_a_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_matchups_salesperson_a_id_fkey"
            columns: ["salesperson_a_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_matchups_salesperson_b_id_fkey"
            columns: ["salesperson_b_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_matchups_salesperson_b_id_fkey"
            columns: ["salesperson_b_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_matchups_salesperson_b_id_fkey"
            columns: ["salesperson_b_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_matchups_salesperson_b_id_fkey"
            columns: ["salesperson_b_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_matchups_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_matchups_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_matchups_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_matchups_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_conversations: {
        Row: {
          body: string | null
          created_at: string | null
          direction: string | null
          external_message_id: string | null
          id: string
          sale_id: string | null
          sender_id: string | null
          sent_at: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string | null
          direction?: string | null
          external_message_id?: string | null
          id?: string
          sale_id?: string | null
          sender_id?: string | null
          sent_at?: string | null
          status?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string | null
          direction?: string | null
          external_message_id?: string | null
          id?: string
          sale_id?: string | null
          sender_id?: string | null
          sent_at?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversations_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversations_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_template_versions: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          template_id: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          template_id: string
          version_number: number
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          template_id?: string
          version_number?: number
        }
        Relationships: []
      }
      win_calibration_buckets: {
        Row: {
          actual_win_rate: number
          bucket_max: number
          bucket_min: number
          computed_at: string
          id: string
          sample_size: number
          segment: string
          stage: string
        }
        ComputedFields: never
        Insert: {
          actual_win_rate?: number
          bucket_max: number
          bucket_min: number
          computed_at?: string
          id?: string
          sample_size?: number
          segment?: string
          stage: string
        }
        Update: {
          actual_win_rate?: number
          bucket_max?: number
          bucket_min?: number
          computed_at?: string
          id?: string
          sample_size?: number
          segment?: string
          stage?: string
        }
        Relationships: []
      }
      win_loss_analyses: {
        Row: {
          amount: number | null
          analyzed_at: string
          competitor: string | null
          created_at: string
          cycle_days: number | null
          id: string
          lost_stage: string | null
          outcome: string
          primary_reason: string | null
          sale_id: string
          secondary_reasons: NonNullable<Json>
          segment: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          analyzed_at?: string
          competitor?: string | null
          created_at?: string
          cycle_days?: number | null
          id?: string
          lost_stage?: string | null
          outcome: string
          primary_reason?: string | null
          sale_id: string
          secondary_reasons?: NonNullable<Json>
          segment?: string | null
        }
        Update: {
          amount?: number | null
          analyzed_at?: string
          competitor?: string | null
          created_at?: string
          cycle_days?: number | null
          id?: string
          lost_stage?: string | null
          outcome?: string
          primary_reason?: string | null
          sale_id?: string
          secondary_reasons?: NonNullable<Json>
          segment?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "win_loss_analyses_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "win_loss_analyses_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      win_loss_insight_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          insight_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          insight_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          insight_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "win_loss_insight_comments_insight_id_fkey"
            columns: ["insight_id"]
            isOneToOne: false
            referencedRelation: "win_loss_insights"
            referencedColumns: ["id"]
          },
        ]
      }
      win_loss_insights: {
        Row: {
          applied_at: string | null
          applied_by: string | null
          assigned_at: string | null
          assigned_to: string | null
          created_at: string
          description: string
          evidence: NonNullable<Json>
          id: string
          insight_type: string
          severity: string
          title: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string | null
          applied_by?: string | null
          assigned_at?: string | null
          assigned_to?: string | null
          created_at?: string
          description: string
          evidence?: NonNullable<Json>
          id?: string
          insight_type: string
          severity?: string
          title: string
        }
        Update: {
          applied_at?: string | null
          applied_by?: string | null
          assigned_at?: string | null
          assigned_to?: string | null
          created_at?: string
          description?: string
          evidence?: NonNullable<Json>
          id?: string
          insight_type?: string
          severity?: string
          title?: string
        }
        Relationships: []
      }
      win_loss_patterns: {
        Row: {
          avg_amount: number
          avg_cycle_days: number
          computed_at: string
          confidence: number
          frequency: number
          id: string
          label: string
          outcome: string | null
          pattern_type: string
          win_rate: number
        }
        ComputedFields: never
        Insert: {
          avg_amount?: number
          avg_cycle_days?: number
          computed_at?: string
          confidence?: number
          frequency?: number
          id?: string
          label: string
          outcome?: string | null
          pattern_type: string
          win_rate?: number
        }
        Update: {
          avg_amount?: number
          avg_cycle_days?: number
          computed_at?: string
          confidence?: number
          frequency?: number
          id?: string
          label?: string
          outcome?: string | null
          pattern_type?: string
          win_rate?: number
        }
        Relationships: []
      }
      win_probability_calibrations: {
        Row: {
          baseline_probability: number
          calculated_at: string
          calibrated_probability: number
          confidence: number
          historical_win_rate: number
          id: string
          sample_size: number
          scope: string
          scope_value: string | null
          stage: string
        }
        ComputedFields: never
        Insert: {
          baseline_probability?: number
          calculated_at?: string
          calibrated_probability?: number
          confidence?: number
          historical_win_rate?: number
          id?: string
          sample_size?: number
          scope: string
          scope_value?: string | null
          stage: string
        }
        Update: {
          baseline_probability?: number
          calculated_at?: string
          calibrated_probability?: number
          confidence?: number
          historical_win_rate?: number
          id?: string
          sample_size?: number
          scope?: string
          scope_value?: string | null
          stage?: string
        }
        Relationships: []
      }
      win_probability_deal_calibrations: {
        Row: {
          calibrated_probability: number
          calibration_delta: number | null
          computed_at: string
          confidence: string
          declared_probability: number
          flag: string
          historical_win_rate: number
          id: string
          owner_id: string | null
          sale_id: string
          sample_size: number
          segment: string
          stage: string
        }
        ComputedFields: never
        Insert: {
          calibrated_probability?: number
          calibration_delta?: never
          computed_at?: string
          confidence?: string
          declared_probability?: number
          flag?: string
          historical_win_rate?: number
          id?: string
          owner_id?: string | null
          sale_id: string
          sample_size?: number
          segment?: string
          stage: string
        }
        Update: {
          calibrated_probability?: number
          calibration_delta?: never
          computed_at?: string
          confidence?: string
          declared_probability?: number
          flag?: string
          historical_win_rate?: number
          id?: string
          owner_id?: string | null
          sale_id?: string
          sample_size?: number
          segment?: string
          stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "win_probability_deal_calibrations_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "win_probability_deal_calibrations_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      winloss_alert_settings: {
        Row: {
          consecutive_failures: number
          id: string
          max_attempts: number
          min_deliveries: number
          retry_rate_threshold: number
          singleton: boolean
          suppress_minutes: number
          updated_at: string
          updated_by: string | null
          window_minutes: number
        }
        ComputedFields: never
        Insert: {
          consecutive_failures?: number
          id?: string
          max_attempts?: number
          min_deliveries?: number
          retry_rate_threshold?: number
          singleton?: boolean
          suppress_minutes?: number
          updated_at?: string
          updated_by?: string | null
          window_minutes?: number
        }
        Update: {
          consecutive_failures?: number
          id?: string
          max_attempts?: number
          min_deliveries?: number
          retry_rate_threshold?: number
          singleton?: boolean
          suppress_minutes?: number
          updated_at?: string
          updated_by?: string | null
          window_minutes?: number
        }
        Relationships: []
      }
      winloss_webhook_alerts: {
        Row: {
          details: NonNullable<Json>
          fired_at: string
          id: string
          kind: string
          request_id: string | null
          subscription_id: string
          suppress_reason: string | null
          suppressed: boolean
        }
        ComputedFields: never
        Insert: {
          details?: NonNullable<Json>
          fired_at?: string
          id?: string
          kind: string
          request_id?: string | null
          subscription_id: string
          suppress_reason?: string | null
          suppressed?: boolean
        }
        Update: {
          details?: NonNullable<Json>
          fired_at?: string
          id?: string
          kind?: string
          request_id?: string | null
          subscription_id?: string
          suppress_reason?: string | null
          suppressed?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "winloss_webhook_alerts_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "winloss_webhook_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      winloss_webhook_dead_letters: {
        Row: {
          attempts: number
          created_at: string
          event: string
          id: string
          last_error: string | null
          last_replay_at: string | null
          last_replay_error: string | null
          last_replay_request_id: string | null
          last_replay_status: number | null
          last_status: number
          payload: NonNullable<Json>
          replay_count: number
          request_id: string | null
          status: string
          subscription_id: string
          total_latency_ms: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts: number
          created_at?: string
          event: string
          id?: string
          last_error?: string | null
          last_replay_at?: string | null
          last_replay_error?: string | null
          last_replay_request_id?: string | null
          last_replay_status?: number | null
          last_status: number
          payload: NonNullable<Json>
          replay_count?: number
          request_id?: string | null
          status?: string
          subscription_id: string
          total_latency_ms: number
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          event?: string
          id?: string
          last_error?: string | null
          last_replay_at?: string | null
          last_replay_error?: string | null
          last_replay_request_id?: string | null
          last_replay_status?: number | null
          last_status?: number
          payload?: NonNullable<Json>
          replay_count?: number
          request_id?: string | null
          status?: string
          subscription_id?: string
          total_latency_ms?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "winloss_webhook_dead_letters_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "winloss_webhook_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      winloss_webhook_deliveries: {
        Row: {
          attempt: number
          created_at: string
          duration_ms: number
          error_message: string | null
          event: string
          id: string
          payload: NonNullable<Json>
          request_id: string | null
          status: number
          subscription_id: string
          succeeded: boolean
        }
        ComputedFields: never
        Insert: {
          attempt: number
          created_at?: string
          duration_ms?: number
          error_message?: string | null
          event: string
          id?: string
          payload?: NonNullable<Json>
          request_id?: string | null
          status?: number
          subscription_id: string
          succeeded?: boolean
        }
        Update: {
          attempt?: number
          created_at?: string
          duration_ms?: number
          error_message?: string | null
          event?: string
          id?: string
          payload?: NonNullable<Json>
          request_id?: string | null
          status?: number
          subscription_id?: string
          succeeded?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "winloss_webhook_deliveries_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "winloss_webhook_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      winloss_webhook_dispatch_metrics: {
        Row: {
          active_subscriptions_count: number
          created_at: string
          event: string
          id: string
          matching_subscriptions_count: number
          metadata: NonNullable<Json>
          metric: string
          request_id: string | null
        }
        ComputedFields: never
        Insert: {
          active_subscriptions_count?: number
          created_at?: string
          event: string
          id?: string
          matching_subscriptions_count?: number
          metadata?: NonNullable<Json>
          metric: string
          request_id?: string | null
        }
        Update: {
          active_subscriptions_count?: number
          created_at?: string
          event?: string
          id?: string
          matching_subscriptions_count?: number
          metadata?: NonNullable<Json>
          metric?: string
          request_id?: string | null
        }
        Relationships: []
      }
      winloss_webhook_outbox: {
        Row: {
          attempts: number
          created_at: string
          delivered_at: string | null
          event: string
          id: string
          last_error: string | null
          next_attempt_at: string
          payload: NonNullable<Json>
          sale_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          event: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          payload: NonNullable<Json>
          sale_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          event?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          payload?: NonNullable<Json>
          sale_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "winloss_webhook_outbox_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "winloss_webhook_outbox_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      winloss_webhook_replay_audit: {
        Row: {
          actor_email: string | null
          actor_user_id: string
          attempts: number | null
          created_at: string
          dead_letter_id: string | null
          delivery_id: string | null
          error: string | null
          http_status: number
          id: string
          request_id: string
          source: string
          status_label: string
          succeeded: boolean
        }
        ComputedFields: never
        Insert: {
          actor_email?: string | null
          actor_user_id: string
          attempts?: number | null
          created_at?: string
          dead_letter_id?: string | null
          delivery_id?: string | null
          error?: string | null
          http_status?: number
          id?: string
          request_id: string
          source: string
          status_label: string
          succeeded: boolean
        }
        Update: {
          actor_email?: string | null
          actor_user_id?: string
          attempts?: number | null
          created_at?: string
          dead_letter_id?: string | null
          delivery_id?: string | null
          error?: string | null
          http_status?: number
          id?: string
          request_id?: string
          source?: string
          status_label?: string
          succeeded?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "winloss_webhook_replay_audit_dead_letter_id_fkey"
            columns: ["dead_letter_id"]
            isOneToOne: false
            referencedRelation: "winloss_webhook_dead_letters"
            referencedColumns: ["id"]
          },
        ]
      }
      winloss_webhook_replay_invocations: {
        Row: {
          actor_email: string | null
          actor_user_id: string
          created_at: string
          duration_ms: number | null
          failed_count: number
          id: string
          ids: string[]
          item_count: number
          request_id: string
          skipped_count: number
          source: string
          succeeded_count: number
        }
        ComputedFields: never
        Insert: {
          actor_email?: string | null
          actor_user_id: string
          created_at?: string
          duration_ms?: number | null
          failed_count?: number
          id?: string
          ids?: string[]
          item_count?: number
          request_id: string
          skipped_count?: number
          source: string
          succeeded_count?: number
        }
        Update: {
          actor_email?: string | null
          actor_user_id?: string
          created_at?: string
          duration_ms?: number | null
          failed_count?: number
          id?: string
          ids?: string[]
          item_count?: number
          request_id?: string
          skipped_count?: number
          source?: string
          succeeded_count?: number
        }
        Relationships: []
      }
      winloss_webhook_subscriptions: {
        Row: {
          active: boolean
          created_at: string
          created_by: string
          events: string[]
          id: string
          last_dispatch_at: string | null
          last_status: number | null
          rate_limit_per_minute: number
          rate_limit_window_seconds: number
          secret: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by: string
          events?: string[]
          id?: string
          last_dispatch_at?: string | null
          last_status?: number | null
          rate_limit_per_minute?: number
          rate_limit_window_seconds?: number
          secret?: string | null
          url: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string
          events?: string[]
          id?: string
          last_dispatch_at?: string | null
          last_status?: number | null
          rate_limit_per_minute?: number
          rate_limit_window_seconds?: number
          secret?: string | null
          url?: string
        }
        Relationships: []
      }
      workflow_executions: {
        Row: {
          duration_ms: number | null
          error_message: string | null
          finished_at: string | null
          id: string
          input_payload: Json | null
          started_at: string
          status: string
          step_log: NonNullable<Json>
          triggered_by: string | null
          workflow_id: string
        }
        ComputedFields: never
        Insert: {
          duration_ms?: number | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          input_payload?: Json | null
          started_at?: string
          status?: string
          step_log?: NonNullable<Json>
          triggered_by?: string | null
          workflow_id: string
        }
        Update: {
          duration_ms?: number | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          input_payload?: Json | null
          started_at?: string
          status?: string
          step_log?: NonNullable<Json>
          triggered_by?: string | null
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_executions_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_rules: {
        Row: {
          action_config: NonNullable<Json>
          action_type: string
          created_at: string
          description: string | null
          executions_count: number
          id: string
          is_active: boolean
          last_executed_at: string | null
          name: string
          salesperson_id: string | null
          trigger_config: NonNullable<Json>
          trigger_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_config?: NonNullable<Json>
          action_type?: string
          created_at?: string
          description?: string | null
          executions_count?: number
          id?: string
          is_active?: boolean
          last_executed_at?: string | null
          name: string
          salesperson_id?: string | null
          trigger_config?: NonNullable<Json>
          trigger_type?: string
          updated_at?: string
        }
        Update: {
          action_config?: NonNullable<Json>
          action_type?: string
          created_at?: string
          description?: string | null
          executions_count?: number
          id?: string
          is_active?: boolean
          last_executed_at?: string | null
          name?: string
          salesperson_id?: string | null
          trigger_config?: NonNullable<Json>
          trigger_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_rules_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_rules_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_rules_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_rules_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      workflows: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          edges: NonNullable<Json>
          execution_count: number
          id: string
          is_active: boolean
          last_executed_at: string | null
          name: string
          nodes: NonNullable<Json>
          trigger_config: NonNullable<Json>
          trigger_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          edges?: NonNullable<Json>
          execution_count?: number
          id?: string
          is_active?: boolean
          last_executed_at?: string | null
          name: string
          nodes?: NonNullable<Json>
          trigger_config?: NonNullable<Json>
          trigger_type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          edges?: NonNullable<Json>
          execution_count?: number
          id?: string
          is_active?: boolean
          last_executed_at?: string | null
          name?: string
          nodes?: NonNullable<Json>
          trigger_config?: NonNullable<Json>
          trigger_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      xp_adjustments: {
        Row: {
          adjusted_by: string
          amount: number
          created_at: string
          id: string
          reason: string
          related_assignment_id: string | null
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          adjusted_by: string
          amount: number
          created_at?: string
          id?: string
          reason: string
          related_assignment_id?: string | null
          source?: string
          user_id: string
        }
        Update: {
          adjusted_by?: string
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          related_assignment_id?: string | null
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "xp_adjustments_related_assignment_id_fkey"
            columns: ["related_assignment_id"]
            isOneToOne: false
            referencedRelation: "task_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      xp_history: {
        Row: {
          created_at: string
          description: string | null
          id: string
          salesperson_id: string
          source_id: string | null
          source_type: string
          xp_amount: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          salesperson_id: string
          source_id?: string | null
          source_type: string
          xp_amount: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          salesperson_id?: string
          source_id?: string | null
          source_type?: string
          xp_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "xp_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "xp_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "xp_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "xp_history_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      activities_active: {
        Row: {
          activity_type: Database["public"]["Enums"]["activity_type"] | null
          client_id: string | null
          contact_name: string | null
          created_at: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          duration_minutes: number | null
          id: string | null
          lead_status: string | null
          mql_qualified_at: string | null
          notes: string | null
          outcome: Database["public"]["Enums"]["activity_outcome"] | null
          qualification_score: number | null
          sale_id: string | null
          salesperson_id: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type?: Database["public"]["Enums"]["activity_type"] | null
          client_id?: string | null
          contact_name?: string | null
          created_at?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          duration_minutes?: number | null
          id?: string | null
          lead_status?: string | null
          mql_qualified_at?: string | null
          notes?: string | null
          outcome?: Database["public"]["Enums"]["activity_outcome"] | null
          qualification_score?: number | null
          sale_id?: string | null
          salesperson_id?: string | null
        }
        Update: {
          activity_type?: Database["public"]["Enums"]["activity_type"] | null
          client_id?: string | null
          contact_name?: string | null
          created_at?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          duration_minutes?: number | null
          id?: string | null
          lead_status?: string | null
          mql_qualified_at?: string | null
          notes?: string | null
          outcome?: Database["public"]["Enums"]["activity_outcome"] | null
          qualification_score?: number | null
          sale_id?: string | null
          salesperson_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      bi_abc_janelas: {
        Row: {
          ancora: string | null
          janela: string | null
          receita: number | null
          rotulo: string | null
          ultima_venda: string | null
          vendas: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      bi_abc_vendas: {
        Row: {
          eixo: string | null
          receita: number | null
          rotulo: string | null
          ultima_venda: string | null
          vendas: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      call_sentiment_summary: {
        Row: {
          avg_score: number | null
          avg_score_client: number | null
          avg_score_salesperson: number | null
          negative_count: number | null
          positive_count: number | null
          recording_id: string | null
          segments_count: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "call_sentiment_timeline_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      client_purchase_seasonality: {
        Row: {
          avg_revenue: number | null
          client_id: string | null
          client_name: string | null
          day_of_week: number | null
          deal_count: number | null
          month_of_year: number | null
          total_revenue: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      clients_active: {
        Row: {
          activated_at: string | null
          company: string | null
          created_at: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          email_verified: boolean | null
          id: string | null
          is_activated: boolean | null
          last_enrichment_id: string | null
          last_interaction_at: string | null
          lat: number | null
          lead_source: string | null
          lng: number | null
          name: string | null
          phone: string | null
          phone_verified: boolean | null
          ramo_atividade: string | null
          total_value: number | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          company?: string | null
          created_at?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          email_verified?: boolean | null
          id?: string | null
          is_activated?: boolean | null
          last_enrichment_id?: string | null
          last_interaction_at?: string | null
          lat?: number | null
          lead_source?: string | null
          lng?: number | null
          name?: string | null
          phone?: string | null
          phone_verified?: boolean | null
          ramo_atividade?: string | null
          total_value?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          activated_at?: string | null
          company?: string | null
          created_at?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          email_verified?: boolean | null
          id?: string | null
          is_activated?: boolean | null
          last_enrichment_id?: string | null
          last_interaction_at?: string | null
          lat?: number | null
          lead_source?: string | null
          lng?: number | null
          name?: string | null
          phone?: string | null
          phone_verified?: boolean | null
          ramo_atividade?: string | null
          total_value?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      coaching_impact_metrics: {
        Row: {
          coach_id: string | null
          completed_at: string | null
          delta_conversion: number | null
          delta_overall: number | null
          delta_ticket: number | null
          focus_skills: string[] | null
          outcome_rating: number | null
          post_avg_overall: number | null
          post_conversion: number | null
          post_ticket: number | null
          pre_avg_overall: number | null
          pre_conversion: number | null
          pre_ticket: number | null
          salesperson_id: string | null
          session_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "coaching_sessions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_sessions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_sessions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_sessions_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      competitive_ranking: {
        Row: {
          avatar_url: string | null
          deals_count: number | null
          id: string | null
          leads_count: number | null
          name: string | null
          rank: number | null
          role: Database["public"]["Enums"]["salesperson_role"] | null
          total_sales: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      contact_best_send_window: {
        Row: {
          clicks: number | null
          contact_id: string | null
          contact_type: string | null
          day_of_week: number | null
          hour_of_day: number | null
          opens: number | null
          rank: number | null
          replies: number | null
          score: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      conversation_insights_summary: {
        Row: {
          avg_buying_signals: number | null
          avg_objections: number | null
          avg_risk_signals: number | null
          last_analysis_at: string | null
          mixed_count: number | null
          negative_count: number | null
          neutral_count: number | null
          positive_count: number | null
          total_analyses: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      engagement_score_leaderboard: {
        Row: {
          contact_id: string | null
          contact_name: string | null
          contact_type: string | null
          id: string | null
          last_signal_at: string | null
          owner_salesperson_id: string | null
          score: number | null
          tier: string | null
          total_clicks: number | null
          total_opens: number | null
          total_replies: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          contact_name?: never
          contact_type?: string | null
          id?: string | null
          last_signal_at?: string | null
          owner_salesperson_id?: never
          score?: number | null
          tier?: string | null
          total_clicks?: number | null
          total_opens?: number | null
          total_replies?: number | null
          updated_at?: string | null
        }
        Update: {
          contact_id?: string | null
          contact_name?: never
          contact_type?: string | null
          id?: string | null
          last_signal_at?: string | null
          owner_salesperson_id?: never
          score?: number | null
          tier?: string | null
          total_clicks?: number | null
          total_opens?: number | null
          total_replies?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      evento_fila_motivos: {
        Row: {
          destino: string | null
          mais_antiga: string | null
          motivo: string | null
          quantidade: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      evento_fila_saude: {
        Row: {
          ativo: boolean | null
          com_erro: number | null
          destino: string | null
          idade_minutos: number | null
          mortos: number | null
          pendentes: number | null
          sem_destino: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      evento_inbox_sem_tratador: {
        Row: {
          mais_antigo: string | null
          mais_recente: string | null
          origem: string | null
          quantidade: number | null
          tipo: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      evento_rota_entrada: {
        Row: {
          origem: string | null
          testes_recebidos: number | null
          ultimo_teste_recebido_em: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      evento_rota_saude: {
        Row: {
          ativo: boolean | null
          destino: string | null
          situacao: string | null
          ultima_entrega_real_em: string | null
          ultimo_teste_em: string | null
          ultimo_teste_entregue_em: string | null
          ultimo_teste_erro: string | null
          ultimo_teste_status: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      follow_up_audit_view: {
        Row: {
          action_type: string | null
          created_at: string | null
          details: Json | null
          id: string | null
          lead_name: string | null
          retry_count: number | null
          sale_id: string | null
          status: string | null
          user_id: string | null
          user_name: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "follow_up_audit_logs_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_up_audit_logs_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      latest_briefing_view: {
        Row: {
          briefing_date: string | null
          created_at: string | null
          created_by: string | null
          generated_by: string | null
          headline: string | null
          id: string | null
          key_risks: Json | null
          key_wins: Json | null
          narrative: string | null
          pulse_score: number | null
          recommended_actions: Json | null
        }
        ComputedFields: never
        Relationships: []
      }
      mv_competitive_ranking: {
        Row: {
          avatar_url: string | null
          deals_count: number | null
          id: string | null
          leads_count: number | null
          name: string | null
          rank: number | null
          role: Database["public"]["Enums"]["salesperson_role"] | null
          total_sales: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      race_leaderboard_view: {
        Row: {
          activities_count: number | null
          avatar_url: string | null
          car_id: string | null
          car_number: number | null
          car_style: string | null
          conversations_count: number | null
          deals_count: number | null
          new_clients_count: number | null
          nickname: string | null
          primary_color: string | null
          progress: number | null
          role_type: string | null
          salesperson_id: string | null
          salesperson_name: string | null
          score: number | null
          season_id: string | null
          secondary_color: string | null
          total_sales: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "race_cars_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_cars_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_cars_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_cars_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      race_rivalries_view: {
        Row: {
          last_swap_at: string | null
          rival_a: string | null
          rival_b: string | null
          season_id: string | null
          swap_count: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "race_events_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_leaderboard_view"
            referencedColumns: ["season_id"]
          },
          {
            foreignKeyName: "race_events_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_events_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "race_spectator_view"
            referencedColumns: ["season_id"]
          },
        ]
      }
      race_spectator_view: {
        Row: {
          avatar_url: string | null
          car_id: string | null
          car_number: number | null
          car_style: string | null
          deals_count: number | null
          nickname: string | null
          primary_color: string | null
          progress: number | null
          role_type: string | null
          salesperson_id: string | null
          salesperson_name: string | null
          score: number | null
          season_id: string | null
          secondary_color: string | null
          total_sales: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "race_cars_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_cars_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_cars_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_cars_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: true
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      revenue_forecast_view: {
        Row: {
          avg_cycle_days: number | null
          best_case_amount: number | null
          commit_amount: number | null
          monthly_goal: number | null
          open_deals_count: number | null
          optimistic_30d: number | null
          pessimistic_30d: number | null
          pipeline_amount: number | null
          realistic_30d: number | null
          salesperson_id: string | null
          total_open_pipeline: number | null
          weighted_forecast: number | null
          won_amount_90d: number | null
          won_count_90d: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      sales_with_markup: {
        Row: {
          amount: number | null
          client_id: string | null
          client_name: string | null
          closer_id: string | null
          cost_source: string | null
          cost_synced_at: string | null
          created_at: string | null
          id: string | null
          margin_amount: number | null
          markup_pct: number | null
          product_id: string | null
          product_name: string | null
          salesperson_id: string | null
          sdr_id: string | null
          sku: string | null
          status: string | null
          total_cost: number | null
          unit_cost: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          client_id?: string | null
          client_name?: string | null
          closer_id?: string | null
          cost_source?: string | null
          cost_synced_at?: string | null
          created_at?: string | null
          id?: string | null
          margin_amount?: never
          markup_pct?: number | null
          product_id?: string | null
          product_name?: string | null
          salesperson_id?: string | null
          sdr_id?: string | null
          sku?: string | null
          status?: string | null
          total_cost?: never
          unit_cost?: never
          updated_at?: string | null
        }
        Update: {
          amount?: number | null
          client_id?: string | null
          client_name?: string | null
          closer_id?: string | null
          cost_source?: string | null
          cost_synced_at?: string | null
          created_at?: string | null
          id?: string | null
          margin_amount?: never
          markup_pct?: number | null
          product_id?: string | null
          product_name?: string | null
          salesperson_id?: string | null
          sdr_id?: string | null
          sku?: string | null
          status?: string | null
          total_cost?: never
          unit_cost?: never
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "sales_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_active_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      salespeople_public: {
        Row: {
          avatar_url: string | null
          id: string | null
          is_active: boolean | null
          name: string | null
          role: Database["public"]["Enums"]["salesperson_role"] | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          role?: Database["public"]["Enums"]["salesperson_role"] | null
        }
        Update: {
          avatar_url?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          role?: Database["public"]["Enums"]["salesperson_role"] | null
        }
        Relationships: []
      }
      sequence_variant_performance: {
        Row: {
          label: string | null
          replied: number | null
          reply_rate: number | null
          sent: number | null
          step_id: string | null
          variant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "sequence_step_variants_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "sequence_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks_active: {
        Row: {
          client_id: string | null
          completed_at: string | null
          created_at: string | null
          deleted_at: string | null
          description: string | null
          due_date: string | null
          due_time: string | null
          id: string | null
          priority: Database["public"]["Enums"]["task_priority"] | null
          sale_id: string | null
          salesperson_id: string | null
          source_insight_id: string | null
          status: Database["public"]["Enums"]["task_status"] | null
          task_type: Database["public"]["Enums"]["task_type"] | null
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          deleted_at?: string | null
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          id?: string | null
          priority?: Database["public"]["Enums"]["task_priority"] | null
          sale_id?: string | null
          salesperson_id?: string | null
          source_insight_id?: string | null
          status?: Database["public"]["Enums"]["task_status"] | null
          task_type?: Database["public"]["Enums"]["task_type"] | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          client_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          deleted_at?: string | null
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          id?: string | null
          priority?: Database["public"]["Enums"]["task_priority"] | null
          sale_id?: string | null
          salesperson_id?: string | null
          source_insight_id?: string | null
          status?: Database["public"]["Enums"]["task_status"] | null
          task_type?: Database["public"]["Enums"]["task_type"] | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_source_insight_id_fkey"
            columns: ["source_insight_id"]
            isOneToOne: false
            referencedRelation: "win_loss_insights"
            referencedColumns: ["id"]
          },
        ]
      }
      v_active_activities: {
        Row: {
          activity_type: Database["public"]["Enums"]["activity_type"] | null
          client_id: string | null
          contact_name: string | null
          created_at: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          duration_minutes: number | null
          id: string | null
          lead_status: string | null
          mql_qualified_at: string | null
          notes: string | null
          outcome: Database["public"]["Enums"]["activity_outcome"] | null
          qualification_score: number | null
          sale_id: string | null
          salesperson_id: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type?: Database["public"]["Enums"]["activity_type"] | null
          client_id?: string | null
          contact_name?: string | null
          created_at?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          duration_minutes?: number | null
          id?: string | null
          lead_status?: string | null
          mql_qualified_at?: string | null
          notes?: string | null
          outcome?: Database["public"]["Enums"]["activity_outcome"] | null
          qualification_score?: number | null
          sale_id?: string | null
          salesperson_id?: string | null
        }
        Update: {
          activity_type?: Database["public"]["Enums"]["activity_type"] | null
          client_id?: string | null
          contact_name?: string | null
          created_at?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          duration_minutes?: number | null
          id?: string | null
          lead_status?: string | null
          mql_qualified_at?: string | null
          notes?: string | null
          outcome?: Database["public"]["Enums"]["activity_outcome"] | null
          qualification_score?: number | null
          sale_id?: string | null
          salesperson_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      v_active_clients: {
        Row: {
          activated_at: string | null
          company: string | null
          created_at: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          email_verified: boolean | null
          id: string | null
          is_activated: boolean | null
          last_enrichment_id: string | null
          last_interaction_at: string | null
          lat: number | null
          lead_source: string | null
          lng: number | null
          name: string | null
          phone: string | null
          phone_verified: boolean | null
          ramo_atividade: string | null
          total_value: number | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          company?: string | null
          created_at?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          email_verified?: boolean | null
          id?: string | null
          is_activated?: boolean | null
          last_enrichment_id?: string | null
          last_interaction_at?: string | null
          lat?: number | null
          lead_source?: string | null
          lng?: number | null
          name?: string | null
          phone?: string | null
          phone_verified?: boolean | null
          ramo_atividade?: string | null
          total_value?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          activated_at?: string | null
          company?: string | null
          created_at?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          email_verified?: boolean | null
          id?: string | null
          is_activated?: boolean | null
          last_enrichment_id?: string | null
          last_interaction_at?: string | null
          lat?: number | null
          lead_source?: string | null
          lng?: number | null
          name?: string | null
          phone?: string | null
          phone_verified?: boolean | null
          ramo_atividade?: string | null
          total_value?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      v_active_products: {
        Row: {
          category: string | null
          cost_synced_at: string | null
          created_at: string | null
          default_cost: number | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          id: string | null
          min_stock_level: number | null
          name: string | null
          price: number | null
          rating: number | null
          sales_count: number | null
          sku: string | null
          status: string | null
          stock_quantity: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          cost_synced_at?: string | null
          created_at?: string | null
          default_cost?: number | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          id?: string | null
          min_stock_level?: number | null
          name?: string | null
          price?: number | null
          rating?: number | null
          sales_count?: number | null
          sku?: string | null
          status?: string | null
          stock_quantity?: number | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          cost_synced_at?: string | null
          created_at?: string | null
          default_cost?: number | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          id?: string | null
          min_stock_level?: number | null
          name?: string | null
          price?: number | null
          rating?: number | null
          sales_count?: number | null
          sku?: string | null
          status?: string | null
          stock_quantity?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      v_active_suppliers: {
        Row: {
          address: string | null
          category: string | null
          city: string | null
          cnpj: string | null
          contact_name: string | null
          country: string | null
          created_at: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          id: string | null
          is_active: boolean | null
          lead_time_days: number | null
          name: string | null
          notes: string | null
          payment_terms: string | null
          phone: string | null
          reliability_score: number | null
          state: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category?: string | null
          city?: string | null
          cnpj?: string | null
          contact_name?: string | null
          country?: string | null
          created_at?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          id?: string | null
          is_active?: boolean | null
          lead_time_days?: number | null
          name?: string | null
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          reliability_score?: number | null
          state?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          category?: string | null
          city?: string | null
          cnpj?: string | null
          contact_name?: string | null
          country?: string | null
          created_at?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          id?: string | null
          is_active?: boolean | null
          lead_time_days?: number | null
          name?: string | null
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          reliability_score?: number | null
          state?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      v_active_teams: {
        Row: {
          created_at: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string | null
          inactivity_days: number | null
          is_active: boolean | null
          name: string | null
          sdr_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string | null
          inactivity_days?: number | null
          is_active?: boolean | null
          name?: string | null
          sdr_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string | null
          inactivity_days?: number | null
          is_active?: boolean | null
          name?: string | null
          sdr_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teams_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      v_deleted_clients: {
        Row: {
          activated_at: string | null
          company: string | null
          created_at: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          deleted_by_email: string | null
          email: string | null
          email_verified: boolean | null
          id: string | null
          is_activated: boolean | null
          last_enrichment_id: string | null
          last_interaction_at: string | null
          lat: number | null
          lead_source: string | null
          lng: number | null
          name: string | null
          phone: string | null
          phone_verified: boolean | null
          ramo_atividade: string | null
          total_value: number | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_pipeline_coverage_summary: {
        Row: {
          avg_ratio: number | null
          calculated_at: string | null
          health: string | null
          owner_id: string | null
          owner_key: string | null
          period_end: string | null
          period_start: string | null
          total_quota: number | null
          total_weighted: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_platform_slo: {
        Row: {
          circuit_events_total: number | null
          circuit_stability_ratio: number | null
          circuit_stability_target: number | null
          circuits_opened: number | null
          critical_error_count: number | null
          day: string | null
          error_free_ratio: number | null
          error_free_target: number | null
          total_log_count: number | null
          v4_callback_failed: number | null
          v4_callback_ok: number | null
          v4_callback_success_ratio: number | null
          v4_callback_success_target: number | null
          webhook_failed: number | null
          webhook_sent_ok: number | null
          webhook_success_ratio: number | null
          webhook_success_target: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_platform_wal_health: {
        Row: {
          active_slots: number | null
          db_size: string | null
          inactive_slots: number | null
          long_running_tx_count: number | null
          max_slot_lag_bytes: string | null
          oldest_tx_age_seconds: number | null
          wal_dir_size: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_quote_conversion_history: {
        Row: {
          actor_user_id: string | null
          audit_id: string | null
          error_code: string | null
          error_message: string | null
          idempotent: boolean | null
          latency_ms: number | null
          new_status: string | null
          occurred_at: string | null
          order_id: string | null
          order_number: string | null
          previous_status: string | null
          quote_client: string | null
          quote_id: string | null
          quote_title: string | null
          request_id: string | null
          reused_order: boolean | null
          sale_id: string | null
          success: boolean | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "quote_conversion_audit_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_conversion_audit_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "vw_pedidos_reais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_conversion_audit_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_conversion_audit_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_conversion_audit_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales_with_markup"
            referencedColumns: ["id"]
          },
        ]
      }
      v_quote_conversion_metrics_daily: {
        Row: {
          attempts: number | null
          day: string | null
          failures: number | null
          idempotent_hits: number | null
          latency_max_ms: number | null
          latency_p50_ms: number | null
          latency_p95_ms: number | null
          reused_orders: number | null
          success_rate_pct: number | null
          successes: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_quote_to_sale_invariants: {
        Row: {
          all_ok: boolean | null
          checked_at: string | null
          duplicate_order_numbers: number | null
          max_orc_suffix: number | null
          orders_conversion_seq_last: number | null
          orphan_sales: number | null
          quotes_with_multiple_orders: number | null
          sequence_gap: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_rate_limit_blocked_sellers: {
        Row: {
          blocked_until: string | null
          created_at: string | null
          endpoint: string | null
          identifier: string | null
          identifier_type: string | null
          request_count: number | null
          seconds_until_unblock: number | null
          window_start: string | null
        }
        ComputedFields: never
        Insert: {
          blocked_until?: string | null
          created_at?: string | null
          endpoint?: string | null
          identifier?: string | null
          identifier_type?: string | null
          request_count?: number | null
          seconds_until_unblock?: never
          window_start?: string | null
        }
        Update: {
          blocked_until?: string | null
          created_at?: string | null
          endpoint?: string | null
          identifier?: string | null
          identifier_type?: string | null
          request_count?: number | null
          seconds_until_unblock?: never
          window_start?: string | null
        }
        Relationships: []
      }
      v_security_definer_exposure: {
        Row: {
          anon_can_execute: boolean | null
          args: string | null
          authenticated_can_execute: boolean | null
          function_name: unknown
          has_search_path: boolean | null
          schema_name: unknown
          service_role_can_execute: boolean | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_web_vitals_p75: {
        Row: {
          budget_p75: number | null
          day: string | null
          device_type: string | null
          metric_name: string | null
          p50: number | null
          p75: number | null
          p95: number | null
          route: string | null
          samples: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_pedidos_reais: {
        Row: {
          cancellation_reason: string | null
          client_id: string | null
          created_at: string | null
          credit_decided_at: string | null
          credit_limit_approved: number | null
          credit_max_installments: number | null
          credit_notes: string | null
          credit_status: string | null
          data_evento: string | null
          eh_teste: boolean | null
          id: string | null
          inicio_contagem: string | null
          metadata: Json | null
          notes: string | null
          order_number: string | null
          prazo_avaliacao_id: string | null
          prazo_prometido: string | null
          prioridade_producao: string | null
          quote_id: string | null
          salesperson_id: string | null
          shipping: number | null
          singu_contato_id: string | null
          singu_empresa_id: string | null
          status: string | null
          subtotal: number | null
          total: number | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cancellation_reason?: string | null
          client_id?: string | null
          created_at?: string | null
          credit_decided_at?: string | null
          credit_limit_approved?: number | null
          credit_max_installments?: number | null
          credit_notes?: string | null
          credit_status?: string | null
          data_evento?: string | null
          eh_teste?: boolean | null
          id?: string | null
          inicio_contagem?: string | null
          metadata?: Json | null
          notes?: string | null
          order_number?: string | null
          prazo_avaliacao_id?: string | null
          prazo_prometido?: string | null
          prioridade_producao?: string | null
          quote_id?: string | null
          salesperson_id?: string | null
          shipping?: number | null
          singu_contato_id?: string | null
          singu_empresa_id?: string | null
          status?: string | null
          subtotal?: number | null
          total?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          cancellation_reason?: string | null
          client_id?: string | null
          created_at?: string | null
          credit_decided_at?: string | null
          credit_limit_approved?: number | null
          credit_max_installments?: number | null
          credit_notes?: string | null
          credit_status?: string | null
          data_evento?: string | null
          eh_teste?: boolean | null
          id?: string | null
          inicio_contagem?: string | null
          metadata?: Json | null
          notes?: string | null
          order_number?: string | null
          prazo_avaliacao_id?: string | null
          prazo_prometido?: string | null
          prioridade_producao?: string | null
          quote_id?: string | null
          salesperson_id?: string | null
          shipping?: number | null
          singu_contato_id?: string | null
          singu_empresa_id?: string | null
          status?: string | null
          subtotal?: number | null
          total?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "client_purchase_seasonality"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_deleted_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_prazo_avaliacao_id_fkey"
            columns: ["prazo_avaliacao_id"]
            isOneToOne: false
            referencedRelation: "comercial_politica_avaliacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "mv_competitive_ranking"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "salespeople_public"
            referencedColumns: ["id"]
          },
        ]
      }
      web_vitals_p75_last7d: {
        Row: {
          avg_value: number | null
          metric: string | null
          p75: number | null
          p95: number | null
          poor_ratio: number | null
          route: string | null
          samples: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      add_league_weekly_xp: {
        Args: { p_salesperson_id: string; p_xp: number }
        Returns: boolean
      }
      add_salesperson_xp: {
        Args: {
          p_salesperson_id: string
          p_source?: string
          p_xp_amount: number
        }
        Returns: boolean
      }
      admin_capture_rollback_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      admin_edge_cron_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          function_name: string
          jobid: number
          jobname: string
          last_return_code: number
          last_run_at: string
          last_status: string
          run_count: number
          schedule: string
        }[]
      }
      admin_get_cron_job_stats: {
        Args: { _limit?: number }
        Returns: {
          duration_ms: number
          end_time: string
          jobid: number
          jobname: string
          return_message: string
          start_time: string
          status: string
        }[]
      }
      admin_get_rollback_rate_series: {
        Args: { _hours?: number }
        Returns: {
          captured_at: string
          commits_per_min: number
          deadlocks: number
          rollback_ratio_pct: number
          rollbacks_per_min: number
          xact_commit: number
          xact_rollback: number
        }[]
      }
      admin_marca_de_teste_clientes: {
        Args: never
        Returns: {
          client_id: string
          cnpj: string
          comissoes: number
          continuam_de_teste: number
          criado_em: string
          email: string
          empresa: string
          nome: string
          orcamentos: number
          pedidos: number
          valor_comissoes: number
          vendas: number
          vendas_sem_comissao: number
        }[]
      }
      admin_marca_de_teste_definir: {
        Args: { p_client_id: string; p_de_teste: boolean; p_motivo: string }
        Returns: Json
      }
      admin_marca_de_teste_historico: {
        Args: never
        Returns: {
          client_id: string
          de_teste: boolean
          efeito: Json
          feito_em: string
          feito_por: string
          id: string
          motivo: string
          nome: string
          pode_devolver: boolean
        }[]
      }
      admin_reset_query_stats: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      admin_settle_performance_bets: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_top_queries: {
        Args: { _limit?: number }
        Returns: {
          calls: number
          hit_ratio: number
          max_exec_ms: number
          mean_exec_ms: number
          query: string
          rows_returned: number
          total_exec_ms: number
        }[]
      }
      alteracao_pedido_aprovador_definir: {
        Args: { p_area: string; p_ativo: boolean; p_email: string }
        Returns: undefined
      }
      alteracao_pedido_aprovadores: {
        Args: Record<PropertyKey, never>
        Returns: {
          area: string
          email: string
          nome: string
          user_id: string
        }[]
      }
      alteracao_pedido_cancelar: { Args: { p_id: string }; Returns: undefined }
      alteracao_pedido_confirmar_cliente: {
        Args: { p_id: string; p_prova_id: string }
        Returns: undefined
      }
      alteracao_pedido_decidir: {
        Args: {
          p_aprovar: boolean
          p_area: string
          p_id: string
          p_observacao?: string
        }
        Returns: string
      }
      alteracao_pedido_listar: {
        Args: { p_order_id?: string }
        Returns: {
          aprovada_em: string
          areas_para_decidir: string[]
          atrasada: boolean
          cliente: string
          decisoes: Json
          encerrada_em: string
          id: string
          itens: Json
          motivo: string
          numero: string
          order_id: string
          outras_mudancas: string
          pedi_eu: boolean
          posso_cancelar: boolean
          posso_confirmar: boolean
          prazo_anterior: string
          prazo_em: string
          prazo_novo: string
          quote_id: string
          solicitado_em: string
          status: string
          valor_anterior: number
          valor_novo: number
          vendedor: string
        }[]
      }
      alteracao_pedido_solicitar: {
        Args: {
          p_itens: Json
          p_motivo: string
          p_order_id: string
          p_outras_mudancas?: string
          p_prazo_novo?: string
        }
        Returns: string
      }
      anonymize_data_subject: {
        Args: {
          p_ip?: string
          p_phone?: string
          p_request_id?: string
          p_subject_email?: string
          p_subject_id?: string
        }
        Returns: Json
      }
      anonymize_jsonb_pii: {
        Args: {
          p_dry_run?: boolean
          p_ip?: string
          p_phone?: string
          p_subject_email?: string
          p_subject_id?: string
        }
        Returns: Json
      }
      aplicar_decisao_credito: {
        Args: {
          p_decisao: string
          p_limite?: number
          p_modo_fiscal?: string
          p_modo_fiscal_versao?: number
          p_motivo_recusa?: string
          p_order_id: string
          p_parcelas?: number
          p_parecer?: string
          p_sinal_percentual?: number
          p_sinal_valor?: number
        }
        Returns: Json
      }
      aplicar_modo_fiscal: {
        Args: {
          p_modo_fiscal: string
          p_motivo: string
          p_order_id: string
          p_versao: number
        }
        Returns: Json
      }
      append_agent_step: {
        Args: {
          _executed_by?: string
          _run_id: string
          _status?: string
          _tool_input: Json
          _tool_name: string
          _tool_output: Json
        }
        Returns: undefined
      }
      approval_request_criar: {
        Args: {
          p_deal_id?: string
          p_deal_name?: string
          p_discount_percentage?: number
          p_justification?: string
          p_original_value?: number
          p_requested_value: number
          p_workflow_id: string
        }
        Returns: {
          abaixo_de_2x_custo: boolean | null
          alcada_origem: string | null
          alcada_percentual: number | null
          created_at: string
          current_level: number
          custo_total: number | null
          deal_id: string | null
          deal_name: string | null
          discount_percentage: number | null
          expires_at: string | null
          id: string
          justification: string | null
          margem_percentual: number | null
          margem_valor: number | null
          original_value: number | null
          percentual_concedido: number | null
          percentual_pedido: number | null
          quote_id: string | null
          requested_value: number
          requester_id: string
          resolved_at: string | null
          status: string
          updated_at: string
          workflow_id: string
        }
        SetofOptions: {
          from: "*"
          to: "approval_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      approve_agent_run: { Args: { _run_id: string }; Returns: undefined }
      archive_old_activities: { Args: { p_days_old?: number }; Returns: number }
      arquivar_cadencia: {
        Args: { _cadence_id: string; _motivo?: string }
        Returns: Json
      }
      arquivar_passo_cadencia: {
        Args: { _motivo?: string; _step_id: string }
        Returns: Json
      }
      assign_cadence_variant: { Args: { _ab_test_id: string }; Returns: string }
      assign_task_to_squad: {
        Args: {
          _catalog_id: string
          _due_date?: string
          _recurrence?: string
          _squad_id: string
        }
        Returns: number
      }
      audit_scrub: { Args: { p_data: Json }; Returns: Json }
      auto_assign_lead: {
        Args: { _sale_id: string }
        Returns: {
          assigned_to: string
          rule_id: string
          strategy: string
        }[]
      }
      auto_pause_enrollment: {
        Args: { _enrollment_id: string; _reason: string }
        Returns: undefined
      }
      auto_promote_sequence_winners: {
        Args: { _sequence_id: string }
        Returns: {
          promoted_label: string
          step_id: string
        }[]
      }
      award_bonus_if_eligible: {
        Args: {
          _bonus_id: string
          _bonus_kind: string
          _computed_amount: number
        }
        Returns: string
      }
      award_sale_xp: { Args: { p_sale_id: string }; Returns: Json }
      award_salesperson_xp: {
        Args: {
          p_description: string
          p_salesperson_id: string
          p_source_id: string
          p_source_type: string
          p_xp_amount: number
        }
        Returns: Json
      }
      backfill_orders_conversion_seq: {
        Args: Record<PropertyKey, never>
        Returns: {
          legacy_max: number
          new_value: number
          previous_value: number
        }[]
      }
      bi_atividades_por_dia: {
        Args: { p_ate: string; p_desde: string; p_salesperson_id?: string }
        Returns: {
          calls: number
          dia: string
          emails: number
          meetings: number
          total: number
        }[]
      }
      bi_atividades_por_vendedor: {
        Args: { p_ate: string; p_desde: string }
        Returns: {
          calls: number
          connected: number
          emails: number
          linkedin: number
          meetings: number
          no_answer: number
          not_interested: number
          qualified: number
          salesperson_id: string
          scheduled: number
          total: number
          whatsapp: number
        }[]
      }
      bi_benchmark_do_ramo: {
        Args: {
          p_cliente: string
          p_days?: number
          p_minimo?: number
          p_ramo: string
        }
        Returns: {
          escopo: string
          industry_avg: number
          metric_name: string
          unit: string
        }[]
      }
      bi_compras_por_fornecedor: {
        Args: { p_limit?: number }
        Returns: {
          fornecedor: string
          itens: number
          produtos: number
          receita: number
        }[]
      }
      bi_empresas_do_ramo: {
        Args: { p_cliente?: string; p_ramo: string }
        Returns: number
      }
      bi_sazonalidade_do_ramo: {
        Args: { p_cliente?: string; p_months?: number; p_ramo: string }
        Returns: {
          avg_quotes_per_company: number
          avg_revenue_per_company: number
          companies_active: number
          month: number
          year: number
        }[]
      }
      bi_top_clientes_do_periodo: {
        Args: { p_ate: string; p_desde: string; p_limit?: number }
        Returns: {
          empresa: string
          pedidos: number
          receita: number
          rotulo: string
          tipo: string
        }[]
      }
      bi_top_produtos_do_ramo: {
        Args: {
          p_cliente?: string
          p_days?: number
          p_limit?: number
          p_ramo: string
        }
        Returns: {
          growth_rate: number
          product_id: string
          product_name: string
          total_sales: number
        }[]
      }
      bi_vendas_ganhas_por_cliente: {
        Args: { p_ate?: string; p_desde?: string; p_statuses?: string[] }
        Returns: {
          cliente: string
          compras: number
          valor: number
          vendedor_id: string
        }[]
      }
      bi_vendas_por_periodo: {
        Args: { p_desde: string }
        Returns: {
          dia: string
          mes: string
          receita: number
          semana: string
          vendas: number
        }[]
      }
      bi_vendas_por_status: {
        Args: {
          p_ate?: string
          p_desde?: string
          p_salesperson_ids?: string[]
          p_statuses?: string[]
        }
        Returns: {
          deals: number
          status: string
          valor: number
          vendedor_id: string
        }[]
      }
      bulk_approve_assignments: {
        Args: { _ids: string[]; _xp_overrides?: Json }
        Returns: number
      }
      bulk_recompute_engagement: {
        Args: { _owner_id?: string }
        Returns: number
      }
      bulk_transition_sale_status: {
        Args: { p_new_status: string; p_sale_ids: string[] }
        Returns: Record<string, unknown>
      }
      bulk_update_deal_stages: {
        Args: { p_deal_ids: string[]; p_new_stage: string }
        Returns: number
      }
      cadencia_e_de_teste: {
        Args: { p_quote_id: string; p_sale_id: string }
        Returns: boolean
      }
      cadencia_motivo_de_parada: {
        Args: { _prospect_cadence_id: string }
        Returns: string
      }
      cadencia_parar_por_motivo: {
        Args: { _motivo: string; _prospect_cadence_id: string }
        Returns: undefined
      }
      cadencia_reagendar_tentativa: {
        Args: { p_outcome: string; p_task_id: string }
        Returns: Json
      }
      cadencias_ativas_para_gifts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      calculate_account_score: {
        Args: { p_account_id: string }
        Returns: number
      }
      calculate_asset_efficiency: {
        Args: { _asset_id: string }
        Returns: {
          deals_influenced: number
          total_revenue_influenced: number
          total_views: number
          win_rate_influenced: number
        }[]
      }
      calculate_daily_challenge_streak: {
        Args: { p_salesperson_id: string }
        Returns: number
      }
      calculate_deal_health: {
        Args: { _sale_id: string }
        Returns: {
          health_label: string
          health_score: number
          negative_factors: Json
          positive_factors: Json
        }[]
      }
      calculate_deal_risk_score: { Args: { p_sale_id: string }; Returns: Json }
      calculate_lead_distribution: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      calculate_source_roi: {
        Args: { _days?: number; _source: string }
        Returns: {
          roi_index: number
          total_leads: number
          total_revenue: number
        }[]
      }
      calendario_feriado_importar: {
        Args: { _feriados: Json; _origem?: string }
        Returns: number
      }
      canonical_phone_key: { Args: { p_phone: string }; Returns: string }
      capture_salesperson_telemetry: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      check_2fa_failed_attempts: {
        Args: { p_user_id: string }
        Returns: number
      }
      check_failed_attempts: {
        Args: { p_email: string; p_minutes?: number }
        Returns: number
      }
      check_performance_bets_completion: {
        Args: { p_salesperson_id: string }
        Returns: undefined
      }
      check_rate_limit: {
        Args: { p_action: string; p_identifier: string }
        Returns: {
          allowed: boolean
          remaining: number
          reset_at: string
        }[]
      }
      check_report_embed_rate: { Args: { _token_id: string }; Returns: boolean }
      check_sla_violations: {
        Args: Record<PropertyKey, never>
        Returns: {
          new_violations: number
          new_warnings: number
          processed: number
        }[]
      }
      check_webhook_rate_limit: {
        Args: { _subscription_id: string }
        Returns: boolean
      }
      claim_credit_outbox: { Args: { p_limit?: number }; Returns: Json }
      claim_daily_challenge_reward: {
        Args: { p_challenge_id: string }
        Returns: Json
      }
      claim_email_bulk_drafts_for_retry: {
        Args: { p_lease?: string; p_limit?: number; p_now?: string }
        Returns: {
          body: string
          error: string
          id: string
          job_id: string
          next_retry_at: string
          recipient_email: string
          retry_count: number
          sent_at: string
          subject: string
        }[]
      }
      claim_pending_cadence_tasks: {
        Args: { p_limit?: number; p_today: string }
        Returns: {
          task_id: string
        }[]
      }
      claim_streak_achievements: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      claim_supply_outbox: { Args: { p_limit?: number }; Returns: Json }
      claim_webhook_outbox: { Args: { p_limit?: number }; Returns: Json }
      claim_weekly_challenge_reward: {
        Args: { p_challenge_id: string }
        Returns: Json
      }
      claim_winloss_outbox: { Args: { p_limit?: number }; Returns: Json }
      cleanup_expired_narrative_cache: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      cleanup_old_audit_logs: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      cleanup_old_records: { Args: Record<PropertyKey, never>; Returns: number }
      coaching_progress_by_salesperson: {
        Args: { _days?: number; _salesperson_id: string }
        Returns: {
          category: string
          count: number
          severity: string
          status: string
        }[]
      }
      colaborador_dp_confirmar: {
        Args: {
          p_dp_colaborador_id: string
          p_login_id?: string
          p_vendedor_id?: string
        }
        Returns: string
      }
      colaborador_dp_desfazer: {
        Args: { p_dp_colaborador_id: string; p_motivo: string }
        Returns: undefined
      }
      colaborador_dp_listar: {
        Args: never
        Returns: {
          ativo: boolean
          cargo: string
          confirmado_em: string
          dp_colaborador_id: string
          email_corporativo: string
          login_id: string
          login_nome: string
          nome: string
          situacao: string
          sugestao_forca: string
          sugestao_login_id: string
          sugestao_nome: string
          sugestao_vendedor_id: string
          vendedor_id: string
        }[]
      }
      colaborador_dp_sem_par: {
        Args: never
        Returns: {
          email: string
          login_id: string
          nome: string
          vendedor_ativo: boolean
          vendedor_id: string
        }[]
      }
      comercial_alcada_definir: {
        Args: {
          p_motivo?: string
          p_percentual: number
          p_salesperson_id?: string
          p_vigencia_fim?: string
          p_vigencia_inicio?: string
        }
        Returns: {
          criado_em: string
          criado_por: string | null
          id: string
          motivo: string | null
          percentual: number
          salesperson_id: string | null
          vigencia_fim: string | null
          vigencia_inicio: string
        }
        SetofOptions: {
          from: "*"
          to: "comercial_alcada_desconto"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      comercial_alcada_encerrar: {
        Args: { p_id: string; p_motivo?: string; p_vigencia_fim?: string }
        Returns: {
          criado_em: string
          criado_por: string | null
          id: string
          motivo: string | null
          percentual: number
          salesperson_id: string | null
          vigencia_fim: string | null
          vigencia_inicio: string
        }
        SetofOptions: {
          from: "*"
          to: "comercial_alcada_desconto"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      comercial_alcada_historico: {
        Args: { p_limite?: number }
        Returns: {
          acao: string
          alcada_id: string
          ator: string
          id: string
          motivo: string
          percentual: number
          percentual_anterior: number
          registrado_em: string
          vendedor: string
          vigencia_fim: string
          vigencia_inicio: string
        }[]
      }
      comercial_alcada_listar: {
        Args: Record<PropertyKey, never>
        Returns: {
          criado_em: string
          id: string
          motivo: string
          percentual: number
          salesperson_id: string
          vendedor: string
          vigencia_fim: string
          vigencia_inicio: string
          vigente: boolean
        }[]
      }
      comercial_alcada_vigente: {
        Args: { p_salesperson_id?: string }
        Returns: {
          alcada_id: string
          origem: string
          percentual: number
          vigencia_fim: string
          vigencia_inicio: string
        }[]
      }
      comercial_condicao_casa: {
        Args: { _cond: Json; _fatos: Json }
        Returns: boolean
      }
      comercial_desconto_avaliar: {
        Args: {
          p_custo_total?: number
          p_percentual: number
          p_quote_id: string
          p_valor_original?: number
        }
        Returns: Json
      }
      comercial_desconto_avaliar_vendedor: {
        Args: { p_percentual: number; p_quote_id: string }
        Returns: Json
      }
      comercial_desconto_decidir: {
        Args: {
          p_comentario?: string
          p_decisao: string
          p_margem_exibida?: number
          p_percentual_concedido?: number
          p_request_id: string
        }
        Returns: Json
      }
      comercial_desconto_fila: {
        Args: { p_status?: string }
        Returns: {
          abaixo_de_2x_custo: boolean
          alcada_origem: string
          alcada_percentual: number
          cliente: string
          custo_total: number
          decidido_em: string
          expira_em: string
          horas_restantes: number
          justificativa: string
          margem_percentual: number
          margem_valor: number
          orcamento: string
          percentual_concedido: number
          percentual_pedido: number
          quote_id: string
          request_id: string
          solicitado_em: string
          status: string
          valor_original: number
          valor_pedido: number
          vendedor: string
        }[]
      }
      comercial_desconto_solicitar: {
        Args: {
          p_custo_total?: number
          p_justificativa?: string
          p_percentual: number
          p_quote_id: string
          p_valor_original?: number
        }
        Returns: Json
      }
      comercial_desconto_workflow_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      comercial_fato_numero: {
        Args: { _campo: string; _fatos: Json }
        Returns: number
      }
      comercial_horas_uteis_somar: {
        Args: { p_base: string; p_horas: number }
        Returns: string
      }
      comercial_orcamento_valor: {
        Args: { p_quote_id: string }
        Returns: number
      }
      comercial_parametro_orcamento_definir: {
        Args: {
          p_alteracao_aprovacao_horas?: number
          p_alteracao_aprovacao_modo?: string
          p_motivo?: string
          p_pedido_minimo: number
          p_pedido_minimo_modo: string
          p_validade_dias: number
        }
        Returns: undefined
      }
      comercial_parametro_orcamento_vigente: {
        Args: Record<PropertyKey, never>
        Returns: {
          alteracao_aprovacao_horas: number
          alteracao_aprovacao_modo: string
          pedido_minimo: number
          pedido_minimo_modo: string
          validade_dias: number
        }[]
      }
      comercial_politica_escolher_regra: {
        Args: { _fatos: Json; _regras: Json }
        Returns: {
          regra_indice: number
          saidas: Json
        }[]
      }
      comercial_politica_nova_versao: {
        Args: { _politica_id: string }
        Returns: string
      }
      comercial_politica_publicar: {
        Args: { _versao_id: string }
        Returns: {
          created_at: string
          created_by: string | null
          id: string
          numero: number
          politica_id: string
          publicada_em: string | null
          publicada_por: string | null
          regras: NonNullable<Json>
          situacao: string
          tipo: string
          vigencia_fim: string | null
          vigencia_inicio: string | null
        }
        SetofOptions: {
          from: "*"
          to: "comercial_politica_versao"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      complete_agent_run: {
        Args: {
          _error?: string
          _result: Json
          _run_id: string
          _status?: string
        }
        Returns: undefined
      }
      complete_call_recording_ingest_job: {
        Args: { _error?: string; _job_id: string; _success: boolean }
        Returns: undefined
      }
      compute_challenge_progress_value: {
        Args: {
          p_challenge_type: string
          p_end: string
          p_salesperson_id: string
          p_start: string
        }
        Returns: number
      }
      compute_cohort_retention: {
        Args: { _cohort_id: string; _periods?: number }
        Returns: {
          cohort_period: string
          customers: number
          period_offset: number
          retention_pct: number
        }[]
      }
      compute_customer_health_v2: {
        Args: { _account_id: string }
        Returns: {
          account_id: string
          csat_factor: number
          health_score: number
          nps_factor: number
          recommended_action: string
          renewal_factor: number
          ticket_factor: number
          usage_factor: number
        }[]
      }
      compute_forecast_rollup: {
        Args: { _horizon_days?: number }
        Returns: {
          category: Database["public"]["Enums"]["forecast_category"]
          deal_count: number
          total_amount: number
          weighted_amount: number
        }[]
      }
      compute_optimal_send_time: {
        Args: { _contact_id: string; _contact_type: string; _earliest: string }
        Returns: string
      }
      compute_pipeline_inspection: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      compute_salesperson_retention_cohort: {
        Args: { _months_back?: number }
        Returns: {
          cohort_month: string
          cohort_size: number
          month_offset: number
          retained: number
          retention_pct: number
        }[]
      }
      conta_ativa: { Args: never; Returns: boolean }
      conta_conferir: { Args: never; Returns: undefined }
      count_failed_login_attempts: {
        Args: { check_email: string; check_ip: string; window_minutes?: number }
        Returns: number
      }
      count_reset_requests_24h: {
        Args: { check_email: string }
        Returns: number
      }
      create_activities_from_action_items: {
        Args: { _recording_id: string }
        Returns: number
      }
      create_agent_run: {
        Args: {
          _agent_type: string
          _goal?: string
          _requires_approval?: boolean
          _target_entity_id?: string
          _target_entity_type?: string
        }
        Returns: string
      }
      create_channel_credential: {
        Args: {
          p_channel: string
          p_from_number: string
          p_label: string
          p_provider: string
          p_secrets: Json
        }
        Returns: string
      }
      create_winloss_webhook_subscription: {
        Args: { p_events: string[]; p_url: string }
        Returns: {
          id: string
          secret: string
        }[]
      }
      decide_approval_request: {
        Args: { p_comments?: string; p_decision: string; p_request_id: string }
        Returns: {
          abaixo_de_2x_custo: boolean | null
          alcada_origem: string | null
          alcada_percentual: number | null
          created_at: string
          current_level: number
          custo_total: number | null
          deal_id: string | null
          deal_name: string | null
          discount_percentage: number | null
          expires_at: string | null
          id: string
          justification: string | null
          margem_percentual: number | null
          margem_valor: number | null
          original_value: number | null
          percentual_concedido: number | null
          percentual_pedido: number | null
          quote_id: string | null
          requested_value: number
          requester_id: string
          resolved_at: string | null
          status: string
          updated_at: string
          workflow_id: string
        }
        SetofOptions: {
          from: "*"
          to: "approval_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      decide_commercial_approval: {
        Args: {
          p_justification?: string
          p_request_id: string
          p_status: string
        }
        Returns: {
          approved_at: string | null
          approver_id: string | null
          competence_month: string
          created_at: string | null
          effective_at: string | null
          entity_id: string | null
          id: string
          justification: string | null
          new_values: NonNullable<Json>
          old_values: Json | null
          requester_id: string | null
          status: string
          type: string
          updated_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "commercial_approval_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      declare_step_winner: {
        Args: { _step_id: string; _variant_label: string }
        Returns: boolean
      }
      dequeue_call_recording_ingest_jobs: {
        Args: { _batch_size?: number; _worker_id?: string }
        Returns: {
          attempts: number
          completed_at: string | null
          created_at: string
          id: string
          idempotency_key: string
          last_error: string | null
          last_error_at: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          next_attempt_at: string
          payload: NonNullable<Json>
          recording_id: string
          salesperson_id: string
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "call_recording_ingest_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      detect_renewal_risks: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      detect_slow_queries: {
        Args: { _mean_ms?: number; _min_calls?: number }
        Returns: {
          inserted: number
          updated: number
        }[]
      }
      detect_stalled_cron_jobs: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      devolver_cadencia_ao_uso: { Args: { _cadence_id: string }; Returns: Json }
      dias_uteis_entre: {
        Args: { _ate: string; _de: string; _uf?: string }
        Returns: number
      }
      dias_uteis_somar: {
        Args: { _dias: number; _inicio: string; _uf?: string }
        Returns: string
      }
      dias_uteis_subtrair: {
        Args: { _dias: number; _fim: string; _uf?: string }
        Returns: string
      }
      disable_sms: { Args: Record<PropertyKey, never>; Returns: boolean }
      disable_totp: { Args: Record<PropertyKey, never>; Returns: boolean }
      duplicar_cadencia: {
        Args: { _cadence_id: string; _nome?: string }
        Returns: string
      }
      eh_dia_util: { Args: { _data: string; _uf?: string }; Returns: boolean }
      encerrar_cadencias_no_prazo: {
        Args: { p_agora?: string }
        Returns: number
      }
      enforce_telemetry_retention: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      enqueue_webhook_event: {
        Args: {
          p_event: string
          p_payload: Json
          p_source_id: string
          p_source_table: string
        }
        Returns: boolean
      }
      enroll_quote_in_cadence: {
        Args: { _cadence_id: string; _prioridade?: string; _quote_id: string }
        Returns: string
      }
      evento_inbox_processar: {
        Args: { p_evento_id: string; p_processar?: string }
        Returns: Json
      }
      eventos_cron_valido: { Args: { p_token: string }; Returns: boolean }
      eventos_destino_ativar: {
        Args: { p_ativo: boolean; p_nome: string }
        Returns: boolean
      }
      eventos_destino_salvar: {
        Args: {
          p_ativo?: boolean
          p_max_tentativas?: number
          p_nome: string
          p_segredo_env: string
          p_tipos: string[]
          p_url: string
        }
        Returns: string
      }
      eventos_finalizar: {
        Args: {
          p_destino: string
          p_erro?: string
          p_evento_id: string
          p_ok: boolean
        }
        Returns: string
      }
      eventos_publicar: {
        Args: {
          p_chave_unica?: string
          p_dados?: Json
          p_ids?: Json
          p_origem: string
          p_tipo: string
          p_versao?: number
        }
        Returns: string
      }
      eventos_receber: {
        Args: {
          p_dados: Json
          p_evento_id: string
          p_ids: Json
          p_ocorrido_em: string
          p_origem: string
          p_processar?: string
          p_tipo: string
        }
        Returns: boolean
      }
      eventos_reenfileirar: {
        Args: { p_destino?: string; p_evento_id: string }
        Returns: number
      }
      eventos_reenviar_janela: {
        Args: { p_ate: string; p_de: string; p_destino: string }
        Returns: number
      }
      eventos_reprocessar_entrada: {
        Args: { p_evento_id: string }
        Returns: boolean
      }
      eventos_reprocessar_sem_tratador: {
        Args: { p_desde?: string; p_limite?: number; p_tipo?: string }
        Returns: number
      }
      eventos_republicar_sem_destino: {
        Args: { p_limite?: number; p_tipo?: string }
        Returns: number
      }
      eventos_reservar_lote: { Args: { p_limite?: number }; Returns: Json }
      eventos_rota_testar: {
        Args: { p_destino?: string; p_origem: string }
        Returns: Json
      }
      eventos_segredo_destino: { Args: { p_nome: string }; Returns: string }
      eventos_tratador_do_sistema: {
        Args: { p_evento_id: string }
        Returns: Json
      }
      expire_pending_approval_requests: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      finalize_race_season: { Args: { _season_id: string }; Returns: Json }
      find_matching_cadence_rule: {
        Args: { _sale_id: string }
        Returns: {
          cadence_id: string
          rule_id: string
          rule_name: string
        }[]
      }
      finish_credit_outbox: {
        Args: { p_error?: string; p_ids: string[]; p_ok: boolean }
        Returns: number
      }
      finish_supply_outbox: {
        Args: { p_error?: string; p_ids: string[]; p_ok: boolean }
        Returns: number
      }
      finish_webhook_outbox: {
        Args: { p_error?: string; p_ids: string[]; p_ok: boolean }
        Returns: number
      }
      finish_winloss_outbox: {
        Args: { p_error?: string; p_ids: string[]; p_ok: boolean }
        Returns: number
      }
      fn_activity_counts_by_salesperson: {
        Args: { p_end: string; p_start: string }
        Returns: {
          activity_type: string
          outcome: string
          salesperson_id: string
          total: number
        }[]
      }
      fn_admin_cleanup_stale_logs: {
        Args: { _days?: number }
        Returns: {
          deleted_rows: number
          table_name: string
        }[]
      }
      fn_admin_conversion_trail: {
        Args: { _quote_id?: string; _sale_id?: string }
        Returns: Json
      }
      fn_admin_cron_alert_breakdown: {
        Args: Record<PropertyKey, never>
        Returns: {
          alerts: number
          failed: number
          jobname: string
          stalled: number
        }[]
      }
      fn_admin_cron_alert_metrics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_admin_csp_violations: {
        Args: { _limit?: number; _since?: string }
        Returns: {
          blocked_uri: string
          effective_directive: string
          first_seen_at: string
          id: string
          last_seen_at: string
          occurrences: number
          page_url: string
          sample: string
          source_file: string
        }[]
      }
      fn_admin_get_new_cron_failures: {
        Args: { _since_minutes?: number }
        Returns: {
          end_time: string
          jobid: number
          jobname: string
          return_message: string
          start_time: string
          status: string
        }[]
      }
      fn_admin_get_new_error_logs: {
        Args: { _since_minutes?: number }
        Returns: {
          category: string
          component: string
          created_at: string
          id: string
          message: string
          severity: string
        }[]
      }
      fn_admin_list_dead_letter_ingest_jobs: {
        Args: { _limit?: number }
        Returns: {
          attempts: number
          created_at: string
          id: string
          idempotency_key: string
          last_error: string
          locked_by: string
          next_attempt_at: string
          salesperson_id: string
          updated_at: string
        }[]
      }
      fn_admin_mark_cron_failure_alerted: {
        Args: {
          _jobid: number
          _jobname: string
          _notified_admin_count: number
          _return_message: string
          _start_time: string
          _status: string
        }
        Returns: string
      }
      fn_admin_mark_error_logs_alerted: {
        Args: { _error_log_ids: string[]; _notified_admin_count?: number }
        Returns: number
      }
      fn_admin_platform_slo: {
        Args: Record<PropertyKey, never>
        Returns: {
          circuit_events_total: number | null
          circuit_stability_ratio: number | null
          circuit_stability_target: number | null
          circuits_opened: number | null
          critical_error_count: number | null
          day: string | null
          error_free_ratio: number | null
          error_free_target: number | null
          total_log_count: number | null
          v4_callback_failed: number | null
          v4_callback_ok: number | null
          v4_callback_success_ratio: number | null
          v4_callback_success_target: number | null
          webhook_failed: number | null
          webhook_sent_ok: number | null
          webhook_success_ratio: number | null
          webhook_success_target: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "v_platform_slo"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      fn_admin_replay_dead_letter_ingest_job: {
        Args: { _job_id: string }
        Returns: boolean
      }
      fn_admin_reset_circuit: {
        Args: { _circuit_name: string; _reason?: string }
        Returns: string
      }
      fn_admin_security_definer_exposure: {
        Args: Record<PropertyKey, never>
        Returns: {
          anon_can_execute: boolean | null
          args: string | null
          authenticated_can_execute: boolean | null
          function_name: unknown
          has_search_path: boolean | null
          schema_name: unknown
          service_role_can_execute: boolean | null
        }[]
        SetofOptions: {
          from: "*"
          to: "v_security_definer_exposure"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      fn_admin_wal_health: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_slots: number | null
          db_size: string | null
          inactive_slots: number | null
          long_running_tx_count: number | null
          max_slot_lag_bytes: string | null
          oldest_tx_age_seconds: number | null
          wal_dir_size: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "v_platform_wal_health"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      fn_admin_web_vitals_p75: {
        Args: Record<PropertyKey, never>
        Returns: {
          budget_p75: number | null
          day: string | null
          device_type: string | null
          metric_name: string | null
          p50: number | null
          p75: number | null
          p95: number | null
          route: string | null
          samples: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "v_web_vitals_p75"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      fn_apply_data_retention: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_backfill_orders_conversion_seq: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_check_slo_burn_rate: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_cleanup_stale_logs: {
        Args: { _days?: number }
        Returns: {
          deleted_rows: number
          table_name: string
        }[]
      }
      fn_cleanup_webhook_dedupe: {
        Args: Record<PropertyKey, never>
        Returns: {
          deleted_count: number
          oldest_kept: string
        }[]
      }
      fn_commission_rate_for: {
        Args: {
          p_amount?: number
          p_category?: string
          p_month?: string
          p_salesperson_id: string
        }
        Returns: number
      }
      fn_commission_rates_for_salespeople: {
        Args: { p_ids: string[] }
        Returns: {
          percentage: number
          rule_id: string
          salesperson_id: string
        }[]
      }
      fn_convert_quote_to_sale: { Args: { _quote_id: string }; Returns: Json }
      fn_cron_expected_interval: {
        Args: { _schedule: string }
        Returns: string
      }
      fn_cron_stalled_threshold: {
        Args: { _schedule: string }
        Returns: string
      }
      fn_csp_report_ingest: { Args: { p_payload: Json }; Returns: string }
      fn_csp_reports_purge: { Args: { _dias?: number }; Returns: number }
      fn_gc_call_recording_ingest_jobs: {
        Args: Record<PropertyKey, never>
        Returns: {
          deleted_dead_letter: number
          deleted_succeeded: number
        }[]
      }
      fn_get_orders_conversion_seq_last: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_icp_sincronizar_faltantes: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_itens_do_orcamento_para_item: {
        Args: {
          p_gifts_item_id?: string
          p_order_id: string
          p_product_name: string
          p_quantity: number
          p_unit_price: number
        }
        Returns: Json
      }
      fn_list_cron_jobs: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          command: string
          jobid: number
          jobname: string
          schedule: string
        }[]
      }
      fn_marcar_dados_de_teste_existentes: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      fn_purge_rollback_snapshots: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_record_conversion_attempt: {
        Args: {
          _error_code: string
          _error_message: string
          _idempotent: boolean
          _latency_ms: number
          _new_status: string
          _order_id: string
          _order_number: string
          _previous_status: string
          _quote_id: string
          _request_id: string
          _reused_order: boolean
          _sale_id: string
          _success: boolean
        }
        Returns: string
      }
      fn_sales_outbox_payload: { Args: { p_order_id: string }; Returns: Json }
      fn_sku_gifts_do_item_orcamento: {
        Args: {
          p_product_id: string
          p_product_name: string
          p_quantity: number
          p_quote_id: string
        }
        Returns: string
      }
      fn_sku_gifts_do_item_pedido: {
        Args: {
          p_order_id: string
          p_product_name: string
          p_quantity: number
          p_unit_price: number
        }
        Returns: string
      }
      fn_slo_burn_rate: {
        Args: { _window: string }
        Returns: {
          failed: number
          rate: number
          source: string
          total: number
        }[]
      }
      fn_test_backdate_cron_alert: {
        Args: { _hours: number; _jobid: number }
        Returns: number
      }
      fn_test_cleanup_cron_alerts: { Args: { _jobid: number }; Returns: number }
      fn_test_cleanup_dedupe_privileges: {
        Args: Record<PropertyKey, never>
        Returns: {
          can_execute: boolean
          expected: boolean
          passed: boolean
          role_name: string
        }[]
      }
      fn_test_mark_cron_failure: {
        Args: {
          _jobid: number
          _jobname: string
          _notified_admin_count: number
          _return_message: string
          _start_time: string
          _status: string
        }
        Returns: string
      }
      fn_test_simulate_stalled_check: {
        Args: {
          _jobid: number
          _jobname: string
          _last_run: string
          _schedule: string
        }
        Returns: Json
      }
      fn_wal_health_interno: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_slots: number | null
          db_size: string | null
          inactive_slots: number | null
          long_running_tx_count: number | null
          max_slot_lag_bytes: string | null
          oldest_tx_age_seconds: number | null
          wal_dir_size: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "v_platform_wal_health"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      frete_politica_avaliar: {
        Args: { _fatos: Json; _gravar?: boolean; _referencia_id?: string }
        Returns: Json
      }
      frete_politica_simular: { Args: { _fatos: Json }; Returns: Json }
      generate_api_token: { Args: Record<PropertyKey, never>; Returns: string }
      generate_device_fingerprint: {
        Args: { p_ip_address: string; p_user_agent: string }
        Returns: string
      }
      generate_mfa_backup_codes: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      gerar_codigo_sms_mfa: { Args: Record<PropertyKey, never>; Returns: Json }
      get_ab_test_results: {
        Args: { _ab_test_id: string }
        Returns: {
          cadence_name: string
          completed: number
          conversion_rate: number
          converted: number
          enrolled: number
          replied: number
          reply_rate: number
          variant: string
        }[]
      }
      get_account_engagement_summary: {
        Args: { _account_id: string }
        Returns: {
          account_id: string
          account_name: string
          avg_score: number
          coverage: number
          dominant_tier: string
          engaged_contacts: number
          interactions_30d: number
          total_contacts: number
        }[]
      }
      get_active_salespeople: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          id: string
          is_active: boolean
          name: string
          role: string
        }[]
      }
      get_app_config_number: {
        Args: { p_default: number; p_key: string }
        Returns: number
      }
      get_auto_paused_count: { Args: { _days?: number }; Returns: number }
      get_bulk_job_summary: {
        Args: { _job_id: string }
        Returns: {
          approved: number
          errored: number
          pending: number
          sent: number
          total: number
        }[]
      }
      get_cadence_metrics: {
        Args: { _cadence_id?: string; _days?: number }
        Returns: {
          active_count: number
          auto_paused_count: number
          cadence_id: string
          cadence_name: string
          cancelled_count: number
          completed_count: number
          completion_rate: number
          conversion_rate: number
          paused_count: number
          reply_rate: number
          tasks_completed: number
          tasks_skipped: number
          total_enrolled: number
          total_tasks: number
        }[]
      }
      get_campaign_delivery_stats: {
        Args: { _days?: number }
        Returns: {
          created_at: string
          failed_count: number
          first_sent_at: string
          job_id: string
          last_sent_at: string
          max_latency_seconds: number
          p50_latency_seconds: number
          p95_latency_seconds: number
          pending_count: number
          prompt: string
          sent_count: number
          status: string
          target_count: number
          throughput_per_minute: number
        }[]
      }
      get_campaign_optout_rates: {
        Args: { _days?: number }
        Returns: {
          created_at: string
          job_id: string
          opt_out_rate: number
          opted_out_count: number
          prompt: string
          sent_count: number
        }[]
      }
      get_campaign_recovery_rates: {
        Args: { _days?: number }
        Returns: {
          avg_recovery_minutes: number
          created_at: string
          failed_total: number
          job_id: string
          prompt: string
          recovered_count: number
          recovery_rate: number
          still_failing: number
        }[]
      }
      get_client_purchase_heatmap: {
        Args: { _client_id?: string; _months?: number }
        Returns: {
          client_id: string
          client_name: string
          deal_count: number
          is_current_user: boolean
          month_start: string
          revenue: number
          salesperson_id: string
          salesperson_name: string
          won_count: number
        }[]
      }
      get_client_seasonality: {
        Args: { _client_id: string; _months?: number }
        Returns: {
          avg_ticket: number
          month: number
          quotes_count: number
          total_revenue: number
          year: number
        }[]
      }
      get_client_top_products: {
        Args: { _client_id: string; _limit?: number }
        Returns: {
          product_id: string
          product_name: string
          total_quantity: number
          total_revenue: number
        }[]
      }
      get_current_salesperson_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_current_user_email: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_dashboard_kpis: {
        Args: { end_date: string; start_date: string }
        Returns: Json
      }
      get_deleted_records: {
        Args: { p_limit?: number; p_table_name: string }
        Returns: {
          delete_reason: string
          deleted_at: string
          deleted_by_email: string
          id: string
        }[]
      }
      get_dialer_queue_stats: {
        Args: { _queue_id: string }
        Returns: {
          calling_count: number
          done_count: number
          pending_count: number
          skipped_count: number
          snoozed_count: number
        }[]
      }
      get_embedded_report_by_token: {
        Args: { _em_iframe?: boolean; _origem?: string; _token: string }
        Returns: {
          is_valid: boolean
          reason: string
          report_config: Json
          report_entity: string
          report_id: string
          report_name: string
        }[]
      }
      get_engagement_leaderboard: {
        Args: { _limit?: number }
        Returns: {
          click_rate: number
          client_name: string
          open_rate: number
          recency_days: number
          reply_rate: number
          sale_id: string
          salesperson_id: string
          score: number
          tier: string
          total_sent: number
        }[]
      }
      get_global_send_time_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          best_dow: number
          best_hour: number
          sample_size: number
        }[]
      }
      get_historical_benchmark: {
        Args: {
          p_end_date: string
          p_salesperson_id: string
          p_start_date: string
        }
        Returns: Json
      }
      get_industry_benchmark_stats: {
        Args: { _company_ids: string[]; _days?: number }
        Returns: {
          industry_avg: number
          metric_name: string
          unit: string
        }[]
      }
      get_industry_seasonality: {
        Args: { _company_ids: string[]; _months?: number }
        Returns: {
          avg_quotes_per_company: number
          avg_revenue_per_company: number
          companies_active: number
          month: number
          year: number
        }[]
      }
      get_industry_top_products: {
        Args: { _company_ids: string[]; _days?: number; _limit?: number }
        Returns: {
          growth_rate: number
          product_id: string
          product_name: string
          total_sales: number
        }[]
      }
      get_login_lockout_status: {
        Args: { p_email: string }
        Returns: {
          attempts: number
          last_failed_at: string
          lockout_until: string
        }[]
      }
      get_mfa_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          migrated_to_native_mfa: boolean
          needs_reenrollment: boolean
          preferred_method: string
          sms_enabled: boolean
          totp_enabled: boolean
        }[]
      }
      get_monthly_sales_benchmark: {
        Args: { months_back?: number }
        Returns: {
          deals: number
          lost_deals: number
          month: string
          revenue: number
          won_deals: number
        }[]
      }
      get_purchase_intelligence_summary: {
        Args: { _client_id: string }
        Returns: Json
      }
      get_recovery_by_failure_type: {
        Args: { _days?: number }
        Returns: {
          avg_recovery_minutes: number
          failed_total: number
          failure_type: string
          recovered_count: number
          recovery_rate: number
          still_failing: number
        }[]
      }
      get_salesperson_activity_report: {
        Args: { p_end?: string; p_salesperson_id?: string; p_start?: string }
        Returns: {
          avatar_url: string
          calls: number
          connected: number
          emails: number
          linkedin: number
          meetings: number
          no_answer: number
          not_interested: number
          qualified: number
          role: string
          salesperson_id: string
          salesperson_name: string
          scheduled: number
          total_activities: number
          whatsapp: number
        }[]
      }
      get_score_trend: {
        Args: { _days?: number; _sale_id: string }
        Returns: {
          recorded_at: string
          score: number
        }[]
      }
      get_semantic_coverage: {
        Args: Record<PropertyKey, never>
        Returns: {
          coverage_pct: number
          entity_type: string
          indexed_rows: number
          last_indexed: string
          total_rows: number
        }[]
      }
      get_stage_probability: { Args: { p_stage: string }; Returns: number }
      get_top_accounts: {
        Args: { _limit?: number }
        Returns: {
          account_score: number
          champion_count: number
          coverage: number
          decision_maker_count: number
          engaged_contacts: number
          id: string
          industry: string
          name: string
          tier: string
        }[]
      }
      get_user_permissions: {
        Args: Record<PropertyKey, never>
        Returns: {
          action: string
          permission_name: string
          resource: string
        }[]
      }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      grant_task_xp: {
        Args: { _assignment_id: string; _reason?: string; _xp_amount: number }
        Returns: string
      }
      hard_delete_record: {
        Args: {
          p_admin_user_id: string
          p_record_id: string
          p_table_name: string
        }
        Returns: boolean
      }
      has_active_consent: {
        Args: { p_purpose: string; p_subject_email: string }
        Returns: boolean
      }
      has_pending_reset_request: {
        Args: { check_email: string }
        Returns: boolean
      }
      has_phone_consent: {
        Args: { p_phone: string; p_purpose: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_combo: { Args: { p_salesperson_id: string }; Returns: boolean }
      increment_embed_view: { Args: { p_token_id: string }; Returns: undefined }
      increment_goal_progress: {
        Args: { p_goal_id: string; p_increment?: number }
        Returns: boolean
      }
      increment_race_car_overtakes: {
        Args: { _salesperson_id: string }
        Returns: undefined
      }
      increment_race_car_wins: {
        Args: { _salesperson_id: string }
        Returns: undefined
      }
      increment_sales_streak: {
        Args: { p_salesperson_id: string }
        Returns: boolean
      }
      increment_v4_callback_metric: {
        Args: { _column: string; _delta?: number }
        Returns: undefined
      }
      indicadores_360_champions:
        | { Args: { desde?: string }; Returns: Json }
        | { Args: { p_chave: string }; Returns: Json }
      initialize_totp: {
        Args: { p_email: string }
        Returns: {
          qr_url: string
        }[]
      }
      internal_edge_job_timeout_ms: {
        Args: { p_function_name: string }
        Returns: number
      }
      is_admin_or_manager:
        | { Args: Record<PropertyKey, never>; Returns: boolean }
        | { Args: { _user_id: string }; Returns: boolean }
      is_authenticated: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_coordenador_comercial: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_country_blocked: {
        Args: { check_country_code: string }
        Returns: boolean
      }
      is_email_opted_out: { Args: { _email: string }; Returns: boolean }
      is_free_email_domain: { Args: { p_domain: string }; Returns: boolean }
      is_ip_blocked: { Args: { check_ip: string }; Returns: boolean }
      is_ip_whitelisted: { Args: { check_ip: string }; Returns: boolean }
      is_known_device: {
        Args: { p_fingerprint: string; p_user_id: string }
        Returns: boolean
      }
      is_mfa_enabled: { Args: { check_user_id: string }; Returns: boolean }
      is_recipient_opted_out: { Args: { p_phone: string }; Returns: boolean }
      is_salesperson_active: {
        Args: { _salesperson_id: string }
        Returns: boolean
      }
      is_valid_status_transition: {
        Args: { p_destino: string; p_entity: string; p_origem: string }
        Returns: boolean
      }
      is_webhook_host_allowed: { Args: { p_host: string }; Returns: boolean }
      jsonb_folhas: {
        Args: { p_valor: Json }
        Returns: {
          caminho: Json
          chave: string
          valor: string
        }[]
      }
      jsonb_pii_com_separadores: { Args: { p_alvo: string }; Returns: string }
      jsonb_pii_keys: { Args: Record<PropertyKey, never>; Returns: string[] }
      jsonb_pii_reescrever: {
        Args: {
          p_alvos: string[]
          p_chaves: string[]
          p_nome: string
          p_valor: Json
        }
        Returns: Json
      }
      log_audit_event: {
        Args: {
          _action: string
          _changes?: Json
          _entity_id?: string
          _entity_type: string
          _metadata?: Json
        }
        Returns: string
      }
      log_rate_limit: {
        Args: {
          p_action: string
          p_blocked?: boolean
          p_identifier: string
          p_identifier_type: string
        }
        Returns: undefined
      }
      log_security_event: {
        Args: {
          p_description: string
          p_event_type: string
          p_metadata?: Json
          p_severity: string
        }
        Returns: string
      }
      manual_xp_adjustment: {
        Args: { _amount: number; _reason: string; _user_id: string }
        Returns: string
      }
      mark_all_notifications_read: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      mark_entity_for_reindex: {
        Args: { _entity_id: string; _entity_type: string }
        Returns: boolean
      }
      match_reply_to_enrollment: {
        Args: { _contact_email: string; _received_at?: string }
        Returns: string
      }
      match_semantic: {
        Args: {
          _entity_types?: string[]
          _match_count?: number
          _query_embedding: string
        }
        Returns: {
          content: string
          entity_id: string
          entity_type: string
          id: string
          metadata: Json
          similarity: number
        }[]
      }
      match_weekly_players: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      match_whatsapp_reply_to_enrollment: {
        Args: {
          _from_digits: string
          _owner_ids?: string[]
          _received_at?: string
        }
        Returns: string
      }
      merge_clients: {
        Args: {
          duplicate_ids: string[]
          preferred_fields?: Json
          target_id: string
        }
        Returns: undefined
      }
      mfa_sms_status: { Args: Record<PropertyKey, never>; Returns: Json }
      next_dialer_item: {
        Args: { _queue_id: string }
        Returns: {
          item_id: string
          queue_position: number
          sale_id: string
          score: number
        }[]
      }
      normalize_bulk_failure_reason: {
        Args: { _error: string }
        Returns: string
      }
      orcamento_confirmar_itens: {
        Args: { p_external_quote_id: string; p_itens: Json }
        Returns: Json
      }
      orcamento_preparar_envio: { Args: { p_quote_id: string }; Returns: Json }
      orcamento_registrar_mudanca: {
        Args: { p_canal: string; p_quote_id: string; p_texto: string }
        Returns: Json
      }
      orcamento_situacao_do_gifts: {
        Args: {
          p_external_quote_id: string
          p_ocorrido_em: string
          p_old_status: string
          p_status: string
        }
        Returns: Json
      }
      origem_de_embed_permitida: {
        Args: { _em_iframe: boolean; _origem: string; _permitidos: string[] }
        Returns: boolean
      }
      override_quote_approval_free_email: {
        Args: { p_evidence_id: string; p_justificativa: string }
        Returns: Json
      }
      pedido_cancelamento_decidir: {
        Args: { p_aprovar: boolean; p_id: string; p_observacao?: string }
        Returns: string
      }
      pedido_cancelamento_desistir: {
        Args: { p_id: string }
        Returns: undefined
      }
      pedido_cancelamento_listar: {
        Args: { p_order_id?: string }
        Returns: {
          decidido_em: string
          decidido_por: string
          destino_do_sinal: string
          direto: boolean
          id: string
          material_comprado: string
          mensagem_cliente: string
          motivo: string
          numero: string
          observacao: string
          order_id: string
          posso_decidir: boolean
          posso_desistir: boolean
          solicitado_em: string
          solicitado_por: string
          status: string
        }[]
      }
      pedido_cancelamento_previa: {
        Args: { p_order_id: string }
        Returns: string
      }
      pedido_cancelamento_solicitar: {
        Args: {
          p_mensagem_cliente: string
          p_motivo: string
          p_order_id: string
        }
        Returns: string
      }
      pedido_direcao_definir: {
        Args: { p_ativo: boolean; p_email: string }
        Returns: undefined
      }
      pedido_direcao_listar: {
        Args: never
        Returns: {
          email: string
          nome: string
          tem_conta: boolean
        }[]
      }
      pedido_envio_parcial_cancelar: {
        Args: { p_id: string }
        Returns: undefined
      }
      pedido_envio_parcial_decidir: {
        Args: { p_autorizar: boolean; p_id: string; p_observacao?: string }
        Returns: undefined
      }
      pedido_envio_parcial_fila: {
        Args: Record<PropertyKey, never>
        Returns: {
          cliente: string
          decidido_em: string
          id: string
          itens: Json
          motivo: string
          numero: string
          observacao: string
          order_id: string
          pedi_eu: boolean
          solicitado_em: string
          status: string
          vendedor: string
        }[]
      }
      pedido_envio_parcial_solicitar: {
        Args: { p_itens: Json; p_motivo: string; p_order_id: string }
        Returns: string
      }
      pedido_item_definir_gravacao: {
        Args: { p_externa: boolean; p_item_id: string }
        Returns: string
      }
      pedido_prazo_registrar: {
        Args: { _avaliacao_id: string; _order_id: string }
        Returns: Json
      }
      pedido_quem_grava: {
        Args: { p_order_id: string }
        Returns: {
          item_id: string
          pode_definir: boolean
          quem: string
        }[]
      }
      pedido_setores_gravar: {
        Args: { p_dados: Json; p_order_id: string }
        Returns: Json
      }
      pedido_setores_ler: { Args: { p_order_id: string }; Returns: Json }
      pick_step_variant: {
        Args: { _step_id: string }
        Returns: {
          body: string
          label: string
          subject: string
          variant_id: string
        }[]
      }
      pode_aprovar_comercial: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      pode_gerir_cadencias: { Args: { _user_id: string }; Returns: boolean }
      pode_gerir_politica_comercial: {
        Args: { _user_id: string }
        Returns: boolean
      }
      post_internal_edge_job: {
        Args: {
          p_attempt: number
          p_function_name: string
          p_max_attempts: number
        }
        Returns: number
      }
      prazo_politica_avaliar: {
        Args: { _fatos: Json; _gravar?: boolean; _referencia_id?: string }
        Returns: Json
      }
      prazo_politica_simular: { Args: { _fatos: Json }; Returns: Json }
      prazo_pontualidade_painel: { Args: { _dias?: number }; Returns: Json }
      process_lead_intent_event: {
        Args: {
          p_details?: Json
          p_event_type: string
          p_prospect_cadence_id: string
        }
        Returns: Json
      }
      process_weekly_league_reset: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      purge_old_telemetry: {
        Args: { _retention_days?: number }
        Returns: {
          rows_deleted: number
          table_name: string
        }[]
      }
      purge_telemetry_retention: {
        Args: Record<PropertyKey, never>
        Returns: {
          deleted_rows: number
          table_name: string
        }[]
      }
      ranking_com_demonstracao: {
        Args: never
        Returns: {
          avatar_url: string
          deals_count: number
          id: string
          leads_count: number
          name: string
          rank: number
          role: Database["public"]["Enums"]["salesperson_role"]
          total_sales: number
        }[]
      }
      reassign_inactive_client_portfolio: {
        Args: {
          p_expected_salesperson_id: string
          p_expected_updated_at: string
          p_inactivity_threshold_days: number
          p_portfolio_id: string
          p_strategy: string
          p_to_salesperson_id: string
        }
        Returns: {
          assigned_to: string
          client_id: string
          portfolio_id: string
          previous_salesperson_id: string
        }[]
      }
      recompute_engagement_score: {
        Args: { _contact_id: string; _contact_type: string }
        Returns: number
      }
      record_email_opt_out: {
        Args: {
          _email: string
          _metadata?: Json
          _owner_id?: string
          _reason?: string
          _source?: string
        }
        Returns: string
      }
      record_engagement_signal: {
        Args: {
          _contact_id: string
          _contact_type: string
          _occurred_at?: string
          _signal: string
        }
        Returns: undefined
      }
      record_failed_login_attempt: {
        Args: {
          p_email: string
          p_failure_reason?: string
          p_user_agent?: string
        }
        Returns: undefined
      }
      record_login_attempt: {
        Args: { p_email: string; p_ip_address?: unknown; p_success?: boolean }
        Returns: undefined
      }
      record_outbound_message: {
        Args: {
          _body: string
          _channel: string
          _enrollment_id: string
          _error?: string
          _owner_id: string
          _provider: string
          _provider_msg_id: string
          _status: string
          _step_id: string
          _template_id?: string
          _to: string
        }
        Returns: string
      }
      record_successful_login_attempt: {
        Args: { p_user_agent?: string }
        Returns: undefined
      }
      refresh_cadence_advanced_stats: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      refresh_cron_job_last_run: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      refresh_product_usage_summary: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      refresh_session: { Args: { session_id: string }; Returns: boolean }
      regenerate_backup_codes: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      register_quote_client_approval: {
        Args: { p_evidence_id: string; p_quote_id: string }
        Returns: Json
      }
      register_race_daily_checkin: {
        Args: { _salesperson_id: string; _season_id: string }
        Returns: Json
      }
      register_voice_recording_consent: {
        Args: { p_evidence?: string; p_phone: string }
        Returns: Json
      }
      release_edge_job_lock: {
        Args: { _job_name: string; _request_id: string }
        Returns: undefined
      }
      reset_pg_stat_statements_weekly: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      resolve_weekly_matchups: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      restore_deleted_record: {
        Args: { p_record_id: string; p_table_name: string; p_user_id: string }
        Returns: boolean
      }
      restore_record: {
        Args: { record_id: string; table_name: string }
        Returns: undefined
      }
      retry_pending_internal_edge_jobs: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      revoke_voice_recording_consent: {
        Args: { p_phone: string }
        Returns: Json
      }
      route_unassigned_client_portfolio: {
        Args: {
          p_client_id: string
          p_reason?: string
          p_salesperson_id?: string
          p_strategy: string
        }
        Returns: {
          assigned_to: string
          portfolio_id: string
          strategy_used: string
        }[]
      }
      schedule_next_qbrs: { Args: Record<PropertyKey, never>; Returns: number }
      search_call_library: {
        Args: { _limit?: number; _query: string }
        Returns: {
          duration_seconds: number
          id: string
          rank: number
          recorded_at: string
          salesperson_id: string
          snippet: string
          status: string
          title: string
        }[]
      }
      search_products_semantic: {
        Args: { _keywords: string[]; _limit?: number; _query?: string }
        Returns: {
          category: string
          id: string
          name: string
          price: number
          rating: number
          sales_count: number
          similarity_score: number
          status: string
        }[]
      }
      search_products_vector: {
        Args: { _limit?: number; _query_embedding: string }
        Returns: {
          category: string
          id: string
          name: string
          price: number
          rating: number
          sales_count: number
          similarity_score: number
          status: string
        }[]
      }
      send_notification: {
        Args: {
          p_action_label?: string
          p_action_url?: string
          p_category?: string
          p_message?: string
          p_metadata?: Json
          p_priority?: string
          p_title: string
          p_type: string
          p_user_id: string
        }
        Returns: string
      }
      set_mfa_preferred_method: { Args: { p_method: string }; Returns: boolean }
      setup_sms_mfa: { Args: { p_phone: string }; Returns: boolean }
      soft_delete_record: {
        Args: {
          p_reason?: string
          p_record_id: string
          p_table_name: string
          p_user_id: string
        }
        Returns: boolean
      }
      spin_prize_wheel: {
        Args: { p_request_id: string }
        Returns: {
          id: string
          prize_index: number
          prize_label: string
          prize_type: string
          prize_value: number
          spun_at: string
          trigger_type: string
        }[]
      }
      start_of_week: {
        Args: { date_val: string; start_day?: number }
        Returns: string
      }
      sync_challenge_progress: {
        Args: { p_salesperson_id?: string }
        Returns: Json
      }
      sync_quote_from_webhook: {
        Args: {
          p_approved_at: string
          p_client_email: string
          p_client_name: string
          p_client_phone: string
          p_description: string
          p_discount_amount: number
          p_discount_percent: number
          p_external_quote_id: string
          p_external_seller_id: string
          p_items: Json
          p_notes: string
          p_pipeline_status: string
          p_quote_created_at: string
          p_quote_number: string
          p_rejected_at: string
          p_sale_product_name: string
          p_seller_name: string
          p_sent_at: string
          p_status: string
          p_subtotal: number
          p_title: string
          p_total_value: number
          p_valid_until: string
        }
        Returns: Json
      }
      toggle_workflow_active: {
        Args: { p_active: boolean; p_workflow_id: string }
        Returns: boolean
      }
      transition_commission_status: {
        Args: {
          p_actor?: string
          p_commission_id: string
          p_new_status: string
          p_payment_notes?: string
        }
        Returns: undefined
      }
      transition_sale_status: {
        Args: {
          p_expected_version?: number
          p_new_status: string
          p_pipeline_id?: string
          p_sale_id: string
        }
        Returns: undefined
      }
      trigger_campaign_health_alert: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      trigger_detect_client_churn_alerts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      trigger_generate_urgent_client_tasks: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      trigger_internal_edge_job: {
        Args: { p_function_name: string }
        Returns: number
      }
      try_edge_job_lock: {
        Args: { _job_name: string; _request_id?: string; _ttl_seconds: number }
        Returns: boolean
      }
      unlock_race_item: {
        Args: { _required_league?: string; _unlock_key: string }
        Returns: Json
      }
      update_call_recording_diarization: {
        Args: {
          _diarization: Json
          _id: string
          _interruptions_count: number
          _longest_monologue_sec: number
          _talk_ratio_client: number
          _talk_ratio_seller: number
          _turns_count: number
        }
        Returns: undefined
      }
      update_call_recording_summary: {
        Args: {
          _action_items: Json
          _decisions: Json
          _key_topics: string[]
          _next_steps: Json
          _objections: Json
          _recording_id: string
          _sentiment: string
          _summary: string
        }
        Returns: boolean
      }
      update_call_recording_transcript: {
        Args: {
          _error?: string
          _id: string
          _language?: string
          _transcript: string
        }
        Returns: undefined
      }
      update_client_portfolio_status: {
        Args: {
          p_last_purchase_date?: string
          p_portfolio_id: string
          p_status: string
        }
        Returns: {
          assigned_at: string
          assigned_by: string | null
          client_id: string
          created_at: string
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          is_active: boolean | null
          last_purchase_date: string | null
          lead_source: string | null
          salesperson_id: string
          source: string | null
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "client_portfolio"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_lead_score: { Args: { client_id: string }; Returns: undefined }
      update_own_profile: {
        Args: { p_avatar_url?: string; p_name?: string }
        Returns: undefined
      }
      update_own_sale: {
        Args: {
          p_amount?: number
          p_category?: string
          p_client_name?: string
          p_product_name?: string
          p_sale_id: string
          p_source?: string
        }
        Returns: boolean
      }
      update_user_mfa_settings: {
        Args: {
          p_backup_codes?: string[]
          p_preferred_method?: string
          p_sms_enabled?: boolean
          p_totp_enabled?: boolean
          p_totp_secret?: string
        }
        Returns: boolean
      }
      upsert_client_from_quote: {
        Args: {
          p_company?: string
          p_email: string
          p_name: string
          p_phone: string
        }
        Returns: string
      }
      upsert_semantic_entry: {
        Args: {
          _content: string
          _embedding: string
          _entity_id: string
          _entity_type: string
          _metadata?: Json
          _salesperson_id: string
        }
        Returns: string
      }
      user_owns_engagement_contact: {
        Args: { _contact_id: string; _contact_type: string }
        Returns: boolean
      }
      user_owns_sequence_step: { Args: { _step_id: string }; Returns: boolean }
      validate_api_token: {
        Args: { p_token: string }
        Returns: {
          company_name: string
          team_id: string
          token_id: string
        }[]
      }
      validate_session: {
        Args: { session_id: string }
        Returns: {
          needs_refresh: boolean
          reason: string
          valid: boolean
        }[]
      }
      ve_demonstracao: { Args: never; Returns: boolean }
      vendedor_e_de_teste: {
        Args: { p_vendedor: string }
        Returns: boolean
      }
      verify_and_enable_sms: { Args: { p_code: string }; Returns: boolean }
      verify_and_enable_totp: { Args: { p_token: string }; Returns: Json }
      verify_mfa_code: {
        Args: { p_code: string; p_method?: string }
        Returns: boolean
      }
      verify_reauth_request: {
        Args: { p_password?: string; p_request_id: string }
        Returns: boolean
      }
      win_rate_breakdown: {
        Args: { _days?: number; _dimension?: string }
        Returns: {
          avg_deal_size: number
          lost_deals: number
          segment: string
          total_deals: number
          total_revenue: number
          win_rate: number
          won_deals: number
        }[]
      }
    }
    Enums: {
      activity_outcome:
        | "connected"
        | "no_answer"
        | "scheduled"
        | "voicemail"
        | "busy"
        | "callback"
        | "not_interested"
        | "qualified"
        | "bad_timing"
        | "wrong_person"
        | "unsubscribed"
      activity_type:
        | "call"
        | "email"
        | "meeting"
        | "linkedin"
        | "whatsapp"
        | "other"
        | "note"
      app_role: "admin" | "manager" | "salesperson" | "coordenador_comercial"
      cadence_type: "prospecting" | "quote_followup"
      cs_survey_type: "csat" | "ces"
      deal_status:
        | "pending"
        | "qualified"
        | "proposal"
        | "negotiation"
        | "completed"
        | "lost"
      expansion_opp_status:
        | "identified"
        | "qualified"
        | "proposed"
        | "won"
        | "lost"
      expansion_type: "upsell" | "cross_sell" | "expansion"
      forecast_category:
        | "commit"
        | "best_case"
        | "pipeline"
        | "omitted"
        | "closed"
      integration_health_status: "success" | "failure" | "degraded" | "pending"
      integration_kind: "database" | "n8n" | "mcp" | "webhook" | "other"
      integration_source: "db" | "env" | "secret"
      integration_trigger: "manual" | "auto"
      onboarding_status: "not_started" | "in_progress" | "completed" | "stalled"
      qbr_frequency: "monthly" | "quarterly" | "biannual" | "annual"
      renewal_status: "upcoming" | "at_risk" | "renewed" | "churned" | "lost"
      sales_league: "bronze" | "silver" | "gold" | "diamond"
      salesperson_role: "sdr" | "closer" | "hybrid"
      support_ticket_priority: "low" | "normal" | "high" | "urgent"
      support_ticket_status: "open" | "pending" | "resolved" | "closed"
      task_assignment_status:
        | "pending"
        | "in_progress"
        | "submitted"
        | "approved"
        | "rejected"
      task_difficulty: "easy" | "medium" | "hard" | "epic"
      task_priority: "high" | "medium" | "low" | "urgent"
      task_status: "pending" | "in_progress" | "completed" | "cancelled"
      task_type:
        | "call"
        | "meeting"
        | "follow_up"
        | "email"
        | "proposal"
        | "other"
        | "discount"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      activity_outcome: [
        "connected",
        "no_answer",
        "scheduled",
        "voicemail",
        "busy",
        "callback",
        "not_interested",
        "qualified",
        "bad_timing",
        "wrong_person",
        "unsubscribed",
      ],
      activity_type: [
        "call",
        "email",
        "meeting",
        "linkedin",
        "whatsapp",
        "other",
        "note",
      ],
      app_role: ["admin", "manager", "salesperson", "coordenador_comercial"],
      cadence_type: ["prospecting", "quote_followup"],
      cs_survey_type: ["csat", "ces"],
      deal_status: [
        "pending",
        "qualified",
        "proposal",
        "negotiation",
        "completed",
        "lost",
      ],
      expansion_opp_status: [
        "identified",
        "qualified",
        "proposed",
        "won",
        "lost",
      ],
      expansion_type: ["upsell", "cross_sell", "expansion"],
      forecast_category: [
        "commit",
        "best_case",
        "pipeline",
        "omitted",
        "closed",
      ],
      integration_health_status: ["success", "failure", "degraded", "pending"],
      integration_kind: ["database", "n8n", "mcp", "webhook", "other"],
      integration_source: ["db", "env", "secret"],
      integration_trigger: ["manual", "auto"],
      onboarding_status: ["not_started", "in_progress", "completed", "stalled"],
      qbr_frequency: ["monthly", "quarterly", "biannual", "annual"],
      renewal_status: ["upcoming", "at_risk", "renewed", "churned", "lost"],
      sales_league: ["bronze", "silver", "gold", "diamond"],
      salesperson_role: ["sdr", "closer", "hybrid"],
      support_ticket_priority: ["low", "normal", "high", "urgent"],
      support_ticket_status: ["open", "pending", "resolved", "closed"],
      task_assignment_status: [
        "pending",
        "in_progress",
        "submitted",
        "approved",
        "rejected",
      ],
      task_difficulty: ["easy", "medium", "hard", "epic"],
      task_priority: ["high", "medium", "low", "urgent"],
      task_status: ["pending", "in_progress", "completed", "cancelled"],
      task_type: [
        "call",
        "meeting",
        "follow_up",
        "email",
        "proposal",
        "other",
        "discount",
      ],
    },
  },
} as const
