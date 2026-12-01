
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "activity": {
                  Row: {
                    "created_at": string,"href": string | null,"id": string,"kind": string,"read": boolean,"text": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"href"?: string | null,"id"?: string,"kind"?: string,"read"?: boolean,"text": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"href"?: string | null,"id"?: string,"kind"?: string,"read"?: boolean,"text"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"auth_switches": {
                  Row: {
                    "id": number,"signups_open": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: number,"signups_open"?: boolean
                  }
                  Update: {
                    "id"?: number,"signups_open"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"blocks": {
                  Row: {
                    "after_id": string | null,"created_at": string,"date": string,"dur_min": number,"id": string,"kind": string,"notes": string,"project_id": string | null,"start_min": number,"status": string,"task_id": string | null,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "after_id"?: string | null,"created_at"?: string,"date": string,"dur_min": number,"id"?: string,"kind"?: string,"notes"?: string,"project_id"?: string | null,"start_min": number,"status"?: string,"task_id"?: string | null,"title": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "after_id"?: string | null,"created_at"?: string,"date"?: string,"dur_min"?: number,"id"?: string,"kind"?: string,"notes"?: string,"project_id"?: string | null,"start_min"?: number,"status"?: string,"task_id"?: string | null,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocks_after_id_fkey"
      columns: ["after_id"]
isOneToOne: false
      referencedRelation: "blocks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocks_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocks_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "tasks"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "created_at": string,"date": string,"id": string,"kind": string,"notes": string,"project_id": string | null,"start_min": number | null,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date": string,"id"?: string,"kind"?: string,"notes"?: string,"project_id"?: string | null,"start_min"?: number | null,"title": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"date"?: string,"id"?: string,"kind"?: string,"notes"?: string,"project_id"?: string | null,"start_min"?: number | null,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"files": {
                  Row: {
                    "created_at": string,"encrypted": boolean,"id": string,"iv": string | null,"mime": string,"name": string,"path": string,"project_id": string | null,"size": number,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"encrypted"?: boolean,"id"?: string,"iv"?: string | null,"mime"?: string,"name": string,"path": string,"project_id"?: string | null,"size"?: number,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Update: {
                    "created_at"?: string,"encrypted"?: boolean,"id"?: string,"iv"?: string | null,"mime"?: string,"name"?: string,"path"?: string,"project_id"?: string | null,"size"?: number,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "files_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"github_deliveries": {
                  Row: {
                    "hook_id": string,"id": string,"received_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hook_id": string,"id": string,"received_at"?: string
                  }
                  Update: {
                    "hook_id"?: string,"id"?: string,"received_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "github_deliveries_hook_id_fkey"
      columns: ["hook_id"]
isOneToOne: false
      referencedRelation: "github_hooks"
      referencedColumns: ["id"]
    }
                  ]
                },"github_hooks": {
                  Row: {
                    "created_at": string,"id": string,"last_delivery_at": string | null,"last_event": string | null,"secret": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"last_delivery_at"?: string | null,"last_event"?: string | null,"secret": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"last_delivery_at"?: string | null,"last_event"?: string | null,"secret"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"heartbeat": {
                  Row: {
                    "beat_at": string,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "beat_at"?: string,"id"?: number
                  }
                  Update: {
                    "beat_at"?: string,"id"?: number
                  }
                  Relationships: [
                    
                  ]
                },"interruptions": {
                  Row: {
                    "at": string,"block_id": string | null,"created_at": string,"id": string,"minutes": number,"note": string,"reason": string,"task_id": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"block_id"?: string | null,"created_at"?: string,"id"?: string,"minutes"?: number,"note"?: string,"reason"?: string,"task_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "at"?: string,"block_id"?: string | null,"created_at"?: string,"id"?: string,"minutes"?: number,"note"?: string,"reason"?: string,"task_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "interruptions_block_id_fkey"
      columns: ["block_id"]
isOneToOne: false
      referencedRelation: "blocks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "interruptions_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "tasks"
      referencedColumns: ["id"]
    }
                  ]
                },"known_devices": {
                  Row: {
                    "device_hash": string,"first_seen": string,"ip": string | null,"label": string,"last_seen": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "device_hash": string,"first_seen"?: string,"ip"?: string | null,"label"?: string,"last_seen"?: string,"user_id": string
                  }
                  Update: {
                    "device_hash"?: string,"first_seen"?: string,"ip"?: string | null,"label"?: string,"last_seen"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"links": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"project_id": string | null,"tags": (string)[],"title": string,"updated_at": string,"url": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"project_id"?: string | null,"tags"?: (string)[],"title": string,"updated_at"?: string,"url": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"project_id"?: string | null,"tags"?: (string)[],"title"?: string,"updated_at"?: string,"url"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "links_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"notes": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"pinned": boolean,"project_id": string | null,"tags": (string)[],"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"created_at"?: string,"id"?: string,"pinned"?: boolean,"project_id"?: string | null,"tags"?: (string)[],"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"pinned"?: boolean,"project_id"?: string | null,"tags"?: (string)[],"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notes_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"passkey_sessions": {
                  Row: {
                    "created_at": string,"session_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"session_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"session_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"people": {
                  Row: {
                    "company": string,"created_at": string,"email": string,"id": string,"last_contacted": string | null,"name": string,"next_follow_up": string | null,"notes": string,"role": string,"tags": (string)[],"updated_at": string,"url": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company"?: string,"created_at"?: string,"email"?: string,"id"?: string,"last_contacted"?: string | null,"name": string,"next_follow_up"?: string | null,"notes"?: string,"role"?: string,"tags"?: (string)[],"updated_at"?: string,"url"?: string,"user_id"?: string
                  }
                  Update: {
                    "company"?: string,"created_at"?: string,"email"?: string,"id"?: string,"last_contacted"?: string | null,"name"?: string,"next_follow_up"?: string | null,"notes"?: string,"role"?: string,"tags"?: (string)[],"updated_at"?: string,"url"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "backed_up_at": string | null,"created_at": string,"day_end": number,"day_start": number,"density": string,"focus_goal_hours": number,"full_name": string,"id": string,"idle_lock_min": number,"onboarded": boolean,"review_reminder": boolean,"rollover": string,"storage_quota": number,"title": string,"updated_at": string,"vault_check": string | null,"vault_salt": string | null,"week_start": number,"workspace_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "backed_up_at"?: string | null,"created_at"?: string,"day_end"?: number,"day_start"?: number,"density"?: string,"focus_goal_hours"?: number,"full_name"?: string,"id": string,"idle_lock_min"?: number,"onboarded"?: boolean,"review_reminder"?: boolean,"rollover"?: string,"storage_quota"?: number,"title"?: string,"updated_at"?: string,"vault_check"?: string | null,"vault_salt"?: string | null,"week_start"?: number,"workspace_name"?: string
                  }
                  Update: {
                    "backed_up_at"?: string | null,"created_at"?: string,"day_end"?: number,"day_start"?: number,"density"?: string,"focus_goal_hours"?: number,"full_name"?: string,"id"?: string,"idle_lock_min"?: number,"onboarded"?: boolean,"review_reminder"?: boolean,"rollover"?: string,"storage_quota"?: number,"title"?: string,"updated_at"?: string,"vault_check"?: string | null,"vault_salt"?: string | null,"week_start"?: number,"workspace_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"projects": {
                  Row: {
                    "created_at": string,"description": string,"due": string | null,"id": string,"key": string,"live_url": string | null,"name": string,"progress": number,"repo_url": string | null,"sort": number,"stage": number,"status": string,"tags": (string)[],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"due"?: string | null,"id"?: string,"key": string,"live_url"?: string | null,"name": string,"progress"?: number,"repo_url"?: string | null,"sort"?: number,"stage"?: number,"status"?: string,"tags"?: (string)[],"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"due"?: string | null,"id"?: string,"key"?: string,"live_url"?: string | null,"name"?: string,"progress"?: number,"repo_url"?: string | null,"sort"?: number,"stage"?: number,"status"?: string,"tags"?: (string)[],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rate_limits": {
                  Row: {
                    "bucket": string,"hits": number,"reset_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket": string,"hits": number,"reset_at": string
                  }
                  Update: {
                    "bucket"?: string,"hits"?: number,"reset_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"security_events": {
                  Row: {
                    "created_at": string,"id": string,"ip": string | null,"kind": string,"user_agent": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"ip"?: string | null,"kind": string,"user_agent"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"ip"?: string | null,"kind"?: string,"user_agent"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tasks": {
                  Row: {
                    "created_at": string,"done_at": string | null,"due": string | null,"estimate_min": number | null,"id": string,"labels": (string)[],"notes": string,"number": number,"priority": string,"project_id": string | null,"resume_at": string | null,"resume_note": string,"sort": number,"status": string,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"done_at"?: string | null,"due"?: string | null,"estimate_min"?: number | null,"id"?: string,"labels"?: (string)[],"notes"?: string,"number"?: number,"priority"?: string,"project_id"?: string | null,"resume_at"?: string | null,"resume_note"?: string,"sort"?: number,"status"?: string,"title": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"done_at"?: string | null,"due"?: string | null,"estimate_min"?: number | null,"id"?: string,"labels"?: (string)[],"notes"?: string,"number"?: number,"priority"?: string,"project_id"?: string | null,"resume_at"?: string | null,"resume_note"?: string,"sort"?: number,"status"?: string,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tasks_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"trusted_passkeys": {
                  Row: {
                    "created_at": string,"passkey_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"passkey_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"passkey_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "before_user_created":
{ Args: { "event": Json }; Returns: Json
                           },
"custom_access_token":
{ Args: { "event": Json }; Returns: Json
                           },
"hit_rate_limit":
{ Args: { "p_bucket": string,"p_max": number,"p_window_seconds": number }; Returns: number
                           },
"mark_passkey_session":
{ Args: { "p_credential": string,"p_session": string,"p_user": string }; Returns: boolean
                           },
"mfa_satisfied":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"my_storage":
{ Args: Record<PropertyKey, never>; Returns: {
              "quota": number,"used": number
            }[]
                           },
"trust_passkey":
{ Args: { "p_passkey": string,"p_user": string }; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
