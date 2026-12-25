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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      events: {
        Row: {
          id: string
          title: string
          description: string
          starts_at: string
          ends_at: string | null
          category: string
          venue: string
          city: string
          price_kes: number
          cover_image_url: string | null
          is_published: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          description?: string
          starts_at: string
          ends_at?: string | null
          category?: string
          venue: string
          city: string
          price_kes?: number
          cover_image_url?: string | null
          is_published?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          description?: string
          starts_at?: string
          ends_at?: string | null
          category?: string
          venue?: string
          city?: string
          price_kes?: number
          cover_image_url?: string | null
          is_published?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      event_payments: {
        Row: {
          id: string
          event_id: string | null
          event_title: string
          source: string
          buyer_name: string | null
          phone: string
          quantity: number
          amount: number
          status: string
          checkout_request_id: string | null
          merchant_request_id: string | null
          mpesa_receipt: string | null
          result_desc: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          event_id?: string | null
          event_title: string
          source?: string
          buyer_name?: string | null
          phone: string
          quantity?: number
          amount: number
          status?: string
          checkout_request_id?: string | null
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          result_desc?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          event_id?: string | null
          event_title?: string
          source?: string
          buyer_name?: string | null
          phone?: string
          quantity?: number
          amount?: number
          status?: string
          checkout_request_id?: string | null
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          result_desc?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      event_radar_cache: {
        Row: {
          query_key: string
          query: string
          events: Json
          updated_at: string
        }
        Insert: {
          query_key: string
          query: string
          events?: Json
          updated_at?: string
        }
        Update: {
          query_key?: string
          query?: string
          events?: Json
          updated_at?: string
        }
        Relationships: []
      }
      event_submissions: {
        Row: {
          category: string
          city: string
          contact_email: string
          cover_image_url: string | null
          created_at: string
          description: string
          ends_at: string | null
          format: string
          id: string
          organizer_name: string
          price_max: number | null
          price_min: number | null
          price_type: string
          review_note: string | null
          source: string | null
          source_event_id: string | null
          source_last_seen_at: string | null
          starts_at: string
          status: string
          ticket_url: string | null
          title: string
          updated_at: string
          venue: string
        }
        Insert: {
          category: string
          city: string
          contact_email: string
          cover_image_url?: string | null
          created_at?: string
          description: string
          ends_at?: string | null
          format?: string
          id?: string
          organizer_name: string
          price_max?: number | null
          price_min?: number | null
          price_type?: string
          review_note?: string | null
          source?: string | null
          source_event_id?: string | null
          source_last_seen_at?: string | null
          starts_at: string
          status?: string
          ticket_url?: string | null
          title: string
          updated_at?: string
          venue: string
        }
        Update: {
          category?: string
          city?: string
          contact_email?: string
          cover_image_url?: string | null
          created_at?: string
          description?: string
          ends_at?: string | null
          format?: string
          id?: string
          organizer_name?: string
          price_max?: number | null
          price_min?: number | null
          price_type?: string
          review_note?: string | null
          source?: string | null
          source_event_id?: string | null
          source_last_seen_at?: string | null
          starts_at?: string
          status?: string
          ticket_url?: string | null
          title?: string
          updated_at?: string
          venue?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: number
          announcement_enabled: boolean
          announcement_text: string
          announcement_link: string | null
          maintenance_mode: boolean
          maintenance_message: string
          live_crawl_enabled: boolean
          whatsapp_number: string | null
          contact_email: string | null
          updated_at: string
        }
        Insert: {
          id?: number
          announcement_enabled?: boolean
          announcement_text?: string
          announcement_link?: string | null
          maintenance_mode?: boolean
          maintenance_message?: string
          live_crawl_enabled?: boolean
          whatsapp_number?: string | null
          contact_email?: string | null
          updated_at?: string
        }
        Update: {
          id?: number
          announcement_enabled?: boolean
          announcement_text?: string
          announcement_link?: string | null
          maintenance_mode?: boolean
          maintenance_message?: string
          live_crawl_enabled?: boolean
          whatsapp_number?: string | null
          contact_email?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      saved_events: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          event_date: string | null
          id: string
          location: string | null
          notes: string | null
          price_label: string | null
          source_url: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          event_date?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          price_label?: string | null
          source_url?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          event_date?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          price_label?: string | null
          source_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
