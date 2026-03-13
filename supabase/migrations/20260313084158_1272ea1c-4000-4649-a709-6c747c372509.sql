-- Allow admins to manage profile verification and profile fields for any user
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
CREATE POLICY "Admins can update all profiles"
ON public.profiles
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Allow admins to manage monetization state for any user
DROP POLICY IF EXISTS "Admins can update all monetization" ON public.monetization;
CREATE POLICY "Admins can update all monetization"
ON public.monetization
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));