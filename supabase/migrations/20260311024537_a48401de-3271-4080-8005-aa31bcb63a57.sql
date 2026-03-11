
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS screenshot_url TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id);
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS sender_number TEXT;
