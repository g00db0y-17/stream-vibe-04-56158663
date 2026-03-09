
CREATE TABLE public.course_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  receiver_id UUID NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.course_messages ENABLE ROW LEVEL SECURITY;

-- Enrolled students can send messages to course creator
CREATE POLICY "Enrolled users can insert messages"
ON public.course_messages FOR INSERT
WITH CHECK (
  auth.uid() = sender_id
  AND EXISTS (
    SELECT 1 FROM public.course_enrollments
    WHERE course_id = course_messages.course_id
    AND user_id = auth.uid()
  )
);

-- Sender and receiver can view their messages
CREATE POLICY "Users can view their messages"
ON public.course_messages FOR SELECT
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Receiver can mark as read
CREATE POLICY "Receiver can update read status"
ON public.course_messages FOR UPDATE
USING (auth.uid() = receiver_id);

-- Also allow course creator to send replies (they may not be enrolled)
CREATE POLICY "Course creator can insert replies"
ON public.course_messages FOR INSERT
WITH CHECK (
  auth.uid() = sender_id
  AND EXISTS (
    SELECT 1 FROM public.courses
    WHERE id = course_messages.course_id
    AND user_id = auth.uid()
  )
);

ALTER PUBLICATION supabase_realtime ADD TABLE public.course_messages;
