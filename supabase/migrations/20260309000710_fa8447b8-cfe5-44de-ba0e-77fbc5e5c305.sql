-- Tighten permissive INSERT policies flagged by linter (replace WITH CHECK (true))

-- banner_clicks
DROP POLICY IF EXISTS "Anyone can log clicks" ON public.banner_clicks;
CREATE POLICY "Anyone can log clicks"
ON public.banner_clicks
FOR INSERT
TO anon, authenticated
WITH CHECK (
  banner_id IS NOT NULL
  AND (user_id IS NULL OR user_id = auth.uid())
);

-- banner_impressions
DROP POLICY IF EXISTS "Anyone can log impressions" ON public.banner_impressions;
CREATE POLICY "Anyone can log impressions"
ON public.banner_impressions
FOR INSERT
TO anon, authenticated
WITH CHECK (
  banner_id IS NOT NULL
  AND (user_id IS NULL OR user_id = auth.uid())
);

-- viewer_locations
DROP POLICY IF EXISTS "Anyone can log location" ON public.viewer_locations;
CREATE POLICY "Anyone can log location"
ON public.viewer_locations
FOR INSERT
TO anon, authenticated
WITH CHECK (
  (video_id IS NOT NULL OR stream_id IS NOT NULL)
  AND country_code IS NOT NULL AND country_code <> ''
  AND country_name IS NOT NULL AND country_name <> ''
  AND viewer_count >= 0
);

-- notifications
DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;
CREATE POLICY "Users can insert own notifications"
ON public.notifications
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);
