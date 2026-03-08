
-- Video polls/quizzes
CREATE TABLE public.video_polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  creator_id uuid NOT NULL,
  question text NOT NULL,
  poll_type text NOT NULL DEFAULT 'poll',
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_answer integer,
  timestamp_seconds numeric NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE public.video_poll_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES public.video_polls(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  selected_option integer NOT NULL,
  is_correct boolean,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(poll_id, user_id)
);

-- Video clips
CREATE TABLE public.video_clips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  title text NOT NULL DEFAULT '',
  start_seconds numeric NOT NULL DEFAULT 0,
  end_seconds numeric NOT NULL DEFAULT 0,
  share_token text NOT NULL DEFAULT gen_random_uuid()::text,
  views integer NOT NULL DEFAULT 0,
  shares integer NOT NULL DEFAULT 0,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Creator milestones
CREATE TABLE public.creator_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  milestone_type text NOT NULL DEFAULT 'subscribers',
  milestone_value integer NOT NULL DEFAULT 0,
  badge_icon text NOT NULL DEFAULT '🏆',
  badge_name text NOT NULL DEFAULT '',
  achieved_at timestamp with time zone NOT NULL DEFAULT now(),
  is_celebrated boolean NOT NULL DEFAULT false,
  UNIQUE(user_id, milestone_type, milestone_value)
);

-- Audience heatmap data
CREATE TABLE public.audience_heatmap (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  segment_start numeric NOT NULL DEFAULT 0,
  segment_end numeric NOT NULL DEFAULT 0,
  view_count integer NOT NULL DEFAULT 0,
  avg_retention numeric NOT NULL DEFAULT 0,
  replay_count integer NOT NULL DEFAULT 0,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.video_polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_poll_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_clips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audience_heatmap ENABLE ROW LEVEL SECURITY;

-- video_polls policies
CREATE POLICY "Anyone can view active polls" ON public.video_polls FOR SELECT USING (is_active = true);
CREATE POLICY "Creators manage own polls" ON public.video_polls FOR ALL USING (auth.uid() = creator_id);

-- video_poll_responses policies
CREATE POLICY "Anyone can view responses" ON public.video_poll_responses FOR SELECT USING (true);
CREATE POLICY "Users can respond" ON public.video_poll_responses FOR INSERT WITH CHECK (auth.uid() = user_id);

-- video_clips policies
CREATE POLICY "Anyone can view public clips" ON public.video_clips FOR SELECT USING (is_public = true OR auth.uid() = user_id);
CREATE POLICY "Users manage own clips" ON public.video_clips FOR ALL USING (auth.uid() = user_id);

-- creator_milestones policies
CREATE POLICY "Anyone can view milestones" ON public.creator_milestones FOR SELECT USING (true);
CREATE POLICY "System inserts milestones" ON public.creator_milestones FOR INSERT WITH CHECK (auth.uid() = user_id);

-- audience_heatmap policies
CREATE POLICY "Anyone can view heatmap" ON public.audience_heatmap FOR SELECT USING (true);
CREATE POLICY "Admins manage heatmap" ON public.audience_heatmap FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Indexes
CREATE INDEX idx_video_polls_video ON public.video_polls(video_id);
CREATE INDEX idx_video_clips_video ON public.video_clips(video_id);
CREATE INDEX idx_video_clips_token ON public.video_clips(share_token);
CREATE INDEX idx_audience_heatmap_video ON public.audience_heatmap(video_id);
CREATE INDEX idx_creator_milestones_user ON public.creator_milestones(user_id);
