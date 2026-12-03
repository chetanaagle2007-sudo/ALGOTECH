\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE
  fixture_admin uuid := gen_random_uuid();
  fixture_client uuid := gen_random_uuid();
  conversation_id_fixture uuid;
  message_id_fixture uuid;
BEGIN
  INSERT INTO auth.users(id,email) VALUES
    (fixture_admin,fixture_admin::text||'@example.invalid'), (fixture_client,fixture_client::text||'@example.invalid');
  UPDATE public.user_roles SET role='admin' WHERE user_id=fixture_admin;
  conversation_id_fixture := (public.deliver_portal_message(
    fixture_admin,fixture_client,NULL,NULL,'Fixture','First','[]')->>'conversation_id')::uuid;
  BEGIN
    PERFORM public.deliver_portal_message(fixture_admin,fixture_client,conversation_id_fixture,NULL,'Fixture','Fail attachment',
      jsonb_build_array(jsonb_build_object('objectPath',fixture_client||'/'||conversation_id_fixture||'/test.pdf',
        'fileName','test.pdf','mimeType','application/pdf','sizeBytes',0)));
    RAISE EXCEPTION 'Expected attachment failure';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  ASSERT (SELECT count(*)=1 FROM public.messages WHERE conversation_id=conversation_id_fixture);
  ASSERT (SELECT count(*)=1 FROM public.notifications WHERE entity_id=conversation_id_fixture);
  ASSERT NOT EXISTS (SELECT FROM public.message_attachments WHERE conversation_id=conversation_id_fixture);
  message_id_fixture := (public.deliver_portal_message(fixture_admin,fixture_client,conversation_id_fixture,NULL,'Fixture','Valid attachment',
    jsonb_build_array(jsonb_build_object('objectPath',fixture_client||'/'||conversation_id_fixture||'/test.pdf',
    'fileName','test.pdf','mimeType','application/pdf','sizeBytes',128)))->>'id')::uuid;
  ASSERT (SELECT count(*)=1 FROM public.message_attachments WHERE message_id=message_id_fixture);
END;
$$;
ROLLBACK;
