
-- Create trigger to auto-increment/decrement enrolled_count on course_enrollments
CREATE OR REPLACE FUNCTION public.update_enrolled_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.courses SET enrolled_count = COALESCE(enrolled_count, 0) + 1 WHERE id = NEW.course_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.courses SET enrolled_count = GREATEST(COALESCE(enrolled_count, 0) - 1, 0) WHERE id = OLD.course_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_update_enrolled_count
AFTER INSERT OR DELETE ON public.course_enrollments
FOR EACH ROW EXECUTE FUNCTION public.update_enrolled_count();
