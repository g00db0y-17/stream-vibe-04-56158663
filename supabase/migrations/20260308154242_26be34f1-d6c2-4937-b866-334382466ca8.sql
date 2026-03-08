
-- Auto-generated clips from long videos
CREATE TABLE public.auto_clips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  source_video_id uuid NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  start_time_seconds numeric NOT NULL DEFAULT 0,
  end_time_seconds numeric NOT NULL DEFAULT 0,
  duration text,
  status text NOT NULL DEFAULT 'processing',
  views integer NOT NULL DEFAULT 0,
  published_short_id uuid REFERENCES public.shorts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.auto_clips ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own clips" ON public.auto_clips
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own clips" ON public.auto_clips
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own clips" ON public.auto_clips
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own clips" ON public.auto_clips
  FOR DELETE USING (auth.uid() = user_id);
