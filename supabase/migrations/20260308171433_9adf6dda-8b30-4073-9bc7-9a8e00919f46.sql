
-- Interest analytics
CREATE TABLE public.interest_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL DEFAULT 'General',
  country text NOT NULL DEFAULT 'Unknown',
  view_count integer NOT NULL DEFAULT 0,
  unique_viewers integer NOT NULL DEFAULT 0,
  avg_watch_time numeric NOT NULL DEFAULT 0,
  period_date date NOT NULL DEFAULT CURRENT_DATE,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.interest_analytics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage interest analytics" ON public.interest_analytics FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Anyone can view interest analytics" ON public.interest_analytics FOR SELECT TO authenticated USING (true);
CREATE INDEX idx_interest_analytics_category ON public.interest_analytics(category);
CREATE INDEX idx_interest_analytics_country ON public.interest_analytics(country);

-- Time capsule videos
CREATE TABLE public.time_capsules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  video_id uuid REFERENCES public.videos(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  unlock_date timestamptz NOT NULL,
  is_public boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'locked',
  created_at timestamptz NOT NULL DEFAULT now(),
  unlocked_at timestamptz
);
ALTER TABLE public.time_capsules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own capsules" ON public.time_capsules FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Anyone view unlocked public capsules" ON public.time_capsules FOR SELECT TO authenticated USING (status = 'unlocked' AND is_public = true);
CREATE INDEX idx_time_capsules_user ON public.time_capsules(user_id);
CREATE INDEX idx_time_capsules_unlock ON public.time_capsules(unlock_date);

-- Content gaps
CREATE TABLE public.content_gaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic text NOT NULL,
  search_volume integer NOT NULL DEFAULT 0,
  existing_content_count integer NOT NULL DEFAULT 0,
  gap_score numeric NOT NULL DEFAULT 0,
  category text NOT NULL DEFAULT 'General',
  is_trending boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.content_gaps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view content gaps" ON public.content_gaps FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage content gaps" ON public.content_gaps FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX idx_content_gaps_score ON public.content_gaps(gap_score DESC);

-- Interactive stories
CREATE TABLE public.interactive_stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL,
  title text NOT NULL,
  description text DEFAULT '',
  status text NOT NULL DEFAULT 'draft',
  total_paths integer NOT NULL DEFAULT 1,
  total_endings integer NOT NULL DEFAULT 1,
  views integer NOT NULL DEFAULT 0,
  completions integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.interactive_stories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Creators manage own stories" ON public.interactive_stories FOR ALL TO authenticated USING (auth.uid() = creator_id) WITH CHECK (auth.uid() = creator_id);
CREATE POLICY "Anyone view published stories" ON public.interactive_stories FOR SELECT TO authenticated USING (status = 'published');
CREATE INDEX idx_interactive_stories_creator ON public.interactive_stories(creator_id);

-- Story nodes (branching paths)
CREATE TABLE public.story_nodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.interactive_stories(id) ON DELETE CASCADE,
  video_id uuid REFERENCES public.videos(id),
  title text NOT NULL,
  is_root boolean NOT NULL DEFAULT false,
  is_ending boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.story_nodes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View nodes of visible stories" ON public.story_nodes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Creators manage own nodes" ON public.story_nodes FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.interactive_stories WHERE id = story_nodes.story_id AND creator_id = auth.uid())
);

-- Story choices (decision options)
CREATE TABLE public.story_choices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_node_id uuid NOT NULL REFERENCES public.story_nodes(id) ON DELETE CASCADE,
  to_node_id uuid REFERENCES public.story_nodes(id) ON DELETE SET NULL,
  label text NOT NULL,
  votes integer NOT NULL DEFAULT 0,
  position integer NOT NULL DEFAULT 0
);
ALTER TABLE public.story_choices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone view choices" ON public.story_choices FOR SELECT TO authenticated USING (true);
CREATE POLICY "Creators manage choices" ON public.story_choices FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.story_nodes sn JOIN public.interactive_stories si ON si.id = sn.story_id WHERE sn.id = story_choices.from_node_id AND si.creator_id = auth.uid())
);

-- Engagement fraud detection
CREATE TABLE public.engagement_fraud_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type text NOT NULL DEFAULT 'video',
  target_id uuid NOT NULL,
  fraud_type text NOT NULL DEFAULT 'bot_view',
  severity text NOT NULL DEFAULT 'medium',
  details text DEFAULT '',
  detected_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pending',
  reviewed_by uuid,
  reviewed_at timestamptz
);
ALTER TABLE public.engagement_fraud_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage fraud logs" ON public.engagement_fraud_logs FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX idx_fraud_logs_status ON public.engagement_fraud_logs(status);
CREATE INDEX idx_fraud_logs_type ON public.engagement_fraud_logs(fraud_type);

-- Creator trust scores
CREATE TABLE public.creator_trust_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  trust_score numeric NOT NULL DEFAULT 100,
  total_flags integer NOT NULL DEFAULT 0,
  verified_engagement_rate numeric NOT NULL DEFAULT 100,
  last_audit_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.creator_trust_scores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own trust score" ON public.creator_trust_scores FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage trust scores" ON public.creator_trust_scores FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
