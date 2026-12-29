export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      attribute_definitions: {
        Row: {
          attribute_group: string;
          icon: string | null;
          is_filterable: boolean;
          key: string;
          label: string;
          options: Json | null;
          sort_order: number;
          type: Database["public"]["Enums"]["attribute_type"];
        };
        ComputedFields: never;
        Insert: {
          attribute_group: string;
          icon?: string | null;
          is_filterable?: boolean;
          key: string;
          label: string;
          options?: Json | null;
          sort_order?: number;
          type: Database["public"]["Enums"]["attribute_type"];
        };
        Update: {
          attribute_group?: string;
          icon?: string | null;
          is_filterable?: boolean;
          key?: string;
          label?: string;
          options?: Json | null;
          sort_order?: number;
          type?: Database["public"]["Enums"]["attribute_type"];
        };
        Relationships: [];
      };
      brands: {
        Row: { created_at: string; id: string; name: string };
        ComputedFields: never;
        Insert: { created_at?: string; id?: string; name: string };
        Update: { created_at?: string; id?: string; name?: string };
        Relationships: [];
      };
      cafe_brands: {
        Row: { brand_id: string; cafe_id: string };
        ComputedFields: never;
        Insert: { brand_id: string; cafe_id: string };
        Update: { brand_id?: string; cafe_id?: string };
        Relationships: [
          {
            foreignKeyName: "cafe_brands_brand_id_fkey";
            columns: ["brand_id"];
            isOneToOne: false;
            referencedRelation: "brands";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cafe_brands_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: true;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
        ];
      };
      cafe_attributes: {
        Row: {
          attribute_key: string;
          cafe_id: string;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          attribute_key: string;
          cafe_id: string;
          value: NonNullable<Json>;
        };
        Update: {
          attribute_key?: string;
          cafe_id?: string;
          value?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "cafe_attributes_attribute_key_fkey";
            columns: ["attribute_key"];
            isOneToOne: false;
            referencedRelation: "attribute_definitions";
            referencedColumns: ["key"];
          },
          {
            foreignKeyName: "cafe_attributes_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: false;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
        ];
      };
      cafe_hours: {
        Row: {
          cafe_id: string;
          closes_at: string;
          id: string;
          opens_at: string;
          weekday: number;
        };
        ComputedFields: never;
        Insert: {
          cafe_id: string;
          closes_at: string;
          id?: string;
          opens_at: string;
          weekday: number;
        };
        Update: {
          cafe_id?: string;
          closes_at?: string;
          id?: string;
          opens_at?: string;
          weekday?: number;
        };
        Relationships: [
          {
            foreignKeyName: "cafe_hours_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: false;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
        ];
      };
      cafe_managers: {
        Row: { added_by: string | null; cafe_id: string; created_at: string; user_id: string };
        ComputedFields: never;
        Insert: { added_by?: string | null; cafe_id: string; created_at?: string; user_id: string };
        Update: { added_by?: string | null; cafe_id?: string; created_at?: string; user_id?: string };
        Relationships: [
          {
            foreignKeyName: "cafe_managers_added_by_fkey";
            columns: ["added_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cafe_managers_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: false;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cafe_managers_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      cafe_plans: {
        Row: { cafe_id: string; plan_key: string };
        ComputedFields: never;
        Insert: { cafe_id: string; plan_key: string };
        Update: { cafe_id?: string; plan_key?: string };
        Relationships: [
          {
            foreignKeyName: "cafe_plans_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: true;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cafe_plans_plan_key_fkey";
            columns: ["plan_key"];
            isOneToOne: false;
            referencedRelation: "plans";
            referencedColumns: ["key"];
          },
        ];
      };
      cafe_special_days: {
        Row: {
          cafe_id: string;
          note: string | null;
          on_date: string;
          shifts: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          cafe_id: string;
          note?: string | null;
          on_date: string;
          shifts?: NonNullable<Json>;
        };
        Update: {
          cafe_id?: string;
          note?: string | null;
          on_date?: string;
          shifts?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "cafe_special_days_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: false;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
        ];
      };
      cafe_stats: {
        Row: { cafe_id: string; event: string; on_date: string; total: number };
        ComputedFields: never;
        Insert: { cafe_id: string; event: string; on_date: string; total?: number };
        Update: { cafe_id?: string; event?: string; on_date?: string; total?: number };
        Relationships: [
          {
            foreignKeyName: "cafe_stats_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: false;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
        ];
      };
      cafe_suggestions: {
        Row: {
          cafe_id: string;
          created_at: string;
          id: string;
          message: string | null;
          reviewed_at: string | null;
          status: string;
          topic: string;
        };
        ComputedFields: never;
        Insert: {
          cafe_id: string;
          created_at?: string;
          id?: string;
          message?: string | null;
          reviewed_at?: string | null;
          status?: string;
          topic: string;
        };
        Update: {
          cafe_id?: string;
          created_at?: string;
          id?: string;
          message?: string | null;
          reviewed_at?: string | null;
          status?: string;
          topic?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cafe_suggestions_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: false;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
        ];
      };
      new_cafe_suggestions: {
        Row: {
          area: string;
          created_at: string;
          id: string;
          instagram: string | null;
          name: string;
          reviewed_at: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          area: string;
          created_at?: string;
          id?: string;
          instagram?: string | null;
          name: string;
          reviewed_at?: string | null;
          status?: string;
        };
        Update: {
          area?: string;
          created_at?: string;
          id?: string;
          instagram?: string | null;
          name?: string;
          reviewed_at?: string | null;
          status?: string;
        };
        Relationships: [];
      };
      search_stats: {
        Row: { event: string; on_date: string; term: string; total: number };
        ComputedFields: never;
        Insert: { event: string; on_date: string; term: string; total?: number };
        Update: { event?: string; on_date?: string; term?: string; total?: number };
        Relationships: [];
      };
      cafe_styles: {
        Row: {
          cafe_id: string;
          logo_path: string | null;
          style: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cafe_id: string;
          logo_path?: string | null;
          style?: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          cafe_id?: string;
          logo_path?: string | null;
          style?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cafe_styles_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: true;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
        ];
      };
      cafes: {
        Row: {
          address: string | null;
          city: string;
          created_at: string;
          description: string | null;
          id: string;
          instagram: string | null;
          is_published: boolean;
          lat: number | null;
          lng: number | null;
          location: unknown;
          name: string;
          neighborhood: string | null;
          phone: string | null;
          price_level: number | null;
          slug: string;
          status: Database["public"]["Enums"]["cafe_status"];
          updated_at: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          city?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          instagram?: string | null;
          is_published?: boolean;
          lat?: never;
          lng?: never;
          location: unknown;
          name: string;
          neighborhood?: string | null;
          phone?: string | null;
          price_level?: number | null;
          slug: string;
          status?: Database["public"]["Enums"]["cafe_status"];
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          address?: string | null;
          city?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          instagram?: string | null;
          is_published?: boolean;
          lat?: never;
          lng?: never;
          location?: unknown;
          name?: string;
          neighborhood?: string | null;
          phone?: string | null;
          price_level?: number | null;
          slug?: string;
          status?: Database["public"]["Enums"]["cafe_status"];
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [];
      };
      happening_kinds: {
        Row: {
          color: string;
          default_when: string;
          hint: string | null;
          hook: string;
          icon: string | null;
          key: string;
          label: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          color?: string;
          default_when?: string;
          hint?: string | null;
          hook?: string;
          icon?: string | null;
          key: string;
          label: string;
          sort_order?: number;
        };
        Update: {
          color?: string;
          default_when?: string;
          hint?: string | null;
          hook?: string;
          icon?: string | null;
          key?: string;
          label?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      happenings: {
        Row: {
          cafe_id: string;
          created_at: string;
          description: string | null;
          ends_at: string | null;
          ends_on: string | null;
          id: string;
          is_published: boolean;
          kind: string;
          link: string | null;
          price_mxn: number | null;
          starts_at: string | null;
          starts_on: string;
          title: string;
          updated_at: string;
          weekdays: number[];
        };
        ComputedFields: never;
        Insert: {
          cafe_id: string;
          created_at?: string;
          description?: string | null;
          ends_at?: string | null;
          ends_on?: string | null;
          id?: string;
          is_published?: boolean;
          kind: string;
          link?: string | null;
          price_mxn?: number | null;
          starts_at?: string | null;
          starts_on: string;
          title: string;
          updated_at?: string;
          weekdays?: number[];
        };
        Update: {
          cafe_id?: string;
          created_at?: string;
          description?: string | null;
          ends_at?: string | null;
          ends_on?: string | null;
          id?: string;
          is_published?: boolean;
          kind?: string;
          link?: string | null;
          price_mxn?: number | null;
          starts_at?: string | null;
          starts_on?: string;
          title?: string;
          updated_at?: string;
          weekdays?: number[];
        };
        Relationships: [
          {
            foreignKeyName: "happenings_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: false;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "happenings_kind_fkey";
            columns: ["kind"];
            isOneToOne: false;
            referencedRelation: "happening_kinds";
            referencedColumns: ["key"];
          },
        ];
      };
      menu_categories: {
        Row: {
          key: string;
          label: string;
          parent_key: string | null;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          key: string;
          label: string;
          parent_key?: string | null;
          sort_order?: number;
        };
        Update: {
          key?: string;
          label?: string;
          parent_key?: string | null;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "menu_categories_parent_key_fkey";
            columns: ["parent_key"];
            isOneToOne: false;
            referencedRelation: "menu_categories";
            referencedColumns: ["key"];
          },
        ];
      };
      menu_item_prices: {
        Row: {
          created_at: string;
          id: string;
          menu_item_id: string;
          price_mxn: number;
          size_label: string;
          valid_from: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          menu_item_id: string;
          price_mxn: number;
          size_label?: string;
          valid_from?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          menu_item_id?: string;
          price_mxn?: number;
          size_label?: string;
          valid_from?: string;
        };
        Relationships: [
          {
            foreignKeyName: "menu_item_prices_menu_item_id_fkey";
            columns: ["menu_item_id"];
            isOneToOne: false;
            referencedRelation: "menu_items";
            referencedColumns: ["id"];
          },
        ];
      };
      menu_items: {
        Row: {
          available_from: string | null;
          available_until: string | null;
          cafe_id: string;
          category_key: string;
          created_at: string;
          description: string | null;
          id: string;
          is_available: boolean;
          name: string;
          sort_order: number;
          tags: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          available_from?: string | null;
          available_until?: string | null;
          cafe_id: string;
          category_key: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_available?: boolean;
          name: string;
          sort_order?: number;
          tags?: string[];
          updated_at?: string;
        };
        Update: {
          available_from?: string | null;
          available_until?: string | null;
          cafe_id?: string;
          category_key?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_available?: boolean;
          name?: string;
          sort_order?: number;
          tags?: string[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "menu_items_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: false;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "menu_items_category_key_fkey";
            columns: ["category_key"];
            isOneToOne: false;
            referencedRelation: "menu_categories";
            referencedColumns: ["key"];
          },
        ];
      };
      badge_awards: {
        Row: {
          badge_id: string;
          created_at: string;
          earned_on: string;
          user_id: string;
          visit_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          badge_id: string;
          created_at?: string;
          earned_on: string;
          user_id?: string;
          visit_id?: string | null;
        };
        Update: {
          badge_id?: string;
          created_at?: string;
          earned_on?: string;
          user_id?: string;
          visit_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "badge_awards_badge_id_fkey";
            columns: ["badge_id"];
            isOneToOne: false;
            referencedRelation: "badges";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "badge_awards_visit_id_fkey";
            columns: ["visit_id"];
            isOneToOne: false;
            referencedRelation: "visits";
            referencedColumns: ["id"];
          },
        ];
      };
      badges: {
        Row: {
          created_at: string;
          ends_on: string | null;
          hint: string | null;
          id: string;
          image_path: string | null;
          is_active: boolean;
          look: Json;
          name: string;
          rule: Json;
          sort_order: number;
          starts_on: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ends_on?: string | null;
          hint?: string | null;
          id?: string;
          image_path?: string | null;
          is_active?: boolean;
          look?: Json;
          name: string;
          rule: Json;
          sort_order?: number;
          starts_on?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          ends_on?: string | null;
          hint?: string | null;
          id?: string;
          image_path?: string | null;
          is_active?: boolean;
          look?: Json;
          name?: string;
          rule?: Json;
          sort_order?: number;
          starts_on?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      moods: {
        Row: {
          emoji: string;
          key: string;
          label: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          emoji: string;
          key: string;
          label: string;
          sort_order?: number;
        };
        Update: {
          emoji?: string;
          key?: string;
          label?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      photos: {
        Row: {
          cafe_id: string | null;
          caption: string | null;
          created_at: string;
          id: string;
          is_public: boolean;
          owner_id: string;
          owner_type: Database["public"]["Enums"]["photo_owner"];
          public_path: string | null;
          share_status: Database["public"]["Enums"]["photo_share"];
          sort_order: number;
          storage_path: string;
        };
        ComputedFields: never;
        Insert: {
          cafe_id?: string | null;
          caption?: string | null;
          created_at?: string;
          id?: string;
          is_public?: boolean;
          owner_id: string;
          owner_type: Database["public"]["Enums"]["photo_owner"];
          public_path?: string | null;
          share_status?: Database["public"]["Enums"]["photo_share"];
          sort_order?: number;
          storage_path: string;
        };
        Update: {
          cafe_id?: string | null;
          caption?: string | null;
          created_at?: string;
          id?: string;
          is_public?: boolean;
          owner_id?: string;
          owner_type?: Database["public"]["Enums"]["photo_owner"];
          public_path?: string | null;
          share_status?: Database["public"]["Enums"]["photo_share"];
          sort_order?: number;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "photos_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: false;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
        ];
      };
      plans: {
        Row: { features: string[]; key: string; label: string; sort_order: number };
        ComputedFields: never;
        Insert: { features?: string[]; key: string; label: string; sort_order?: number };
        Update: { features?: string[]; key?: string; label?: string; sort_order?: number };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string | null;
          id: string;
          instagram: string | null;
          is_admin: boolean;
          request_note: string | null;
          status: Database["public"]["Enums"]["access_status"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name?: string | null;
          id: string;
          instagram?: string | null;
          is_admin?: boolean;
          request_note?: string | null;
          status?: Database["public"]["Enums"]["access_status"];
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          id?: string;
          instagram?: string | null;
          is_admin?: boolean;
          request_note?: string | null;
          status?: Database["public"]["Enums"]["access_status"];
        };
        Relationships: [];
      };
      rating_dimensions: {
        Row: {
          key: string;
          label: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          key: string;
          label: string;
          sort_order?: number;
        };
        Update: {
          key?: string;
          label?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      tastings: {
        Row: {
          acidity: number | null;
          body: number | null;
          flavor_notes: string[];
          free_name: string | null;
          id: string;
          menu_item_id: string | null;
          notes: string | null;
          score: number;
          sort_order: number;
          sweetness: number | null;
          visit_id: string;
          would_order_again: boolean | null;
        };
        ComputedFields: never;
        Insert: {
          acidity?: number | null;
          body?: number | null;
          flavor_notes?: string[];
          free_name?: string | null;
          id?: string;
          menu_item_id?: string | null;
          notes?: string | null;
          score: number;
          sort_order?: number;
          sweetness?: number | null;
          visit_id: string;
          would_order_again?: boolean | null;
        };
        Update: {
          acidity?: number | null;
          body?: number | null;
          flavor_notes?: string[];
          free_name?: string | null;
          id?: string;
          menu_item_id?: string | null;
          notes?: string | null;
          score?: number;
          sort_order?: number;
          sweetness?: number | null;
          visit_id?: string;
          would_order_again?: boolean | null;
        };
        Relationships: [
          {
            foreignKeyName: "tastings_menu_item_id_fkey";
            columns: ["menu_item_id"];
            isOneToOne: false;
            referencedRelation: "menu_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tastings_visit_id_fkey";
            columns: ["visit_id"];
            isOneToOne: false;
            referencedRelation: "visits";
            referencedColumns: ["id"];
          },
        ];
      };
      visit_ratings: {
        Row: {
          dimension_key: string;
          score: number;
          visit_id: string;
        };
        ComputedFields: never;
        Insert: {
          dimension_key: string;
          score: number;
          visit_id: string;
        };
        Update: {
          dimension_key?: string;
          score?: number;
          visit_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "visit_ratings_dimension_key_fkey";
            columns: ["dimension_key"];
            isOneToOne: false;
            referencedRelation: "rating_dimensions";
            referencedColumns: ["key"];
          },
          {
            foreignKeyName: "visit_ratings_visit_id_fkey";
            columns: ["visit_id"];
            isOneToOne: false;
            referencedRelation: "visits";
            referencedColumns: ["id"];
          },
        ];
      };
      visits: {
        Row: {
          cafe_id: string;
          companions: string | null;
          created_at: string;
          id: string;
          mood: string | null;
          notes: string | null;
          spent_mxn: number | null;
          updated_at: string;
          user_id: string;
          visited_at: string;
          weather: string | null;
        };
        ComputedFields: never;
        Insert: {
          cafe_id: string;
          companions?: string | null;
          created_at?: string;
          id?: string;
          mood?: string | null;
          notes?: string | null;
          spent_mxn?: number | null;
          updated_at?: string;
          user_id?: string;
          visited_at?: string;
          weather?: string | null;
        };
        Update: {
          cafe_id?: string;
          companions?: string | null;
          created_at?: string;
          id?: string;
          mood?: string | null;
          notes?: string | null;
          spent_mxn?: number | null;
          updated_at?: string;
          user_id?: string;
          visited_at?: string;
          weather?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "visits_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: false;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "visits_mood_fkey";
            columns: ["mood"];
            isOneToOne: false;
            referencedRelation: "moods";
            referencedColumns: ["key"];
          },
        ];
      };
    };
    Views: {
      menu_item_current_prices: {
        Row: {
          id: string;
          menu_item_id: string;
          price_mxn: number;
          size_label: string;
          valid_from: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "menu_item_prices_menu_item_id_fkey";
            columns: ["menu_item_id"];
            isOneToOne: false;
            referencedRelation: "menu_items";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      cafe_has_feature: { Args: { p_cafe_id: string; p_feature: string }; Returns: boolean };
      cafe_is_visible: { Args: { p_cafe_id: string }; Returns: boolean };
      cafe_ratings: {
        Args: Record<PropertyKey, never>;
        Returns: { average: number; cafe_id: string; people: number }[];
      };
      claim_loyalty_transfer: { Args: { p_token: string }; Returns: undefined };
      delete_requests: { Args: { p_user_ids: string[] }; Returns: number };
      give_loyalty_stamp: { Args: { p_cafe_id: string; p_code: string }; Returns: Json };
      has_access: { Args: Record<PropertyKey, never>; Returns: boolean };
      add_cafe_member: { Args: { p_cafe_id: string; p_email: string }; Returns: undefined };
      cafe_team: {
        Args: { p_cafe_id: string };
        Returns: { display_name: string | null; email: string | null; is_lead: boolean; user_id: string }[];
      };
      remove_cafe_member: { Args: { p_cafe_id: string; p_user_id: string }; Returns: undefined };
      suggest_cafe: { Args: { p_area: string; p_instagram: string | null; p_name: string }; Returns: string };
      suggest_change: { Args: { p_cafe_id: string; p_message: string | null; p_topic: string }; Returns: string };
      track_search: { Args: { p_event: string; p_term: string }; Returns: undefined };
      track_cafe_event: { Args: { p_cafe_id: string; p_event: string }; Returns: undefined };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      join_loyalty: { Args: { p_cafe_id: string; p_name: string }; Returns: undefined };
      link_cafes: { Args: { p_brand_name: string; p_cafe_id: string; p_other_id: string }; Returns: undefined };
      unlink_cafe: { Args: { p_cafe_id: string }; Returns: undefined };
      list_loyalty_programs: { Args: Record<PropertyKey, never>; Returns: Json };
      list_shared_photos: {
        Args: Record<PropertyKey, never>;
        Returns: {
          author_name: string | null;
          cafe_id: string;
          cafe_name: string;
          created_at: string;
          id: string;
          public_path: string | null;
          share_status: Database["public"]["Enums"]["photo_share"];
          storage_path: string;
        }[];
      };
      list_users: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          display_name: string | null;
          email: string | null;
          id: string;
          instagram: string | null;
          is_admin: boolean;
          last_sign_in_at: string | null;
          request_note: string | null;
          status: Database["public"]["Enums"]["access_status"];
          visit_count: number;
        }[];
      };
      loyalty_customer: { Args: { p_cafe_id: string; p_code: string }; Returns: Json };
      loyalty_desk: { Args: { p_cafe_id: string }; Returns: Json };
      manages_cafe: { Args: { p_cafe_id: string }; Returns: boolean };
      manages_cafe_file: { Args: { p_name: string }; Returns: boolean };
      my_access: { Args: Record<PropertyKey, never>; Returns: string | null };
      my_loyalty: { Args: Record<PropertyKey, never>; Returns: Json };
      my_loyalty_code: { Args: Record<PropertyKey, never>; Returns: Json };
      owns_visit: { Args: { p_visit_id: string }; Returns: boolean };
      owns_visit_file: { Args: { p_name: string }; Returns: boolean };
      ping: { Args: Record<PropertyKey, never>; Returns: string };
      replace_cafe_attributes: {
        Args: { p_attributes: Json; p_cafe_id: string };
        Returns: undefined;
      };
      replace_cafe_hours: {
        Args: { p_cafe_id: string; p_hours: Json };
        Returns: undefined;
      };
      replace_cafe_special_days: {
        Args: { p_cafe_id: string; p_days: Json; p_from: string };
        Returns: undefined;
      };
      requests_open: { Args: Record<PropertyKey, never>; Returns: boolean };
      review_photo: { Args: { p_photo_id: string; p_public_path?: string; p_publish: boolean }; Returns: undefined };
      redeem_loyalty_reward: { Args: { p_cafe_id: string; p_code: string; p_reward_id: string }; Returns: undefined };
      save_loyalty_program: { Args: { p_cafe_id: string; p_program: Json }; Returns: undefined };
      save_menu_items: { Args: { p_cafe_id: string; p_items: Json }; Returns: string[] };
      save_visit: {
        Args: { p_ratings: Json; p_tastings: Json; p_visit: Json };
        Returns: string;
      };
      set_cafe_manager: {
        Args: { p_cafe_id: string; p_manages: boolean; p_user_id: string };
        Returns: undefined;
      };
      set_user_access: {
        Args: { p_status: Database["public"]["Enums"]["access_status"]; p_user_id: string };
        Returns: undefined;
      };
      start_loyalty_transfer: { Args: Record<PropertyKey, never>; Returns: string | null };
      undo_loyalty_stamp: { Args: { p_visit_id: string }; Returns: undefined };
    };
    Enums: {
      access_status: "pending" | "approved" | "blocked";
      attribute_type: "boolean" | "enum" | "number" | "text";
      cafe_status: "active" | "temporarily_closed" | "closed";
      photo_owner: "cafe" | "menu_item" | "visit" | "happening";
      photo_share: "private" | "proposed" | "published" | "declined";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      access_status: ["pending", "approved", "blocked"],
      attribute_type: ["boolean", "enum", "number", "text"],
      cafe_status: ["active", "temporarily_closed", "closed"],
      photo_owner: ["cafe", "menu_item", "visit", "happening"],
      photo_share: ["private", "proposed", "published", "declined"],
    },
  },
} as const;
