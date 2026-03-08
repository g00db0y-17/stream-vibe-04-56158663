
-- Trending scores table
CREATE TABLE public.trending_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  trending_score numeric NOT NULL DEFAULT 0,
  view_velocity numeric NOT NULL DEFAULT 0,
  engagement_rate numeric NOT NULL DEFAULT 0,
  like_ratio numeric NOT NULL DEFAULT 0,
  comment_activity numeric NOT NULL DEFAULT 0,
  category text NOT NULL DEFAULT 'Uncategorized',
  country text DEFAULT 'global',
  is_trending boolean NOT NULL DEFAULT false,
  is_fraud_flagged boolean NOT NULL DEFAULT false,
  calculated_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(video_id)
);

-- Enable RLS
ALTER TABLE public.trending_scores ENABLE ROW LEVEL SECURITY;

-- Anyone can view trending scores
CREATE POLICY "Anyone can view trending scores" ON public.trending_scores
  FOR SELECT USING (true);

-- Admins can manage trending scores
CREATE POLICY "Admins manage trending scores" ON public.trending_scores
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.trending_scores;

-- Index for fast trending queries
CREATE INDEX idx_trending_scores_score ON public.trending_scores(trending_score DESC) WHERE is_trending = true;
CREATE INDEX idx_trending_scores_category ON public.trending_scores(category, trending_score DESC) WHERE is_trending = true;
