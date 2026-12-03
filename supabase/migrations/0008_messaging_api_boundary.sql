-- Forward migration: browser roles must use the validated messaging API.
-- Preserve authorized table reads and backend-created signed capabilities.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'message-attachments' AND public = false) THEN
    RAISE EXCEPTION 'Expected private message-attachments bucket is missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE oid = 'storage.objects'::regclass AND relrowsecurity) THEN
    RAISE EXCEPTION 'Storage objects RLS is not enabled';
  END IF;
END;
$$;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.conversations, public.messages, public.message_attachments
  FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS conversations_insert_own_or_admin ON public.conversations;
DROP POLICY IF EXISTS messages_insert_own_or_admin ON public.messages;
DROP POLICY IF EXISTS messages_update_read_state ON public.messages;
DROP POLICY IF EXISTS message_attachments_insert_own_or_admin ON public.message_attachments;

-- These earlier policies allowed raw access based only on a path prefix.
DROP POLICY IF EXISTS storage_message_attachments_read ON storage.objects;
DROP POLICY IF EXISTS storage_message_attachments_upload ON storage.objects;

-- A restrictive policy prevents other permissive Storage policies from
-- reopening this bucket. It does not alter policies for other buckets.
CREATE POLICY storage_message_attachments_backend_only
  ON storage.objects AS RESTRICTIVE FOR ALL TO anon, authenticated
  USING (bucket_id <> 'message-attachments')
  WITH CHECK (bucket_id <> 'message-attachments');

-- Abort on unexpected inherited or column-level write grants.
DO $$
DECLARE
  browser_role text;
  target_table text;
BEGIN
  FOREACH browser_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    FOREACH target_table IN ARRAY ARRAY['public.conversations', 'public.messages', 'public.message_attachments'] LOOP
      IF has_table_privilege(browser_role, target_table, 'INSERT, UPDATE, DELETE, TRUNCATE')
        OR has_any_column_privilege(browser_role, target_table, 'INSERT, UPDATE') THEN
        RAISE EXCEPTION 'Unexpected effective messaging write privilege: % on %', browser_role, target_table;
      END IF;
      IF browser_role = 'authenticated' AND NOT has_table_privilege(browser_role, target_table, 'SELECT') THEN
        RAISE EXCEPTION 'Expected authenticated read privilege missing on %', target_table;
      END IF;
    END LOOP;
  END LOOP;
END;
$$;
COMMIT;
