
-- Live streaming sessions
CREATE TABLE public.live_streams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled',
  scheduled_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  viewer_count INTEGER NOT NULL DEFAULT 0,
  peak_viewers INTEGER NOT NULL DEFAULT 0,
  chat_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.live_stream_guests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stream_id UUID REFERENCES public.live_streams(id) ON DELETE CASCADE NOT NULL,
  guest_id UUID NOT NULL,
  invite_token TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  status TEXT NOT NULL DEFAULT 'invited',
  position INTEGER NOT NULL DEFAULT 0,
  is_muted BOOLEAN NOT NULL DEFAULT false,
  joined_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.creator_portfolios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  bio TEXT,
  tagline TEXT,
  featured_video_ids TEXT[] DEFAULT '{}',
  social_links JSONB DEFAULT '{}',
  achievements JSONB DEFAULT '[]',
  is_public BOOLEAN NOT NULL DEFAULT true,
  visitor_views INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.viewer_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID,
  stream_id UUID,
  country_code TEXT NOT NULL DEFAULT 'XX',
  country_name TEXT NOT NULL DEFAULT 'Unknown',
  viewer_count INTEGER NOT NULL DEFAULT 1,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.collab_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL,
  target_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  project_type TEXT NOT NULL DEFAULT 'video',
  status TEXT NOT NULL DEFAULT 'pending',
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.collab_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collab_id UUID REFERENCES public.collab_requests(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.live_streams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_stream_guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.viewer_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collab_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collab_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view live streams" ON public.live_streams FOR SELECT USING (true);
CREATE POLICY "Users manage own streams" ON public.live_streams FOR ALL TO authenticated USING (host_id = auth.uid()) WITH CHECK (host_id = auth.uid());
CREATE POLICY "Admins manage all streams" ON public.live_streams FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Host and guest can view" ON public.live_stream_guests FOR SELECT TO authenticated USING (
  guest_id = auth.uid() OR EXISTS (SELECT 1 FROM public.live_streams WHERE id = stream_id AND host_id = auth.uid())
);
CREATE POLICY "Host manages guests" ON public.live_stream_guests FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.live_streams WHERE id = stream_id AND host_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.live_streams WHERE id = stream_id AND host_id = auth.uid())
);

CREATE POLICY "Anyone can view public portfolios" ON public.creator_portfolios FOR SELECT USING (is_public = true);
CREATE POLICY "Users manage own portfolio" ON public.creator_portfolios FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Anyone can view locations" ON public.viewer_locations FOR SELECT USING (true);
CREATE POLICY "Anyone can log location" ON public.viewer_locations FOR INSERT WITH CHECK (true);

CREATE POLICY "Users view own collabs" ON public.collab_requests FOR SELECT TO authenticated USING (requester_id = auth.uid() OR target_id = auth.uid());
CREATE POLICY "Users create collabs" ON public.collab_requests FOR INSERT TO authenticated WITH CHECK (requester_id = auth.uid());
CREATE POLICY "Users update own collabs" ON public.collab_requests FOR UPDATE TO authenticated USING (requester_id = auth.uid() OR target_id = auth.uid());
CREATE POLICY "Admins manage collabs" ON public.collab_requests FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Collab participants view messages" ON public.collab_messages FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.collab_requests WHERE id = collab_id AND (requester_id = auth.uid() OR target_id = auth.uid()))
);
CREATE POLICY "Collab participants send messages" ON public.collab_messages FOR INSERT TO authenticated WITH CHECK (
  sender_id = auth.uid() AND EXISTS (SELECT 1 FROM public.collab_requests WHERE id = collab_id AND (requester_id = auth.uid() OR target_id = auth.uid()))
);

CREATE INDEX idx_live_streams_host ON public.live_streams(host_id, status);
CREATE INDEX idx_live_stream_guests_stream ON public.live_stream_guests(stream_id);
CREATE INDEX idx_creator_portfolios_user ON public.creator_portfolios(user_id);
CREATE INDEX idx_viewer_locations_video ON public.viewer_locations(video_id, country_code);
CREATE INDEX idx_collab_requests_users ON public.collab_requests(requester_id, target_id, status);
