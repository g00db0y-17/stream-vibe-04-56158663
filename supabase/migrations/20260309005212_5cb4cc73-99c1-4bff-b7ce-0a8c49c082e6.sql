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

  SELECT * INTO _existing
  FROM public.certificates
  WHERE user_id = _uid AND course_id = _course_id
  LIMIT 1;

  IF FOUND THEN
    UPDATE public.certificates
    SET user_name = COALESCE(_student_name, user_name),
        course_title = _course.title,
        instructor_name = COALESCE(_instructor_name, instructor_name),
        instructor_signature = _signature_text
    WHERE id = _existing.id
    RETURNING * INTO _existing;

    RETURN _existing;
  END IF;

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