
-- Community polls table
CREATE TABLE public.community_polls (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  question TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.community_polls ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view polls"
  ON public.community_polls FOR SELECT
  USING (true);

CREATE POLICY "Users can create own polls"
  ON public.community_polls FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own polls"
  ON public.community_polls FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own polls"
  ON public.community_polls FOR DELETE
  USING (auth.uid() = user_id);

-- Poll votes table
CREATE TABLE public.community_poll_votes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  poll_id UUID NOT NULL REFERENCES public.community_polls(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  option_index INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(poll_id, user_id)
);

ALTER TABLE public.community_poll_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view votes"
  ON public.community_poll_votes FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can vote"
  ON public.community_poll_votes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can change vote"
  ON public.community_poll_votes FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can remove vote"
  ON public.community_poll_votes FOR DELETE
  USING (auth.uid() = user_id);
