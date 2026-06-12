
-- 1) store_link opcional
ALTER TABLE public.products ALTER COLUMN store_link DROP NOT NULL;
ALTER TABLE public.products ALTER COLUMN store_link DROP DEFAULT;

-- 2) tutorial_seen
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS tutorial_seen boolean NOT NULL DEFAULT false;

-- 3) product_likes
CREATE TABLE IF NOT EXISTS public.product_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  app_user_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, app_user_id)
);
GRANT SELECT ON public.product_likes TO anon, authenticated;
GRANT ALL ON public.product_likes TO service_role;
ALTER TABLE public.product_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view likes" ON public.product_likes FOR SELECT USING (true);

-- 4) chat_messages
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  app_user_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  from_admin boolean NOT NULL DEFAULT false,
  message text NOT NULL,
  read_by_recipient boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.chat_messages TO anon, authenticated;
GRANT ALL ON public.chat_messages TO service_role;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view all chat" ON public.chat_messages FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Public can view chat" ON public.chat_messages FOR SELECT USING (true);

CREATE INDEX IF NOT EXISTS chat_messages_user_idx ON public.chat_messages(app_user_id, created_at);
CREATE INDEX IF NOT EXISTS product_likes_product_idx ON public.product_likes(product_id);
