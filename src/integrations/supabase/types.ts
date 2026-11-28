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
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          created_at: string
          details: string | null
          id: string
          ip_address: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: string | null
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: string | null
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      ad_performance: {
        Row: {
          ad_type: string
          clicks: number
          completions: number
          created_at: string
          creator_id: string
          id: string
          impressions: number
          period_end: string
          period_start: string
          placement_id: string | null
          revenue: number
          video_id: string
          viewer_dropoff_rate: number
        }
        Insert: {
          ad_type?: string
          clicks?: number
          completions?: number
          created_at?: string
          creator_id: string
          id?: string
          impressions?: number
          period_end?: string
          period_start?: string
          placement_id?: string | null
          revenue?: number
          video_id: string
          viewer_dropoff_rate?: number
        }
        Update: {
          ad_type?: string
          clicks?: number
          completions?: number
          created_at?: string
          creator_id?: string
          id?: string
          impressions?: number
          period_end?: string
          period_start?: string
          placement_id?: string | null
          revenue?: number
          video_id?: string
          viewer_dropoff_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "ad_performance_placement_id_fkey"
            columns: ["placement_id"]
            isOneToOne: false
            referencedRelation: "ad_placements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_performance_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_placements: {
        Row: {
          ad_type: string
          confidence_score: number
          created_at: string
          id: string
          is_active: boolean
          position_seconds: number
          reason: string
          updated_at: string
          video_id: string
        }
        Insert: {
          ad_type?: string
          confidence_score?: number
          created_at?: string
          id?: string
          is_active?: boolean
          position_seconds?: number
          reason?: string
          updated_at?: string
          video_id: string
        }
        Update: {
          ad_type?: string
          confidence_score?: number
          created_at?: string
          id?: string
          is_active?: boolean
          position_seconds?: number
          reason?: string
          updated_at?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_placements_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          is_active: boolean
          message: string
          title: string
          type: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          message: string
          title: string
          type?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          message?: string
          title?: string
          type?: string
        }
        Relationships: []
      }
      assignment_submissions: {
        Row: {
          assignment_id: string
          feedback: string | null
          file_url: string | null
          grade: string | null
          id: string
          marks_obtained: number | null
          status: string | null
          submission_link: string | null
          submission_text: string | null
          submitted_at: string
          user_id: string
        }
        Insert: {
          assignment_id: string
          feedback?: string | null
          file_url?: string | null
          grade?: string | null
          id?: string
          marks_obtained?: number | null
          status?: string | null
          submission_link?: string | null
          submission_text?: string | null
          submitted_at?: string
          user_id: string
        }
        Update: {
          assignment_id?: string
          feedback?: string | null
          file_url?: string | null
          grade?: string | null
          id?: string
          marks_obtained?: number | null
          status?: string | null
          submission_link?: string | null
          submission_text?: string | null
          submitted_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "course_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      audience_heatmap: {
        Row: {
          avg_retention: number
          id: string
          replay_count: number
          segment_end: number
          segment_start: number
          updated_at: string
          video_id: string
          view_count: number
        }
        Insert: {
          avg_retention?: number
          id?: string
          replay_count?: number
          segment_end?: number
          segment_start?: number
          updated_at?: string
          video_id: string
          view_count?: number
        }
        Update: {
          avg_retention?: number
          id?: string
          replay_count?: number
          segment_end?: number
          segment_start?: number
          updated_at?: string
          video_id?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "audience_heatmap_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      audio_library: {
        Row: {
          artist: string
          audio_url: string
          created_at: string
          download_count: number
          duration: string | null
          genre: string
          id: string
          is_active: boolean
          mood: string
          title: string
          type: string
          uploaded_by: string | null
        }
        Insert: {
          artist?: string
          audio_url: string
          created_at?: string
          download_count?: number
          duration?: string | null
          genre?: string
          id?: string
          is_active?: boolean
          mood?: string
          title: string
          type?: string
          uploaded_by?: string | null
        }
        Update: {
          artist?: string
          audio_url?: string
          created_at?: string
          download_count?: number
          duration?: string | null
          genre?: string
          id?: string
          is_active?: boolean
          mood?: string
          title?: string
          type?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      auto_clips: {
        Row: {
          created_at: string
          description: string | null
          duration: string | null
          end_time_seconds: number
          id: string
          published_short_id: string | null
          source_video_id: string
          start_time_seconds: number
          status: string
          title: string
          updated_at: string
          user_id: string
          views: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          duration?: string | null
          end_time_seconds?: number
          id?: string
          published_short_id?: string | null
          source_video_id: string
          start_time_seconds?: number
          status?: string
          title: string
          updated_at?: string
          user_id: string
          views?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          duration?: string | null
          end_time_seconds?: number
          id?: string
          published_short_id?: string | null
          source_video_id?: string
          start_time_seconds?: number
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "auto_clips_published_short_id_fkey"
            columns: ["published_short_id"]
            isOneToOne: false
            referencedRelation: "shorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auto_clips_source_video_id_fkey"
            columns: ["source_video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      banned_entries: {
        Row: {
          banned_by: string | null
          created_at: string
          id: string
          reason: string | null
          type: string
          value: string
        }
        Insert: {
          banned_by?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          type?: string
          value: string
        }
        Update: {
          banned_by?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          type?: string
          value?: string
        }
        Relationships: []
      }
      banner_ads: {
        Row: {
          advertiser_email: string | null
          advertiser_name: string | null
          banner_size: string
          budget: number | null
          campaign_name: string | null
          click_url: string
          clicks: number
          created_at: string
          created_by: string | null
          description: string | null
          end_date: string | null
          html_content: string | null
          id: string
          image_url: string | null
          impression_limit: number | null
          impressions: number
          is_active: boolean
          placement: string
          priority: number
          start_date: string | null
          status: string
          title: string
          updated_at: string
          weight: number
        }
        Insert: {
          advertiser_email?: string | null
          advertiser_name?: string | null
          banner_size?: string
          budget?: number | null
          campaign_name?: string | null
          click_url?: string
          clicks?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          html_content?: string | null
          id?: string
          image_url?: string | null
          impression_limit?: number | null
          impressions?: number
          is_active?: boolean
          placement?: string
          priority?: number
          start_date?: string | null
          status?: string
          title: string
          updated_at?: string
          weight?: number
        }
        Update: {
          advertiser_email?: string | null
          advertiser_name?: string | null
          banner_size?: string
          budget?: number | null
          campaign_name?: string | null
          click_url?: string
          clicks?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          html_content?: string | null
          id?: string
          image_url?: string | null
          impression_limit?: number | null
          impressions?: number
          is_active?: boolean
          placement?: string
          priority?: number
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
          weight?: number
        }
        Relationships: []
      }
      banner_clicks: {
        Row: {
          banner_id: string
          created_at: string
          id: string
          ip_address: string | null
          page_url: string | null
          user_id: string | null
        }
        Insert: {
          banner_id: string
          created_at?: string
          id?: string
          ip_address?: string | null
          page_url?: string | null
          user_id?: string | null
        }
        Update: {
          banner_id?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          page_url?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "banner_clicks_banner_id_fkey"
            columns: ["banner_id"]
            isOneToOne: false
            referencedRelation: "banner_ads"
            referencedColumns: ["id"]
          },
        ]
      }
      banner_impressions: {
        Row: {
          banner_id: string
          created_at: string
          id: string
          ip_address: string | null
          page_url: string | null
          user_id: string | null
        }
        Insert: {
          banner_id: string
          created_at?: string
          id?: string
          ip_address?: string | null
          page_url?: string | null
          user_id?: string | null
        }
        Update: {
          banner_id?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          page_url?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "banner_impressions_banner_id_fkey"
            columns: ["banner_id"]
            isOneToOne: false
            referencedRelation: "banner_ads"
            referencedColumns: ["id"]
          },
        ]
      }
      boost_campaigns: {
        Row: {
          admin_note: string | null
          budget_spent: number
          clicks: number
          commission_rate: number
          content_id: string
          content_title: string
          content_type: string
          created_at: string
          daily_budget: number
          duration_days: number
          end_date: string | null
          engagements: number
          goal: string
          id: string
          impressions: number
          payment_amount: number
          payment_method: string | null
          payment_status: string
          pricing_model: string
          rejected_reason: string | null
          start_date: string | null
          status: string
          target_age_groups: string[] | null
          target_countries: string[] | null
          target_devices: string[] | null
          target_interests: string[] | null
          target_languages: string[] | null
          total_budget: number
          updated_at: string
          user_id: string
          views: number
        }
        Insert: {
          admin_note?: string | null
          budget_spent?: number
          clicks?: number
          commission_rate?: number
          content_id: string
          content_title?: string
          content_type?: string
          created_at?: string
          daily_budget?: number
          duration_days?: number
          end_date?: string | null
          engagements?: number
          goal?: string
          id?: string
          impressions?: number
          payment_amount?: number
          payment_method?: string | null
          payment_status?: string
          pricing_model?: string
          rejected_reason?: string | null
          start_date?: string | null
          status?: string
          target_age_groups?: string[] | null
          target_countries?: string[] | null
          target_devices?: string[] | null
          target_interests?: string[] | null
          target_languages?: string[] | null
          total_budget?: number
          updated_at?: string
          user_id: string
          views?: number
        }
        Update: {
          admin_note?: string | null
          budget_spent?: number
          clicks?: number
          commission_rate?: number
          content_id?: string
          content_title?: string
          content_type?: string
          created_at?: string
          daily_budget?: number
          duration_days?: number
          end_date?: string | null
          engagements?: number
          goal?: string
          id?: string
          impressions?: number
          payment_amount?: number
          payment_method?: string | null
          payment_status?: string
          pricing_model?: string
          rejected_reason?: string | null
          start_date?: string | null
          status?: string
          target_age_groups?: string[] | null
          target_countries?: string[] | null
          target_devices?: string[] | null
          target_interests?: string[] | null
          target_languages?: string[] | null
          total_budget?: number
          updated_at?: string
          user_id?: string
          views?: number
        }
        Relationships: []
      }
      boost_payments: {
        Row: {
          amount: number
          campaign_id: string
          created_at: string
          id: string
          method: string
          reference_number: string | null
          status: string
          user_id: string
        }
        Insert: {
          amount: number
          campaign_id: string
          created_at?: string
          id?: string
          method?: string
          reference_number?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          campaign_id?: string
          created_at?: string
          id?: string
          method?: string
          reference_number?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "boost_payments_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "boost_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      bundle_courses: {
        Row: {
          bundle_id: string
          course_id: string
          created_at: string | null
          id: string
        }
        Insert: {
          bundle_id: string
          course_id: string
          created_at?: string | null
          id?: string
        }
        Update: {
          bundle_id?: string
          course_id?: string
          created_at?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundle_courses_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "course_bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      bundle_purchases: {
        Row: {
          amount_paid: number
          bundle_id: string
          id: string
          purchased_at: string | null
          user_id: string
        }
        Insert: {
          amount_paid?: number
          bundle_id: string
          id?: string
          purchased_at?: string | null
          user_id: string
        }
        Update: {
          amount_paid?: number
          bundle_id?: string
          id?: string
          purchased_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundle_purchases_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "course_bundles"
            referencedColumns: ["id"]
          },
        ]
      }
      certificates: {
        Row: {
          certificate_code: string
          course_id: string
          course_title: string
          created_at: string
          id: string
          instructor_name: string
          instructor_signature: string | null
          issued_at: string
          user_id: string
          user_name: string
        }
        Insert: {
          certificate_code?: string
          course_id: string
          course_title?: string
          created_at?: string
          id?: string
          instructor_name?: string
          instructor_signature?: string | null
          issued_at?: string
          user_id: string
          user_name?: string
        }
        Update: {
          certificate_code?: string
          course_id?: string
          course_title?: string
          created_at?: string
          id?: string
          instructor_name?: string
          instructor_signature?: string | null
          issued_at?: string
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_entries: {
        Row: {
          challenge_id: string
          created_at: string | null
          description: string | null
          id: string
          status: string | null
          title: string
          user_id: string
          video_id: string | null
          votes: number | null
        }
        Insert: {
          challenge_id: string
          created_at?: string | null
          description?: string | null
          id?: string
          status?: string | null
          title: string
          user_id: string
          video_id?: string | null
          votes?: number | null
        }
        Update: {
          challenge_id?: string
          created_at?: string | null
          description?: string | null
          id?: string
          status?: string | null
          title?: string
          user_id?: string
          video_id?: string | null
          votes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "challenge_entries_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "creator_challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_entries_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_votes: {
        Row: {
          created_at: string | null
          entry_id: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          entry_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          entry_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_votes_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "challenge_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_bans: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          lifted_at: string | null
          reason: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          lifted_at?: string | null
          reason?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          lifted_at?: string | null
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      channel_subscriptions: {
        Row: {
          channel_id: string
          created_at: string
          id: string
          subscriber_id: string
        }
        Insert: {
          channel_id: string
          created_at?: string
          id?: string
          subscriber_id: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          id?: string
          subscriber_id?: string
        }
        Relationships: []
      }
      collab_messages: {
        Row: {
          collab_id: string
          created_at: string
          id: string
          message: string
          sender_id: string
        }
        Insert: {
          collab_id: string
          created_at?: string
          id?: string
          message: string
          sender_id: string
        }
        Update: {
          collab_id?: string
          created_at?: string
          id?: string
          message?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collab_messages_collab_id_fkey"
            columns: ["collab_id"]
            isOneToOne: false
            referencedRelation: "collab_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      collab_requests: {
        Row: {
          created_at: string
          description: string | null
          id: string
          message: string | null
          project_type: string
          requester_id: string
          status: string
          target_id: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          message?: string | null
          project_type?: string
          requester_id: string
          status?: string
          target_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          message?: string | null
          project_type?: string
          requester_id?: string
          status?: string
          target_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      community_poll_votes: {
        Row: {
          created_at: string
          id: string
          option_index: number
          poll_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          option_index: number
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          option_index?: number
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "community_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      community_polls: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          options: Json
          question: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          options?: Json
          question: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          options?: Json
          question?: string
          user_id?: string
        }
        Relationships: []
      }
      content_gaps: {
        Row: {
          category: string
          existing_content_count: number
          gap_score: number
          id: string
          is_trending: boolean
          search_volume: number
          topic: string
          updated_at: string
        }
        Insert: {
          category?: string
          existing_content_count?: number
          gap_score?: number
          id?: string
          is_trending?: boolean
          search_volume?: number
          topic: string
          updated_at?: string
        }
        Update: {
          category?: string
          existing_content_count?: number
          gap_score?: number
          id?: string
          is_trending?: boolean
          search_volume?: number
          topic?: string
          updated_at?: string
        }
        Relationships: []
      }
      copyright_strikes: {
        Row: {
          appeal_status: string | null
          appeal_text: string | null
          created_at: string
          id: string
          reason: string
          reported_user_id: string
          reporter_id: string
          resolved_at: string | null
          status: string
          video_id: string
        }
        Insert: {
          appeal_status?: string | null
          appeal_text?: string | null
          created_at?: string
          id?: string
          reason: string
          reported_user_id: string
          reporter_id: string
          resolved_at?: string | null
          status?: string
          video_id: string
        }
        Update: {
          appeal_status?: string | null
          appeal_text?: string | null
          created_at?: string
          id?: string
          reason?: string
          reported_user_id?: string
          reporter_id?: string
          resolved_at?: string | null
          status?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "copyright_strikes_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      course_announcements: {
        Row: {
          content: string
          course_id: string
          created_at: string | null
          id: string
          instructor_id: string
          is_pinned: boolean | null
          title: string
          updated_at: string | null
        }
        Insert: {
          content: string
          course_id: string
          created_at?: string | null
          id?: string
          instructor_id: string
          is_pinned?: boolean | null
          title: string
          updated_at?: string | null
        }
        Update: {
          content?: string
          course_id?: string
          created_at?: string | null
          id?: string
          instructor_id?: string
          is_pinned?: boolean | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_announcements_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_assignments: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          end_time: string | null
          id: string
          instructions: string | null
          module_id: string | null
          start_time: string | null
          title: string
          total_marks: number
        }
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          end_time?: string | null
          id?: string
          instructions?: string | null
          module_id?: string | null
          start_time?: string | null
          title: string
          total_marks?: number
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          end_time?: string | null
          id?: string
          instructions?: string | null
          module_id?: string | null
          start_time?: string | null
          title?: string
          total_marks?: number
        }
        Relationships: [
          {
            foreignKeyName: "course_assignments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_assignments_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      course_bundles: {
        Row: {
          bundle_price: number
          created_at: string | null
          created_by: string
          description: string | null
          id: string
          is_active: boolean | null
          original_price: number
          thumbnail_url: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          bundle_price?: number
          created_at?: string | null
          created_by: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          original_price?: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          bundle_price?: number
          created_at?: string | null
          created_by?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          original_price?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      course_coupons: {
        Row: {
          code: string
          course_id: string
          created_at: string
          discount_amount: number | null
          discount_percent: number | null
          id: string
          is_active: boolean | null
          max_uses: number | null
          used_count: number | null
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          code: string
          course_id: string
          created_at?: string
          discount_amount?: number | null
          discount_percent?: number | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          used_count?: number | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          code?: string
          course_id?: string
          created_at?: string
          discount_amount?: number | null
          discount_percent?: number | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          used_count?: number | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_coupons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_enrollments: {
        Row: {
          completed_at: string | null
          course_id: string
          enrolled_at: string
          id: string
          is_completed: boolean
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          course_id: string
          enrolled_at?: string
          id?: string
          is_completed?: boolean
          user_id: string
        }
        Update: {
          completed_at?: string | null
          course_id?: string
          enrolled_at?: string
          id?: string
          is_completed?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_live_sessions: {
        Row: {
          course_id: string
          created_at: string
          id: string
          meeting_link: string
          session_time: string
          title: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          meeting_link: string
          session_time: string
          title: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          meeting_link?: string
          session_time?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_live_sessions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_messages: {
        Row: {
          course_id: string
          created_at: string
          id: string
          is_read: boolean
          message: string
          receiver_id: string
          sender_id: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          receiver_id: string
          sender_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          receiver_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_messages_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_modules: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          duration: string | null
          id: string
          is_free_preview: boolean | null
          position: number
          title: string
          video_url: string | null
        }
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          is_free_preview?: boolean | null
          position?: number
          title: string
          video_url?: string | null
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          is_free_preview?: boolean | null
          position?: number
          title?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_offers: {
        Row: {
          course_id: string
          created_at: string | null
          discount_amount: number | null
          discount_percent: number | null
          end_date: string
          id: string
          is_active: boolean | null
          offer_name: string
          offer_price: number
          original_price: number
          start_date: string
          updated_at: string | null
        }
        Insert: {
          course_id: string
          created_at?: string | null
          discount_amount?: number | null
          discount_percent?: number | null
          end_date: string
          id?: string
          is_active?: boolean | null
          offer_name: string
          offer_price: number
          original_price: number
          start_date: string
          updated_at?: string | null
        }
        Update: {
          course_id?: string
          created_at?: string | null
          discount_amount?: number | null
          discount_percent?: number | null
          end_date?: string
          id?: string
          is_active?: boolean | null
          offer_name?: string
          offer_price?: number
          original_price?: number
          start_date?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_offers_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_quizzes: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean | null
          module_id: string | null
          pass_mark: number | null
          time_limit_minutes: number | null
          title: string
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          module_id?: string | null
          pass_mark?: number | null
          time_limit_minutes?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          module_id?: string | null
          pass_mark?: number | null
          time_limit_minutes?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_quizzes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_quizzes_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      course_refund_requests: {
        Row: {
          created_at: string
          enrollment_id: string
          id: string
          reason: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          enrollment_id: string
          id?: string
          reason: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          enrollment_id?: string
          id?: string
          reason?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_refund_requests_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: true
            referencedRelation: "course_enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      course_resources: {
        Row: {
          course_id: string
          created_at: string
          id: string
          module_id: string | null
          name: string
          resource_type: string | null
          resource_url: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          module_id?: string | null
          name: string
          resource_type?: string | null
          resource_url: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          module_id?: string | null
          name?: string
          resource_type?: string | null
          resource_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_resources_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_resources_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      course_reviews: {
        Row: {
          course_id: string
          created_at: string
          id: string
          rating: number
          review_text: string | null
          user_id: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          rating: number
          review_text?: string | null
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          rating?: number
          review_text?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_reviews_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_wishlists: {
        Row: {
          course_id: string
          created_at: string | null
          id: string
          user_id: string
        }
        Insert: {
          course_id: string
          created_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_wishlists_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          access_expires_at: string | null
          category: string
          created_at: string
          description: string | null
          enable_assignments: boolean
          enable_countdown: boolean
          enable_quizzes: boolean
          enable_resources: boolean
          enrolled_count: number | null
          enrollment_limit: number | null
          facebook_group_url: string | null
          id: string
          is_free: boolean
          price: number
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          access_expires_at?: string | null
          category?: string
          created_at?: string
          description?: string | null
          enable_assignments?: boolean
          enable_countdown?: boolean
          enable_quizzes?: boolean
          enable_resources?: boolean
          enrolled_count?: number | null
          enrollment_limit?: number | null
          facebook_group_url?: string | null
          id?: string
          is_free?: boolean
          price?: number
          status?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_expires_at?: string | null
          category?: string
          created_at?: string
          description?: string | null
          enable_assignments?: boolean
          enable_countdown?: boolean
          enable_quizzes?: boolean
          enable_resources?: boolean
          enrolled_count?: number | null
          enrollment_limit?: number | null
          facebook_group_url?: string | null
          id?: string
          is_free?: boolean
          price?: number
          status?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      creator_ad_settings: {
        Row: {
          ads_enabled: boolean
          allow_midroll: boolean
          allow_postroll: boolean
          allow_preroll: boolean
          id: string
          max_ads_per_video: number
          min_interval_seconds: number
          updated_at: string
          user_id: string
        }
        Insert: {
          ads_enabled?: boolean
          allow_midroll?: boolean
          allow_postroll?: boolean
          allow_preroll?: boolean
          id?: string
          max_ads_per_video?: number
          min_interval_seconds?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          ads_enabled?: boolean
          allow_midroll?: boolean
          allow_postroll?: boolean
          allow_preroll?: boolean
          id?: string
          max_ads_per_video?: number
          min_interval_seconds?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      creator_challenges: {
        Row: {
          challenge_type: string | null
          created_at: string | null
          created_by: string
          description: string | null
          end_date: string | null
          entries_count: number | null
          id: string
          prize_description: string | null
          start_date: string | null
          status: string | null
          title: string
          votes_count: number | null
        }
        Insert: {
          challenge_type?: string | null
          created_at?: string | null
          created_by: string
          description?: string | null
          end_date?: string | null
          entries_count?: number | null
          id?: string
          prize_description?: string | null
          start_date?: string | null
          status?: string | null
          title: string
          votes_count?: number | null
        }
        Update: {
          challenge_type?: string | null
          created_at?: string | null
          created_by?: string
          description?: string | null
          end_date?: string | null
          entries_count?: number | null
          id?: string
          prize_description?: string | null
          start_date?: string | null
          status?: string | null
          title?: string
          votes_count?: number | null
        }
        Relationships: []
      }
      creator_donations: {
        Row: {
          amount: number
          created_at: string
          creator_id: string
          donor_id: string | null
          donor_name: string | null
          id: string
          message: string | null
          method: string
          status: string
        }
        Insert: {
          amount: number
          created_at?: string
          creator_id: string
          donor_id?: string | null
          donor_name?: string | null
          id?: string
          message?: string | null
          method?: string
          status?: string
        }
        Update: {
          amount?: number
          created_at?: string
          creator_id?: string
          donor_id?: string | null
          donor_name?: string | null
          id?: string
          message?: string | null
          method?: string
          status?: string
        }
        Relationships: []
      }
      creator_earnings: {
        Row: {
          amount: number
          buyer_id: string | null
          commission_amount: number
          commission_rate: number
          course_id: string | null
          created_at: string
          creator_id: string
          id: string
          net_amount: number
          source: string
        }
        Insert: {
          amount?: number
          buyer_id?: string | null
          commission_amount?: number
          commission_rate?: number
          course_id?: string | null
          created_at?: string
          creator_id: string
          id?: string
          net_amount?: number
          source?: string
        }
        Update: {
          amount?: number
          buyer_id?: string | null
          commission_amount?: number
          commission_rate?: number
          course_id?: string | null
          created_at?: string
          creator_id?: string
          id?: string
          net_amount?: number
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_earnings_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_milestones: {
        Row: {
          achieved_at: string
          badge_icon: string
          badge_name: string
          id: string
          is_celebrated: boolean
          milestone_type: string
          milestone_value: number
          user_id: string
        }
        Insert: {
          achieved_at?: string
          badge_icon?: string
          badge_name?: string
          id?: string
          is_celebrated?: boolean
          milestone_type?: string
          milestone_value?: number
          user_id: string
        }
        Update: {
          achieved_at?: string
          badge_icon?: string
          badge_name?: string
          id?: string
          is_celebrated?: boolean
          milestone_type?: string
          milestone_value?: number
          user_id?: string
        }
        Relationships: []
      }
      creator_portfolios: {
        Row: {
          achievements: Json | null
          bio: string | null
          created_at: string
          featured_video_ids: string[] | null
          id: string
          is_public: boolean
          social_links: Json | null
          tagline: string | null
          updated_at: string
          user_id: string
          visitor_views: number
        }
        Insert: {
          achievements?: Json | null
          bio?: string | null
          created_at?: string
          featured_video_ids?: string[] | null
          id?: string
          is_public?: boolean
          social_links?: Json | null
          tagline?: string | null
          updated_at?: string
          user_id: string
          visitor_views?: number
        }
        Update: {
          achievements?: Json | null
          bio?: string | null
          created_at?: string
          featured_video_ids?: string[] | null
          id?: string
          is_public?: boolean
          social_links?: Json | null
          tagline?: string | null
          updated_at?: string
          user_id?: string
          visitor_views?: number
        }
        Relationships: []
      }
      creator_subscription_members: {
        Row: {
          creator_id: string
          expires_at: string | null
          id: string
          plan_id: string
          status: string | null
          subscribed_at: string | null
          subscriber_id: string
        }
        Insert: {
          creator_id: string
          expires_at?: string | null
          id?: string
          plan_id: string
          status?: string | null
          subscribed_at?: string | null
          subscriber_id: string
        }
        Update: {
          creator_id?: string
          expires_at?: string | null
          id?: string
          plan_id?: string
          status?: string | null
          subscribed_at?: string | null
          subscriber_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_subscription_members_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "creator_subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_subscription_plans: {
        Row: {
          badge_icon: string | null
          billing_period: string
          created_at: string | null
          creator_id: string
          description: string | null
          features: Json | null
          id: string
          is_active: boolean | null
          name: string
          price: number
          tier_level: number | null
          updated_at: string | null
        }
        Insert: {
          badge_icon?: string | null
          billing_period?: string
          created_at?: string | null
          creator_id: string
          description?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          name: string
          price?: number
          tier_level?: number | null
          updated_at?: string | null
        }
        Update: {
          badge_icon?: string | null
          billing_period?: string
          created_at?: string | null
          creator_id?: string
          description?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          name?: string
          price?: number
          tier_level?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      creator_trust_scores: {
        Row: {
          id: string
          last_audit_at: string
          total_flags: number
          trust_score: number
          updated_at: string
          user_id: string
          verified_engagement_rate: number
        }
        Insert: {
          id?: string
          last_audit_at?: string
          total_flags?: number
          trust_score?: number
          updated_at?: string
          user_id: string
          verified_engagement_rate?: number
        }
        Update: {
          id?: string
          last_audit_at?: string
          total_flags?: number
          trust_score?: number
          updated_at?: string
          user_id?: string
          verified_engagement_rate?: number
        }
        Relationships: []
      }
      crowdfunding_campaigns: {
        Row: {
          backers_count: number | null
          category: string | null
          created_at: string | null
          creator_id: string
          description: string | null
          end_date: string | null
          goal_amount: number
          id: string
          raised_amount: number | null
          status: string | null
          thumbnail_url: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          backers_count?: number | null
          category?: string | null
          created_at?: string | null
          creator_id: string
          description?: string | null
          end_date?: string | null
          goal_amount?: number
          id?: string
          raised_amount?: number | null
          status?: string | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          backers_count?: number | null
          category?: string | null
          created_at?: string | null
          creator_id?: string
          description?: string | null
          end_date?: string | null
          goal_amount?: number
          id?: string
          raised_amount?: number | null
          status?: string | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      crowdfunding_contributions: {
        Row: {
          amount: number
          campaign_id: string
          contributor_id: string
          created_at: string | null
          id: string
          is_anonymous: boolean | null
          message: string | null
        }
        Insert: {
          amount: number
          campaign_id: string
          contributor_id: string
          created_at?: string | null
          id?: string
          is_anonymous?: boolean | null
          message?: string | null
        }
        Update: {
          amount?: number
          campaign_id?: string
          contributor_id?: string
          created_at?: string | null
          id?: string
          is_anonymous?: boolean | null
          message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crowdfunding_contributions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "crowdfunding_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_logins: {
        Row: {
          created_at: string
          id: string
          login_date: string
          points_earned: number
          streak_day: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          login_date?: string
          points_earned?: number
          streak_day?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          login_date?: string
          points_earned?: number
          streak_day?: number
          user_id?: string
        }
        Relationships: []
      }
      engagement_fraud_logs: {
        Row: {
          details: string | null
          detected_at: string
          fraud_type: string
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          severity: string
          status: string
          target_id: string
          target_type: string
        }
        Insert: {
          details?: string | null
          detected_at?: string
          fraud_type?: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity?: string
          status?: string
          target_id: string
          target_type?: string
        }
        Update: {
          details?: string | null
          detected_at?: string
          fraud_type?: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity?: string
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      fan_club_chat_rooms: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          owner_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      fan_club_members: {
        Row: {
          club_owner_id: string
          id: string
          joined_at: string
          member_id: string
          messages_count: number
          tier: string
        }
        Insert: {
          club_owner_id: string
          id?: string
          joined_at?: string
          member_id: string
          messages_count?: number
          tier?: string
        }
        Update: {
          club_owner_id?: string
          id?: string
          joined_at?: string
          member_id?: string
          messages_count?: number
          tier?: string
        }
        Relationships: []
      }
      fan_club_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          room_id: string
          sender_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          room_id: string
          sender_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          room_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fan_club_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "fan_club_chat_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      fan_club_posts: {
        Row: {
          comments_count: number
          content: string
          created_at: string
          creator_id: string
          id: string
          is_pinned: boolean
          likes: number
          media_type: string | null
          media_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          comments_count?: number
          content?: string
          created_at?: string
          creator_id: string
          id?: string
          is_pinned?: boolean
          likes?: number
          media_type?: string | null
          media_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          comments_count?: number
          content?: string
          created_at?: string
          creator_id?: string
          id?: string
          is_pinned?: boolean
          likes?: number
          media_type?: string | null
          media_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      instructor_signatures: {
        Row: {
          id: string
          signature_text: string
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          signature_text?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          signature_text?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      interactive_stories: {
        Row: {
          completions: number
          created_at: string
          creator_id: string
          description: string | null
          id: string
          status: string
          title: string
          total_endings: number
          total_paths: number
          updated_at: string
          views: number
        }
        Insert: {
          completions?: number
          created_at?: string
          creator_id: string
          description?: string | null
          id?: string
          status?: string
          title: string
          total_endings?: number
          total_paths?: number
          updated_at?: string
          views?: number
        }
        Update: {
          completions?: number
          created_at?: string
          creator_id?: string
          description?: string | null
          id?: string
          status?: string
          title?: string
          total_endings?: number
          total_paths?: number
          updated_at?: string
          views?: number
        }
        Relationships: []
      }
      interest_analytics: {
        Row: {
          avg_watch_time: number
          category: string
          country: string
          id: string
          period_date: string
          unique_viewers: number
          updated_at: string
          view_count: number
        }
        Insert: {
          avg_watch_time?: number
          category?: string
          country?: string
          id?: string
          period_date?: string
          unique_viewers?: number
          updated_at?: string
          view_count?: number
        }
        Update: {
          avg_watch_time?: number
          category?: string
          country?: string
          id?: string
          period_date?: string
          unique_viewers?: number
          updated_at?: string
          view_count?: number
        }
        Relationships: []
      }
      invitation_keys: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number
          used_count: number
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          used_count?: number
        }
        Relationships: []
      }
      job_applications: {
        Row: {
          applicant_id: string
          cover_letter: string
          created_at: string
          id: string
          job_id: string
          status: string
        }
        Insert: {
          applicant_id: string
          cover_letter?: string
          created_at?: string
          id?: string
          job_id: string
          status?: string
        }
        Update: {
          applicant_id?: string
          cover_letter?: string
          created_at?: string
          id?: string
          job_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_postings"
            referencedColumns: ["id"]
          },
        ]
      }
      job_postings: {
        Row: {
          applications_count: number
          budget: string
          created_at: string
          description: string
          id: string
          job_type: string
          skills: string[]
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          applications_count?: number
          budget?: string
          created_at?: string
          description?: string
          id?: string
          job_type?: string
          skills?: string[]
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          applications_count?: number
          budget?: string
          created_at?: string
          description?: string
          id?: string
          job_type?: string
          skills?: string[]
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lesson_comments: {
        Row: {
          content: string
          course_id: string
          created_at: string
          id: string
          module_id: string
          parent_id: string | null
          user_id: string
        }
        Insert: {
          content: string
          course_id: string
          created_at?: string
          id?: string
          module_id: string
          parent_id?: string | null
          user_id: string
        }
        Update: {
          content?: string
          course_id?: string
          created_at?: string
          id?: string
          module_id?: string
          parent_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_comments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_comments_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "lesson_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      license_purchases: {
        Row: {
          amount: number
          buyer_id: string
          created_at: string | null
          id: string
          license_id: string
          status: string | null
        }
        Insert: {
          amount: number
          buyer_id: string
          created_at?: string | null
          id?: string
          license_id: string
          status?: string | null
        }
        Update: {
          amount?: number
          buyer_id?: string
          created_at?: string | null
          id?: string
          license_id?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "license_purchases_license_id_fkey"
            columns: ["license_id"]
            isOneToOne: false
            referencedRelation: "video_licenses"
            referencedColumns: ["id"]
          },
        ]
      }
      live_orders: {
        Row: {
          buyer_id: string
          created_at: string | null
          creator_id: string
          id: string
          product_id: string | null
          quantity: number | null
          shipping_address: string | null
          status: string | null
          total_amount: number
          updated_at: string | null
        }
        Insert: {
          buyer_id: string
          created_at?: string | null
          creator_id: string
          id?: string
          product_id?: string | null
          quantity?: number | null
          shipping_address?: string | null
          status?: string | null
          total_amount: number
          updated_at?: string | null
        }
        Update: {
          buyer_id?: string
          created_at?: string | null
          creator_id?: string
          id?: string
          product_id?: string | null
          quantity?: number | null
          shipping_address?: string | null
          status?: string | null
          total_amount?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "live_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "live_products"
            referencedColumns: ["id"]
          },
        ]
      }
      live_products: {
        Row: {
          created_at: string | null
          creator_id: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          price: number
          stock: number | null
        }
        Insert: {
          created_at?: string | null
          creator_id: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          price?: number
          stock?: number | null
        }
        Update: {
          created_at?: string | null
          creator_id?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          price?: number
          stock?: number | null
        }
        Relationships: []
      }
      live_stream_guests: {
        Row: {
          created_at: string
          guest_id: string
          id: string
          invite_token: string
          is_muted: boolean
          joined_at: string | null
          position: number
          status: string
          stream_id: string
        }
        Insert: {
          created_at?: string
          guest_id: string
          id?: string
          invite_token?: string
          is_muted?: boolean
          joined_at?: string | null
          position?: number
          status?: string
          stream_id: string
        }
        Update: {
          created_at?: string
          guest_id?: string
          id?: string
          invite_token?: string
          is_muted?: boolean
          joined_at?: string | null
          position?: number
          status?: string
          stream_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_stream_guests_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "live_streams"
            referencedColumns: ["id"]
          },
        ]
      }
      live_streams: {
        Row: {
          chat_enabled: boolean
          created_at: string
          description: string | null
          ended_at: string | null
          host_id: string
          id: string
          peak_viewers: number
          scheduled_at: string | null
          started_at: string | null
          status: string
          title: string
          updated_at: string
          viewer_count: number
        }
        Insert: {
          chat_enabled?: boolean
          created_at?: string
          description?: string | null
          ended_at?: string | null
          host_id: string
          id?: string
          peak_viewers?: number
          scheduled_at?: string | null
          started_at?: string | null
          status?: string
          title: string
          updated_at?: string
          viewer_count?: number
        }
        Update: {
          chat_enabled?: boolean
          created_at?: string
          description?: string | null
          ended_at?: string | null
          host_id?: string
          id?: string
          peak_viewers?: number
          scheduled_at?: string | null
          started_at?: string | null
          status?: string
          title?: string
          updated_at?: string
          viewer_count?: number
        }
        Relationships: []
      }
      moderation_queue: {
        Row: {
          content_id: string
          content_type: string
          created_at: string | null
          detected_by: string | null
          id: string
          reason: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          severity: string | null
          status: string | null
        }
        Insert: {
          content_id: string
          content_type?: string
          created_at?: string | null
          detected_by?: string | null
          id?: string
          reason: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity?: string | null
          status?: string | null
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string | null
          detected_by?: string | null
          id?: string
          reason?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity?: string | null
          status?: string | null
        }
        Relationships: []
      }
      module_completions: {
        Row: {
          completed_at: string
          enrollment_id: string
          id: string
          module_id: string
        }
        Insert: {
          completed_at?: string
          enrollment_id: string
          id?: string
          module_id: string
        }
        Update: {
          completed_at?: string
          enrollment_id?: string
          id?: string
          module_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "module_completions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "course_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "module_completions_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      monetization: {
        Row: {
          application_date: string | null
          application_status: string
          channel_description: string | null
          channel_name: string | null
          code_sent_at: string | null
          code_verified: boolean | null
          content_type: string | null
          created_at: string
          google_ads_enabled: boolean
          id: string
          is_monetized: boolean
          is_suspended: boolean
          monetization_code: string | null
          play_button_level: string
          subscriber_milestone: number
          suspended_reason: string | null
          total_earnings: number
          updated_at: string
          user_id: string
        }
        Insert: {
          application_date?: string | null
          application_status?: string
          channel_description?: string | null
          channel_name?: string | null
          code_sent_at?: string | null
          code_verified?: boolean | null
          content_type?: string | null
          created_at?: string
          google_ads_enabled?: boolean
          id?: string
          is_monetized?: boolean
          is_suspended?: boolean
          monetization_code?: string | null
          play_button_level?: string
          subscriber_milestone?: number
          suspended_reason?: string | null
          total_earnings?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          application_date?: string | null
          application_status?: string
          channel_description?: string | null
          channel_name?: string | null
          code_sent_at?: string | null
          code_verified?: boolean | null
          content_type?: string | null
          created_at?: string
          google_ads_enabled?: boolean
          id?: string
          is_monetized?: boolean
          is_suspended?: boolean
          monetization_code?: string | null
          play_button_level?: string
          subscriber_milestone?: number
          suspended_reason?: string | null
          total_earnings?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          email: string
          id: string
          is_active: boolean
          subscribed_at: string
        }
        Insert: {
          email: string
          id?: string
          is_active?: boolean
          subscribed_at?: string
        }
        Update: {
          email?: string
          id?: string
          is_active?: boolean
          subscribed_at?: string
        }
        Relationships: []
      }
      notification_settings: {
        Row: {
          comments: boolean
          community: boolean
          email_digest: boolean
          id: string
          likes: boolean
          live_streams: boolean
          new_videos: boolean
          push_enabled: boolean
          replies: boolean
          subscribers: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          comments?: boolean
          community?: boolean
          email_digest?: boolean
          id?: string
          likes?: boolean
          live_streams?: boolean
          new_videos?: boolean
          push_enabled?: boolean
          replies?: boolean
          subscribers?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          comments?: boolean
          community?: boolean
          email_digest?: boolean
          id?: string
          likes?: boolean
          live_streams?: boolean
          new_videos?: boolean
          push_enabled?: boolean
          replies?: boolean
          subscribers?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          related_id: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          related_id?: string | null
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          related_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          course_id: string | null
          created_at: string
          id: string
          method: string
          note: string | null
          paid_at: string | null
          received_at: string | null
          reference_number: string | null
          screenshot_url: string | null
          sender_number: string | null
          sent_by: string | null
          status: string
          user_id: string
        }
        Insert: {
          amount: number
          course_id?: string | null
          created_at?: string
          id?: string
          method?: string
          note?: string | null
          paid_at?: string | null
          received_at?: string | null
          reference_number?: string | null
          screenshot_url?: string | null
          sender_number?: string | null
          sent_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          course_id?: string | null
          created_at?: string
          id?: string
          method?: string
          note?: string | null
          paid_at?: string | null
          received_at?: string | null
          reference_number?: string | null
          screenshot_url?: string | null
          sender_number?: string | null
          sent_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      player_configs: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean
          name: string
          performance_stats: Json
          player_key: string
          settings: Json
          supported_formats: string[] | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          performance_stats?: Json
          player_key: string
          settings?: Json
          supported_formats?: string[] | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          performance_stats?: Json
          player_key?: string
          settings?: Json
          supported_formats?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      playlist_videos: {
        Row: {
          added_at: string
          id: string
          playlist_id: string
          position: number
          video_id: string
        }
        Insert: {
          added_at?: string
          id?: string
          playlist_id: string
          position?: number
          video_id: string
        }
        Update: {
          added_at?: string
          id?: string
          playlist_id?: string
          position?: number
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_videos_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_videos_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      playlists: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_public: boolean
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      premiere_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          premiere_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          premiere_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          premiere_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "premiere_messages_premiere_id_fkey"
            columns: ["premiere_id"]
            isOneToOne: false
            referencedRelation: "premieres"
            referencedColumns: ["id"]
          },
        ]
      }
      premiere_reminders: {
        Row: {
          created_at: string
          id: string
          premiere_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          premiere_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          premiere_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "premiere_reminders_premiere_id_fkey"
            columns: ["premiere_id"]
            isOneToOne: false
            referencedRelation: "premieres"
            referencedColumns: ["id"]
          },
        ]
      }
      premieres: {
        Row: {
          chat_enabled: boolean
          created_at: string
          description: string | null
          id: string
          live_viewer_count: number
          reminder_count: number
          scheduled_at: string
          status: string
          title: string
          updated_at: string
          user_id: string
          video_id: string | null
        }
        Insert: {
          chat_enabled?: boolean
          created_at?: string
          description?: string | null
          id?: string
          live_viewer_count?: number
          reminder_count?: number
          scheduled_at: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
          video_id?: string | null
        }
        Update: {
          chat_enabled?: boolean
          created_at?: string
          description?: string | null
          id?: string
          live_viewer_count?: number
          reminder_count?: number
          scheduled_at?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "premieres_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bank_account_name: string | null
          bank_account_number: string | null
          bank_branch: string | null
          bank_name: string | null
          bank_routing_number: string | null
          banner_url: string | null
          binance_id: string | null
          bio: string | null
          bkash_number: string | null
          created_at: string
          display_name: string | null
          id: string
          is_verified: boolean
          nagad_number: string | null
          onboarding_completed: boolean | null
          paypal_email: string | null
          phone_number: string | null
          updated_at: string
          user_id: string
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          bank_account_name?: string | null
          bank_account_number?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          bank_routing_number?: string | null
          banner_url?: string | null
          binance_id?: string | null
          bio?: string | null
          bkash_number?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          is_verified?: boolean
          nagad_number?: string | null
          onboarding_completed?: boolean | null
          paypal_email?: string | null
          phone_number?: string | null
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bank_account_name?: string | null
          bank_account_number?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          bank_routing_number?: string | null
          banner_url?: string | null
          binance_id?: string | null
          bio?: string | null
          bkash_number?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          is_verified?: boolean
          nagad_number?: string | null
          onboarding_completed?: boolean | null
          paypal_email?: string | null
          phone_number?: string | null
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      quiz_attempts: {
        Row: {
          answers: Json | null
          completed_at: string | null
          id: string
          passed: boolean | null
          percentage: number | null
          quiz_id: string
          score: number | null
          started_at: string
          total_points: number | null
          user_id: string
        }
        Insert: {
          answers?: Json | null
          completed_at?: string | null
          id?: string
          passed?: boolean | null
          percentage?: number | null
          quiz_id: string
          score?: number | null
          started_at?: string
          total_points?: number | null
          user_id: string
        }
        Update: {
          answers?: Json | null
          completed_at?: string | null
          id?: string
          passed?: boolean | null
          percentage?: number | null
          quiz_id?: string
          score?: number | null
          started_at?: string
          total_points?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "course_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_questions: {
        Row: {
          correct_answer: string
          created_at: string
          id: string
          options: Json | null
          points: number | null
          position: number | null
          question_text: string
          question_type: string
          quiz_id: string
        }
        Insert: {
          correct_answer: string
          created_at?: string
          id?: string
          options?: Json | null
          points?: number | null
          position?: number | null
          question_text: string
          question_type?: string
          quiz_id: string
        }
        Update: {
          correct_answer?: string
          created_at?: string
          id?: string
          options?: Json | null
          points?: number | null
          position?: number | null
          question_text?: string
          question_type?: string
          quiz_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "course_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      reaction_videos: {
        Row: {
          created_at: string | null
          id: string
          likes: number | null
          original_video_id: string
          reactor_id: string
          status: string | null
          thumbnail_url: string | null
          title: string
          video_url: string
          views: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          likes?: number | null
          original_video_id: string
          reactor_id: string
          status?: string | null
          thumbnail_url?: string | null
          title: string
          video_url: string
          views?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          likes?: number | null
          original_video_id?: string
          reactor_id?: string
          status?: string | null
          thumbnail_url?: string | null
          title?: string
          video_url?: string
          views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "reaction_videos_original_video_id_fkey"
            columns: ["original_video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_content: {
        Row: {
          created_at: string
          description: string | null
          id: string
          scheduled_date: string
          scheduled_time: string
          status: string
          title: string
          updated_at: string
          user_id: string
          video_id: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          scheduled_date: string
          scheduled_time?: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
          video_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          scheduled_date?: string
          scheduled_time?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_content_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      short_reactions: {
        Row: {
          created_at: string
          id: string
          reaction: string
          short_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          reaction?: string
          short_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reaction?: string
          short_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "short_reactions_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts"
            referencedColumns: ["id"]
          },
        ]
      }
      shorts: {
        Row: {
          category: string
          created_at: string
          description: string | null
          duration: string | null
          id: string
          likes: number
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          user_id: string
          video_url: string
          views: number
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          likes?: number
          status?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          user_id: string
          video_url: string
          views?: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          likes?: number
          status?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          video_url?: string
          views?: number
        }
        Relationships: []
      }
      sponsor_campaigns: {
        Row: {
          brand_name: string
          budget_max: number
          budget_min: number
          category: string
          created_at: string
          created_by: string | null
          deadline: string | null
          description: string
          id: string
          requirements: string | null
          status: string
          updated_at: string
        }
        Insert: {
          brand_name: string
          budget_max?: number
          budget_min?: number
          category?: string
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          description?: string
          id?: string
          requirements?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          brand_name?: string
          budget_max?: number
          budget_min?: number
          category?: string
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          description?: string
          id?: string
          requirements?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      sponsor_deals: {
        Row: {
          amount: number
          brand_name: string
          campaign_id: string
          completed_at: string | null
          created_at: string
          deadline: string | null
          deliverables: string | null
          id: string
          paid_amount: number
          proposal_id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          brand_name: string
          campaign_id: string
          completed_at?: string | null
          created_at?: string
          deadline?: string | null
          deliverables?: string | null
          id?: string
          paid_amount?: number
          proposal_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          brand_name?: string
          campaign_id?: string
          completed_at?: string | null
          created_at?: string
          deadline?: string | null
          deliverables?: string | null
          id?: string
          paid_amount?: number
          proposal_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sponsor_deals_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "sponsor_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsor_deals_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "sponsor_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      sponsor_proposals: {
        Row: {
          admin_note: string | null
          campaign_id: string
          created_at: string
          id: string
          pitch: string
          proposed_amount: number
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_note?: string | null
          campaign_id: string
          created_at?: string
          id?: string
          pitch?: string
          proposed_amount?: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          campaign_id?: string
          created_at?: string
          id?: string
          pitch?: string
          proposed_amount?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sponsor_proposals_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "sponsor_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      story_choices: {
        Row: {
          from_node_id: string
          id: string
          label: string
          position: number
          to_node_id: string | null
          votes: number
        }
        Insert: {
          from_node_id: string
          id?: string
          label: string
          position?: number
          to_node_id?: string | null
          votes?: number
        }
        Update: {
          from_node_id?: string
          id?: string
          label?: string
          position?: number
          to_node_id?: string | null
          votes?: number
        }
        Relationships: [
          {
            foreignKeyName: "story_choices_from_node_id_fkey"
            columns: ["from_node_id"]
            isOneToOne: false
            referencedRelation: "story_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_choices_to_node_id_fkey"
            columns: ["to_node_id"]
            isOneToOne: false
            referencedRelation: "story_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      story_nodes: {
        Row: {
          created_at: string
          id: string
          is_ending: boolean
          is_root: boolean
          position: number
          story_id: string
          title: string
          video_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_ending?: boolean
          is_root?: boolean
          position?: number
          story_id: string
          title: string
          video_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_ending?: boolean
          is_root?: boolean
          position?: number
          story_id?: string
          title?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "story_nodes_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "interactive_stories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_nodes_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      student_notes: {
        Row: {
          content: string
          course_id: string
          created_at: string
          id: string
          module_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string
          course_id: string
          created_at?: string
          id?: string
          module_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          course_id?: string
          created_at?: string
          id?: string
          module_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_notes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_notes_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          created_at: string
          id: string
          is_admin: boolean
          message: string
          sender_id: string
          ticket_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_admin?: boolean
          message: string
          sender_id: string
          ticket_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_admin?: boolean
          message?: string
          sender_id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          priority: string
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          description: string
          id?: string
          priority?: string
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          priority?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      time_capsules: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_public: boolean
          status: string
          title: string
          unlock_date: string
          unlocked_at: string | null
          user_id: string
          video_id: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          status?: string
          title: string
          unlock_date: string
          unlocked_at?: string | null
          user_id: string
          video_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          status?: string
          title?: string
          unlock_date?: string
          unlocked_at?: string | null
          user_id?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "time_capsules_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      trending_scores: {
        Row: {
          calculated_at: string
          category: string
          comment_activity: number
          country: string | null
          created_at: string
          engagement_rate: number
          id: string
          is_fraud_flagged: boolean
          is_trending: boolean
          like_ratio: number
          trending_score: number
          updated_at: string
          video_id: string
          view_velocity: number
        }
        Insert: {
          calculated_at?: string
          category?: string
          comment_activity?: number
          country?: string | null
          created_at?: string
          engagement_rate?: number
          id?: string
          is_fraud_flagged?: boolean
          is_trending?: boolean
          like_ratio?: number
          trending_score?: number
          updated_at?: string
          video_id: string
          view_velocity?: number
        }
        Update: {
          calculated_at?: string
          category?: string
          comment_activity?: number
          country?: string | null
          created_at?: string
          engagement_rate?: number
          id?: string
          is_fraud_flagged?: boolean
          is_trending?: boolean
          like_ratio?: number
          trending_score?: number
          updated_at?: string
          video_id?: string
          view_velocity?: number
        }
        Relationships: [
          {
            foreignKeyName: "trending_scores_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: true
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      user_badges: {
        Row: {
          badge_icon: string
          badge_key: string
          badge_name: string
          earned_at: string
          id: string
          user_id: string
        }
        Insert: {
          badge_icon?: string
          badge_key: string
          badge_name: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          badge_icon?: string
          badge_key?: string
          badge_name?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_points: {
        Row: {
          comment_count: number
          id: string
          level: number
          like_count: number
          points: number
          share_count: number
          updated_at: string
          user_id: string
          watch_count: number
        }
        Insert: {
          comment_count?: number
          id?: string
          level?: number
          like_count?: number
          points?: number
          share_count?: number
          updated_at?: string
          user_id: string
          watch_count?: number
        }
        Update: {
          comment_count?: number
          id?: string
          level?: number
          like_count?: number
          points?: number
          share_count?: number
          updated_at?: string
          user_id?: string
          watch_count?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verification_requests: {
        Row: {
          admin_note: string | null
          created_at: string
          document_type: string | null
          document_url: string | null
          id: string
          reason: string
          reviewed_by: string | null
          status: string
          total_subscribers: number | null
          total_views: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_note?: string | null
          created_at?: string
          document_type?: string | null
          document_url?: string | null
          id?: string
          reason?: string
          reviewed_by?: string | null
          status?: string
          total_subscribers?: number | null
          total_views?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          document_type?: string | null
          document_url?: string | null
          id?: string
          reason?: string
          reviewed_by?: string | null
          status?: string
          total_subscribers?: number | null
          total_views?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      video_chapters: {
        Row: {
          created_at: string
          id: string
          is_ai_generated: boolean
          timestamp_seconds: number
          title: string
          video_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_ai_generated?: boolean
          timestamp_seconds?: number
          title: string
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_ai_generated?: boolean
          timestamp_seconds?: number
          title?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_chapters_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_clips: {
        Row: {
          created_at: string
          end_seconds: number
          id: string
          is_public: boolean
          share_token: string
          shares: number
          start_seconds: number
          title: string
          user_id: string
          video_id: string
          views: number
        }
        Insert: {
          created_at?: string
          end_seconds?: number
          id?: string
          is_public?: boolean
          share_token?: string
          shares?: number
          start_seconds?: number
          title?: string
          user_id: string
          video_id: string
          views?: number
        }
        Update: {
          created_at?: string
          end_seconds?: number
          id?: string
          is_public?: boolean
          share_token?: string
          shares?: number
          start_seconds?: number
          title?: string
          user_id?: string
          video_id?: string
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "video_clips_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_comments: {
        Row: {
          created_at: string
          id: string
          text: string
          user_id: string
          video_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          text: string
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          text?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_comments_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_licenses: {
        Row: {
          created_at: string | null
          creator_id: string
          description: string | null
          id: string
          is_active: boolean | null
          license_type: string | null
          price: number
          purchases_count: number | null
          usage_terms: string | null
          video_id: string
        }
        Insert: {
          created_at?: string | null
          creator_id: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          license_type?: string | null
          price?: number
          purchases_count?: number | null
          usage_terms?: string | null
          video_id: string
        }
        Update: {
          created_at?: string | null
          creator_id?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          license_type?: string | null
          price?: number
          purchases_count?: number | null
          usage_terms?: string | null
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_licenses_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_poll_responses: {
        Row: {
          created_at: string
          id: string
          is_correct: boolean | null
          poll_id: string
          selected_option: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_correct?: boolean | null
          poll_id: string
          selected_option: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_correct?: boolean | null
          poll_id?: string
          selected_option?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_poll_responses_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "video_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      video_polls: {
        Row: {
          correct_answer: number | null
          created_at: string
          creator_id: string
          id: string
          is_active: boolean
          options: Json
          poll_type: string
          question: string
          timestamp_seconds: number
          video_id: string
        }
        Insert: {
          correct_answer?: number | null
          created_at?: string
          creator_id: string
          id?: string
          is_active?: boolean
          options?: Json
          poll_type?: string
          question: string
          timestamp_seconds?: number
          video_id: string
        }
        Update: {
          correct_answer?: number | null
          created_at?: string
          creator_id?: string
          id?: string
          is_active?: boolean
          options?: Json
          poll_type?: string
          question?: string
          timestamp_seconds?: number
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_polls_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_reactions: {
        Row: {
          created_at: string
          id: string
          reaction: string
          user_id: string
          video_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          reaction: string
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reaction?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_reactions_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_reports: {
        Row: {
          category: string
          created_at: string
          details: string | null
          id: string
          reason: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          video_id: string
        }
        Insert: {
          category: string
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          video_id: string
        }
        Update: {
          category?: string
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_reports_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_subtitles: {
        Row: {
          created_at: string
          id: string
          is_auto_generated: boolean
          language: string
          subtitle_text: string | null
          subtitle_url: string | null
          user_id: string
          video_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_auto_generated?: boolean
          language?: string
          subtitle_text?: string | null
          subtitle_url?: string | null
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_auto_generated?: boolean
          language?: string
          subtitle_text?: string | null
          subtitle_url?: string | null
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_subtitles_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      videos: {
        Row: {
          category: string
          created_at: string
          description: string | null
          duration: string | null
          id: string
          likes: number
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          user_id: string
          video_url: string
          views: number
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          likes?: number
          status?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          user_id: string
          video_url: string
          views?: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          likes?: number
          status?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          video_url?: string
          views?: number
        }
        Relationships: []
      }
      viewer_locations: {
        Row: {
          country_code: string
          country_name: string
          id: string
          recorded_at: string
          stream_id: string | null
          video_id: string | null
          viewer_count: number
        }
        Insert: {
          country_code?: string
          country_name?: string
          id?: string
          recorded_at?: string
          stream_id?: string | null
          video_id?: string | null
          viewer_count?: number
        }
        Update: {
          country_code?: string
          country_name?: string
          id?: string
          recorded_at?: string
          stream_id?: string | null
          video_id?: string | null
          viewer_count?: number
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          admin_note: string | null
          amount: number
          created_at: string
          id: string
          method: string
          screenshot_url: string | null
          status: string
          transaction_id: string | null
          type: string
          user_id: string
        }
        Insert: {
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          method?: string
          screenshot_url?: string | null
          status?: string
          transaction_id?: string | null
          type?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          method?: string
          screenshot_url?: string | null
          status?: string
          transaction_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      watch_history: {
        Row: {
          id: string
          user_id: string
          video_id: string
          watch_duration_seconds: number | null
          watched_at: string
        }
        Insert: {
          id?: string
          user_id: string
          video_id: string
          watch_duration_seconds?: number | null
          watched_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          video_id?: string
          watch_duration_seconds?: number | null
          watched_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "watch_history_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      watch_later: {
        Row: {
          created_at: string
          id: string
          user_id: string
          video_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "watch_later_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      watch_room_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          room_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          room_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "watch_room_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "watch_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      watch_rooms: {
        Row: {
          created_at: string
          current_time_seconds: number
          host_id: string
          id: string
          invite_code: string
          is_active: boolean
          is_playing: boolean
          is_public: boolean
          max_participants: number
          name: string
          video_id: string | null
        }
        Insert: {
          created_at?: string
          current_time_seconds?: number
          host_id: string
          id?: string
          invite_code: string
          is_active?: boolean
          is_playing?: boolean
          is_public?: boolean
          max_participants?: number
          name: string
          video_id?: string | null
        }
        Update: {
          created_at?: string
          current_time_seconds?: number
          host_id?: string
          id?: string
          invite_code?: string
          is_active?: boolean
          is_playing?: boolean
          is_public?: boolean
          max_participants?: number
          name?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "watch_rooms_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      withdrawal_requests: {
        Row: {
          admin_note: string | null
          amount: number
          created_at: string
          fee: number
          id: string
          method: string
          net_amount: number
          processed_at: string | null
          reference_number: string | null
          status: string
          user_id: string
        }
        Insert: {
          admin_note?: string | null
          amount: number
          created_at?: string
          fee?: number
          id?: string
          method?: string
          net_amount: number
          processed_at?: string | null
          reference_number?: string | null
          status?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          created_at?: string
          fee?: number
          id?: string
          method?: string
          net_amount?: number
          processed_at?: string | null
          reference_number?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_coupon: {
        Args: { _coupon_code: string; _course_id: string }
        Returns: {
          discount_type: string
          discount_value: number
          final_price: number
          message: string
          valid: boolean
        }[]
      }
      check_enrollment_availability: {
        Args: { _course_id: string }
        Returns: {
          available: boolean
          message: string
          remaining_seats: number
        }[]
      }
      ensure_course_certificate: {
        Args: { _course_id: string }
        Returns: {
          certificate_code: string
          course_id: string
          course_title: string
          created_at: string
          id: string
          instructor_name: string
          instructor_signature: string | null
          issued_at: string
          user_id: string
          user_name: string
        }
        SetofOptions: {
          from: "*"
          to: "certificates"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_subscriber_count: { Args: { _user_id: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      verify_certificate: {
        Args: { _certificate_code: string }
        Returns: {
          certificate_code: string
          course_title: string
          instructor_name: string
          issued_at: string
          user_name: string
          valid: boolean
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user" | "editor"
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
      app_role: ["admin", "moderator", "user", "editor"],
    },
  },
} as const
