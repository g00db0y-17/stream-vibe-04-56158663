
-- Ad placements table - stores AI-determined ad positions per video
CREATE TABLE public.ad_placements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  ad_type text NOT NULL DEFAULT 'mid-roll',
  position_seconds numeric NOT NULL DEFAULT 0,
  reason text NOT NULL DEFAULT 'ai_optimized',
  confidence_score numeric NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Ad performance tracking
CREATE TABLE public.ad_performance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  placement_id uuid REFERENCES public.ad_placements(id) ON DELETE SET NULL,
  video_id uuid NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  creator_id uuid NOT NULL,
  ad_type text NOT NULL DEFAULT 'mid-roll',
  impressions integer NOT NULL DEFAULT 0,
  completions integer NOT NULL DEFAULT 0,
  clicks integer NOT NULL DEFAULT 0,
  revenue numeric NOT NULL DEFAULT 0,
  viewer_dropoff_rate numeric NOT NULL DEFAULT 0,
  period_start date NOT NULL DEFAULT CURRENT_DATE,
  period_end date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Creator ad settings
CREATE TABLE public.creator_ad_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  ads_enabled boolean NOT NULL DEFAULT true,
  max_ads_per_video integer NOT NULL DEFAULT 3,
  allow_preroll boolean NOT NULL DEFAULT true,
  allow_midroll boolean NOT NULL DEFAULT true,
  allow_postroll boolean NOT NULL DEFAULT true,
  min_interval_seconds integer NOT NULL DEFAULT 300,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.ad_placements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_ad_settings ENABLE ROW LEVEL SECURITY;

-- ad_placements: anyone can view (needed for player), admins manage
CREATE POLICY "Anyone can view active placements" ON public.ad_placements FOR SELECT USING (is_active = true);
CREATE POLICY "Admins manage placements" ON public.ad_placements FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- ad_performance: creators see own, admins see all
CREATE POLICY "Creators view own performance" ON public.ad_performance FOR SELECT USING (auth.uid() = creator_id);
CREATE POLICY "Admins manage performance" ON public.ad_performance FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- creator_ad_settings: users manage own
CREATE POLICY "Users manage own ad settings" ON public.creator_ad_settings FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Admins manage ad settings" ON public.creator_ad_settings FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Indexes
CREATE INDEX idx_ad_placements_video ON public.ad_placements(video_id) WHERE is_active = true;
CREATE INDEX idx_ad_performance_creator ON public.ad_performance(creator_id);
CREATE INDEX idx_ad_performance_video ON public.ad_performance(video_id);
