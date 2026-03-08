
-- Creator Subscription Plans
CREATE TABLE public.creator_subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL,
  name text NOT NULL,
  description text DEFAULT '',
  price numeric NOT NULL DEFAULT 0,
  billing_period text NOT NULL DEFAULT 'monthly',
  features jsonb DEFAULT '[]'::jsonb,
  badge_icon text DEFAULT '⭐',
  is_active boolean DEFAULT true,
  tier_level integer DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.creator_subscription_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active plans" ON public.creator_subscription_plans FOR SELECT USING (is_active = true OR auth.uid() = creator_id);
CREATE POLICY "Creators can manage own plans" ON public.creator_subscription_plans FOR ALL USING (auth.uid() = creator_id);

-- Creator Subscription Members
CREATE TABLE public.creator_subscription_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid REFERENCES public.creator_subscription_plans(id) ON DELETE CASCADE NOT NULL,
  creator_id uuid NOT NULL,
  subscriber_id uuid NOT NULL,
  status text DEFAULT 'active',
  subscribed_at timestamptz DEFAULT now(),
  expires_at timestamptz,
  UNIQUE(plan_id, subscriber_id)
);
ALTER TABLE public.creator_subscription_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Creators can view own subscribers" ON public.creator_subscription_members FOR SELECT USING (auth.uid() = creator_id OR auth.uid() = subscriber_id);
CREATE POLICY "Users can subscribe" ON public.creator_subscription_members FOR INSERT WITH CHECK (auth.uid() = subscriber_id);
CREATE POLICY "Users can unsubscribe" ON public.creator_subscription_members FOR DELETE USING (auth.uid() = subscriber_id);
CREATE POLICY "Admins manage subscriptions" ON public.creator_subscription_members FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Crowdfunding Campaigns
CREATE TABLE public.crowdfunding_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL,
  title text NOT NULL,
  description text DEFAULT '',
  goal_amount numeric NOT NULL DEFAULT 0,
  raised_amount numeric DEFAULT 0,
  status text DEFAULT 'active',
  category text DEFAULT 'General',
  thumbnail_url text,
  end_date timestamptz,
  backers_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.crowdfunding_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active campaigns" ON public.crowdfunding_campaigns FOR SELECT USING (status = 'active' OR auth.uid() = creator_id);
CREATE POLICY "Creators manage own campaigns" ON public.crowdfunding_campaigns FOR ALL USING (auth.uid() = creator_id);
CREATE POLICY "Admins manage campaigns" ON public.crowdfunding_campaigns FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Crowdfunding Contributions
CREATE TABLE public.crowdfunding_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES public.crowdfunding_campaigns(id) ON DELETE CASCADE NOT NULL,
  contributor_id uuid NOT NULL,
  amount numeric NOT NULL,
  message text,
  is_anonymous boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.crowdfunding_contributions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Campaign owner can view contributions" ON public.crowdfunding_contributions FOR SELECT USING (EXISTS (SELECT 1 FROM crowdfunding_campaigns WHERE id = campaign_id AND creator_id = auth.uid()) OR auth.uid() = contributor_id);
CREATE POLICY "Users can contribute" ON public.crowdfunding_contributions FOR INSERT WITH CHECK (auth.uid() = contributor_id);

-- Video Licenses
CREATE TABLE public.video_licenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
  creator_id uuid NOT NULL,
  license_type text DEFAULT 'standard',
  price numeric NOT NULL DEFAULT 0,
  description text DEFAULT '',
  usage_terms text DEFAULT '',
  is_active boolean DEFAULT true,
  purchases_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.video_licenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active licenses" ON public.video_licenses FOR SELECT USING (is_active = true OR auth.uid() = creator_id);
CREATE POLICY "Creators manage own licenses" ON public.video_licenses FOR ALL USING (auth.uid() = creator_id);

-- License Purchases
CREATE TABLE public.license_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  license_id uuid REFERENCES public.video_licenses(id) ON DELETE CASCADE NOT NULL,
  buyer_id uuid NOT NULL,
  amount numeric NOT NULL,
  status text DEFAULT 'completed',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.license_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Buyers can view own purchases" ON public.license_purchases FOR SELECT USING (auth.uid() = buyer_id OR EXISTS (SELECT 1 FROM video_licenses WHERE id = license_id AND creator_id = auth.uid()));
CREATE POLICY "Users can purchase" ON public.license_purchases FOR INSERT WITH CHECK (auth.uid() = buyer_id);

-- Creator Challenges
CREATE TABLE public.creator_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  created_by uuid NOT NULL,
  status text DEFAULT 'active',
  challenge_type text DEFAULT 'video',
  prize_description text,
  start_date timestamptz DEFAULT now(),
  end_date timestamptz,
  entries_count integer DEFAULT 0,
  votes_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.creator_challenges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active challenges" ON public.creator_challenges FOR SELECT USING (true);
CREATE POLICY "Creators manage own challenges" ON public.creator_challenges FOR ALL USING (auth.uid() = created_by);
CREATE POLICY "Admins manage challenges" ON public.creator_challenges FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Challenge Entries
CREATE TABLE public.challenge_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid REFERENCES public.creator_challenges(id) ON DELETE CASCADE NOT NULL,
  user_id uuid NOT NULL,
  video_id uuid REFERENCES public.videos(id),
  title text NOT NULL,
  description text DEFAULT '',
  votes integer DEFAULT 0,
  status text DEFAULT 'submitted',
  created_at timestamptz DEFAULT now(),
  UNIQUE(challenge_id, user_id)
);
ALTER TABLE public.challenge_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view entries" ON public.challenge_entries FOR SELECT USING (true);
CREATE POLICY "Users submit entries" ON public.challenge_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own entries" ON public.challenge_entries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own entries" ON public.challenge_entries FOR DELETE USING (auth.uid() = user_id);

-- Challenge Votes
CREATE TABLE public.challenge_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id uuid REFERENCES public.challenge_entries(id) ON DELETE CASCADE NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(entry_id, user_id)
);
ALTER TABLE public.challenge_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view votes" ON public.challenge_votes FOR SELECT USING (true);
CREATE POLICY "Users can vote" ON public.challenge_votes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can remove vote" ON public.challenge_votes FOR DELETE USING (auth.uid() = user_id);

-- Live Products
CREATE TABLE public.live_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL,
  name text NOT NULL,
  description text DEFAULT '',
  price numeric NOT NULL DEFAULT 0,
  image_url text,
  stock integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.live_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active products" ON public.live_products FOR SELECT USING (is_active = true OR auth.uid() = creator_id);
CREATE POLICY "Creators manage products" ON public.live_products FOR ALL USING (auth.uid() = creator_id);

-- Live Orders
CREATE TABLE public.live_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES public.live_products(id) ON DELETE SET NULL,
  buyer_id uuid NOT NULL,
  creator_id uuid NOT NULL,
  quantity integer DEFAULT 1,
  total_amount numeric NOT NULL,
  status text DEFAULT 'pending',
  shipping_address text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.live_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Buyers view own orders" ON public.live_orders FOR SELECT USING (auth.uid() = buyer_id OR auth.uid() = creator_id);
CREATE POLICY "Users can place orders" ON public.live_orders FOR INSERT WITH CHECK (auth.uid() = buyer_id);
CREATE POLICY "Creators update order status" ON public.live_orders FOR UPDATE USING (auth.uid() = creator_id);

-- Moderation Queue
CREATE TABLE public.moderation_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type text NOT NULL DEFAULT 'video',
  content_id uuid NOT NULL,
  reason text NOT NULL,
  severity text DEFAULT 'medium',
  detected_by text DEFAULT 'ai',
  status text DEFAULT 'pending',
  reviewed_by uuid,
  review_note text,
  created_at timestamptz DEFAULT now(),
  reviewed_at timestamptz
);
ALTER TABLE public.moderation_queue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage moderation" ON public.moderation_queue FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Reaction Videos
CREATE TABLE public.reaction_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  original_video_id uuid REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
  reactor_id uuid NOT NULL,
  video_url text NOT NULL,
  thumbnail_url text,
  title text NOT NULL,
  views integer DEFAULT 0,
  likes integer DEFAULT 0,
  status text DEFAULT 'published',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.reaction_videos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view published reactions" ON public.reaction_videos FOR SELECT USING (status = 'published' OR auth.uid() = reactor_id);
CREATE POLICY "Users create reactions" ON public.reaction_videos FOR INSERT WITH CHECK (auth.uid() = reactor_id);
CREATE POLICY "Users manage own reactions" ON public.reaction_videos FOR UPDATE USING (auth.uid() = reactor_id);
CREATE POLICY "Users delete own reactions" ON public.reaction_videos FOR DELETE USING (auth.uid() = reactor_id);

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.live_orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.challenge_votes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.moderation_queue;
