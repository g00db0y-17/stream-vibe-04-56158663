-- Create table for non-copyright video reports (harassment, spam, etc.)
CREATE TABLE IF NOT EXISTS public.video_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reporter_id UUID NOT NULL,
  video_id UUID NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  reason TEXT NOT NULL,
  details TEXT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  reviewed_by UUID NULL,
  reviewed_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_video_reports_video_id ON public.video_reports(video_id);
CREATE INDEX IF NOT EXISTS idx_video_reports_reporter_id ON public.video_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_video_reports_status ON public.video_reports(status);

ALTER TABLE public.video_reports ENABLE ROW LEVEL SECURITY;

-- Policies (recreate to keep migration idempotent)
DROP POLICY IF EXISTS "Users can create their own video reports" ON public.video_reports;
DROP POLICY IF EXISTS "Users can view their own video reports" ON public.video_reports;
DROP POLICY IF EXISTS "Admins and moderators can view all video reports" ON public.video_reports;
DROP POLICY IF EXISTS "Admins and moderators can update video reports" ON public.video_reports;

CREATE POLICY "Users can create their own video reports"
ON public.video_reports
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Users can view their own video reports"
ON public.video_reports
FOR SELECT
TO authenticated
USING (auth.uid() = reporter_id);

CREATE POLICY "Admins and moderators can view all video reports"
ON public.video_reports
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'moderator')
);

CREATE POLICY "Admins and moderators can update video reports"
ON public.video_reports
FOR UPDATE
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'moderator')
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'moderator')
);
