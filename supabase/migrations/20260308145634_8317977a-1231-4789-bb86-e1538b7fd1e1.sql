
-- Video subtitles table
CREATE TABLE public.video_subtitles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  video_id UUID NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  language TEXT NOT NULL DEFAULT 'English',
  subtitle_text TEXT,
  subtitle_url TEXT,
  is_auto_generated BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.video_subtitles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view subtitles"
  ON public.video_subtitles FOR SELECT
  USING (true);

CREATE POLICY "Users can manage own subtitles"
  ON public.video_subtitles FOR ALL
  USING (auth.uid() = user_id);
