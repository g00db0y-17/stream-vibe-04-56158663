
CREATE TABLE public.short_reactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  short_id UUID NOT NULL REFERENCES public.shorts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  reaction TEXT NOT NULL DEFAULT 'like' CHECK (reaction IN ('like', 'dislike')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, short_id)
);

ALTER TABLE public.short_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view short reactions" ON public.short_reactions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert own short reactions" ON public.short_reactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own short reactions" ON public.short_reactions FOR DELETE TO authenticated USING (auth.uid() = user_id);
