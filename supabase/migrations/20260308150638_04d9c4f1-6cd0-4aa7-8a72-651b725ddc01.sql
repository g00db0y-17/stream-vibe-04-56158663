
CREATE TABLE public.scheduled_content (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  video_id UUID REFERENCES public.videos(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  scheduled_date DATE NOT NULL,
  scheduled_time TIME NOT NULL DEFAULT '12:00',
  status TEXT NOT NULL DEFAULT 'scheduled',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.scheduled_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own scheduled content"
  ON public.scheduled_content FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own scheduled content"
  ON public.scheduled_content FOR ALL
  USING (auth.uid() = user_id);
