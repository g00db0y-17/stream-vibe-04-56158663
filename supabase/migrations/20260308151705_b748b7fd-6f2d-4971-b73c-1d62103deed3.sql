
CREATE TABLE public.job_postings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  job_type TEXT NOT NULL DEFAULT 'freelance',
  budget TEXT NOT NULL DEFAULT '',
  skills TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'active',
  applications_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE public.job_applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_id UUID NOT NULL REFERENCES public.job_postings(id) ON DELETE CASCADE,
  applicant_id UUID NOT NULL,
  cover_letter TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.job_postings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;

-- Job postings: anyone can view active, owner can manage
CREATE POLICY "Anyone can view active jobs"
  ON public.job_postings FOR SELECT
  USING (status = 'active' OR auth.uid() = user_id);

CREATE POLICY "Users can create jobs"
  ON public.job_postings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own jobs"
  ON public.job_postings FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own jobs"
  ON public.job_postings FOR DELETE
  USING (auth.uid() = user_id);

-- Job applications: applicant and job owner can view
CREATE POLICY "Applicants can view own applications"
  ON public.job_applications FOR SELECT
  USING (auth.uid() = applicant_id OR EXISTS (
    SELECT 1 FROM public.job_postings WHERE id = job_applications.job_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can apply to jobs"
  ON public.job_applications FOR INSERT
  WITH CHECK (auth.uid() = applicant_id);

CREATE POLICY "Job owner can update applications"
  ON public.job_applications FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.job_postings WHERE id = job_applications.job_id AND user_id = auth.uid()
  ));
