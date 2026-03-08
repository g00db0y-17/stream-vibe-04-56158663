
-- Sponsor campaigns created by brands/admins
CREATE TABLE public.sponsor_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  description text NOT NULL DEFAULT '',
  budget_min numeric NOT NULL DEFAULT 0,
  budget_max numeric NOT NULL DEFAULT 0,
  deadline date NULL,
  requirements text DEFAULT '',
  status text NOT NULL DEFAULT 'open',
  created_by uuid NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sponsor_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view open campaigns" ON public.sponsor_campaigns
  FOR SELECT USING (status = 'open' OR created_by = auth.uid());

CREATE POLICY "Admins can manage campaigns" ON public.sponsor_campaigns
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Auth users can create campaigns" ON public.sponsor_campaigns
  FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Sponsor proposals from creators
CREATE TABLE public.sponsor_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.sponsor_campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  proposed_amount numeric NOT NULL DEFAULT 0,
  pitch text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sponsor_proposals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own proposals" ON public.sponsor_proposals
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create proposals" ON public.sponsor_proposals
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own pending proposals" ON public.sponsor_proposals
  FOR UPDATE USING (auth.uid() = user_id AND status = 'pending');

CREATE POLICY "Users can delete own pending proposals" ON public.sponsor_proposals
  FOR DELETE USING (auth.uid() = user_id AND status = 'pending');

CREATE POLICY "Admins can manage all proposals" ON public.sponsor_proposals
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Sponsor deals (accepted proposals become deals)
CREATE TABLE public.sponsor_deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.sponsor_proposals(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES public.sponsor_campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  brand_name text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active',
  deliverables text DEFAULT '',
  deadline date NULL,
  completed_at timestamptz,
  paid_amount numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sponsor_deals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own deals" ON public.sponsor_deals
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own deals" ON public.sponsor_deals
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all deals" ON public.sponsor_deals
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Insert sample campaigns
INSERT INTO public.sponsor_campaigns (brand_name, category, description, budget_min, budget_max, deadline, requirements) VALUES
  ('TechGear Pro', 'Technology', 'Looking for tech reviewers to showcase our new wireless headphones.', 500, 2000, '2026-04-15', 'Min 10K subscribers, tech niche'),
  ('FitLife Nutrition', 'Health & Fitness', 'Seeking fitness creators for protein supplement promotion.', 300, 1000, '2026-04-20', 'Fitness related channel'),
  ('GameZone', 'Gaming', 'Partner with gaming creators for new console launch campaign.', 1000, 5000, '2026-05-01', 'Gaming content creators'),
  ('EcoWear', 'Fashion', 'Sustainable fashion brand looking for eco-conscious creators.', 200, 800, '2026-04-25', 'Fashion or lifestyle niche'),
  ('LearnPro Academy', 'Education', 'Promote our online learning platform to student audiences.', 400, 1500, '2026-05-10', 'Education content creators');
