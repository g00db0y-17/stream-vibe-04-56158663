
-- Make course-files bucket private for piracy protection
UPDATE storage.buckets SET public = false WHERE id = 'course-files';

-- Drop the public select policy
DROP POLICY IF EXISTS "Anyone can view course files" ON storage.objects;

-- Only enrolled users or course owner can view (handled via signed URLs in edge function)
-- Authenticated users can read their own uploads
CREATE POLICY "Users can read own course files"
ON storage.objects FOR SELECT
USING (bucket_id = 'course-files' AND (auth.uid())::text = (storage.foldername(name))[1]);
