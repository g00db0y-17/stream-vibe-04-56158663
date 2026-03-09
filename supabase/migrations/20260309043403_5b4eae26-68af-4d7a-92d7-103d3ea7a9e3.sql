
-- Add course settings columns for instructor toggles
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS enable_resources boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS enable_assignments boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS enable_quizzes boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS enable_countdown boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS access_expires_at timestamptz DEFAULT NULL;

-- Add module_id to course_assignments so assignments can be per-lesson
-- (column already exists per types.ts, just making sure)

-- Create course_resource_files storage bucket for downloadable resources
INSERT INTO storage.buckets (id, name, public)
VALUES ('course-resources', 'course-resources', true)
ON CONFLICT (id) DO NOTHING;

-- RLS for course-resources bucket
CREATE POLICY "Anyone can read course resources"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'course-resources');

CREATE POLICY "Authenticated users can upload course resources"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'course-resources');

CREATE POLICY "Users can delete own course resources"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'course-resources' AND (storage.foldername(name))[1] = auth.uid()::text);
