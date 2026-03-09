-- 1) Ensure one certificate per student per course
WITH ranked AS (
  SELECT id,
         ROW_NUMBER() OVER (PARTITION BY user_id, course_id ORDER BY issued_at DESC, created_at DESC) AS rn
  FROM public.certificates
)
DELETE FROM public.certificates c
USING ranked r
WHERE c.id = r.id
  AND r.rn > 1;

-- 2) Ensure single signature row per instructor
WITH ranked_sig AS (
  SELECT id,
         ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY updated_at DESC, id DESC) AS rn
  FROM public.instructor_signatures
)
DELETE FROM public.instructor_signatures s
USING ranked_sig r
WHERE s.id = r.id
  AND r.rn > 1;

CREATE UNIQUE INDEX IF NOT EXISTS certificates_user_course_unique_idx
  ON public.certificates (user_id, course_id);

CREATE UNIQUE INDEX IF NOT EXISTS certificates_code_unique_idx
  ON public.certificates (certificate_code);

CREATE UNIQUE INDEX IF NOT EXISTS instructor_signatures_user_unique_idx
  ON public.instructor_signatures (user_id);

-- 3) Prevent client-side fake certificate creation
DROP POLICY IF EXISTS "Users can insert their own certificate" ON public.certificates;

-- 4) Secure certificate issuance with server-side checks
CREATE OR REPLACE FUNCTION public.ensure_course_certificate(_course_id uuid)
RETURNS public.certificates
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _course public.courses%ROWTYPE;
  _existing public.certificates%ROWTYPE;
  _student_name text;
  _instructor_name text;
  _signature_text text;
  _code text;
  _inserted public.certificates%ROWTYPE;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO _course
  FROM public.courses
  WHERE id = _course_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Course not found';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.course_enrollments ce
    WHERE ce.course_id = _course_id
      AND ce.user_id = _uid
      AND ce.is_completed = true
  ) THEN
    RAISE EXCEPTION 'Course not completed';
  END IF;

  SELECT * INTO _existing
  FROM public.certificates
  WHERE user_id = _uid AND course_id = _course_id
  LIMIT 1;

  IF FOUND THEN
    -- Refresh instructor name/signature globally so one edit reflects everywhere
    SELECT COALESCE(display_name, 'Instructor') INTO _instructor_name
    FROM public.profiles
    WHERE user_id = _course.user_id
    LIMIT 1;

    SELECT signature_text INTO _signature_text
    FROM public.instructor_signatures
    WHERE user_id = _course.user_id
    LIMIT 1;

    UPDATE public.certificates
    SET instructor_name = COALESCE(_instructor_name, instructor_name),
        instructor_signature = _signature_text
    WHERE id = _existing.id
    RETURNING * INTO _existing;

    RETURN _existing;
  END IF;

  SELECT COALESCE(display_name, 'Student') INTO _student_name
  FROM public.profiles
  WHERE user_id = _uid
  LIMIT 1;

  SELECT COALESCE(display_name, 'Instructor') INTO _instructor_name
  FROM public.profiles
  WHERE user_id = _course.user_id
  LIMIT 1;

  SELECT signature_text INTO _signature_text
  FROM public.instructor_signatures
  WHERE user_id = _course.user_id
  LIMIT 1;

  LOOP
    _code := 'CERT-' || UPPER(SUBSTRING(MD5(gen_random_uuid()::text || clock_timestamp()::text), 1, 12));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.certificates WHERE certificate_code = _code);
  END LOOP;

  INSERT INTO public.certificates (
    user_id,
    course_id,
    user_name,
    course_title,
    instructor_name,
    instructor_signature,
    certificate_code
  ) VALUES (
    _uid,
    _course_id,
    COALESCE(_student_name, 'Student'),
    _course.title,
    COALESCE(_instructor_name, 'Instructor'),
    _signature_text,
    _code
  )
  RETURNING * INTO _inserted;

  RETURN _inserted;
END;
$$;

-- 5) Public verification endpoint (read-only)
CREATE OR REPLACE FUNCTION public.verify_certificate(_certificate_code text)
RETURNS TABLE (
  valid boolean,
  certificate_code text,
  user_name text,
  course_title text,
  instructor_name text,
  issued_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    (c.id IS NOT NULL) AS valid,
    c.certificate_code,
    c.user_name,
    c.course_title,
    c.instructor_name,
    c.issued_at
  FROM public.certificates c
  WHERE c.certificate_code = _certificate_code
  LIMIT 1
$$;