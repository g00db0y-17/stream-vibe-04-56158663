
-- Banner ads table
CREATE TABLE public.banner_ads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  html_content TEXT,
  click_url TEXT NOT NULL DEFAULT '',
  placement TEXT NOT NULL DEFAULT 'homepage_top',
  banner_size TEXT NOT NULL DEFAULT '728x90',
  priority INTEGER NOT NULL DEFAULT 1,
  weight INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  budget NUMERIC DEFAULT 0,
  impression_limit INTEGER DEFAULT 0,
  campaign_name TEXT,
  advertiser_name TEXT,
  advertiser_email TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Banner impressions tracking
CREATE TABLE public.banner_impressions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  banner_id UUID REFERENCES public.banner_ads(id) ON DELETE CASCADE NOT NULL,
  user_id UUID,
  ip_address TEXT,
  page_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Banner clicks tracking
CREATE TABLE public.banner_clicks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  banner_id UUID REFERENCES public.banner_ads(id) ON DELETE CASCADE NOT NULL,
  user_id UUID,
  ip_address TEXT,
  page_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.banner_ads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banner_impressions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banner_clicks ENABLE ROW LEVEL SECURITY;

-- Public read for active banners
CREATE POLICY "Anyone can view active banners" ON public.banner_ads FOR SELECT USING (is_active = true AND status = 'active');
-- Admins can manage
CREATE POLICY "Admins can manage banners" ON public.banner_ads FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Anyone can insert impressions/clicks
CREATE POLICY "Anyone can log impressions" ON public.banner_impressions FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can view impressions" ON public.banner_impressions FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone can log clicks" ON public.banner_clicks FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can view clicks" ON public.banner_clicks FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Indexes
CREATE INDEX idx_banner_ads_placement ON public.banner_ads(placement, is_active, status);
CREATE INDEX idx_banner_impressions_banner ON public.banner_impressions(banner_id);
CREATE INDEX idx_banner_clicks_banner ON public.banner_clicks(banner_id);

-- Storage bucket for banner images
INSERT INTO storage.buckets (id, name, public) VALUES ('banner-ads', 'banner-ads', true);

-- Storage policies
CREATE POLICY "Anyone can view banner images" ON storage.objects FOR SELECT USING (bucket_id = 'banner-ads');
CREATE POLICY "Admins can upload banner images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'banner-ads' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete banner images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'banner-ads' AND public.has_role(auth.uid(), 'admin'));
