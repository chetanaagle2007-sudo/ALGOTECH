\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE
  scope text := repeat('9',64);
  lookup text := gen_random_uuid()::text||'@example.invalid';
  payload jsonb;
  enquiry uuid;
  job jsonb;
  actor uuid := gen_random_uuid();
  client uuid := gen_random_uuid();
  other_client uuid := gen_random_uuid();
  unregistered_enquiry uuid;
BEGIN
  payload := jsonb_build_object('form_type','quote','full_name','Fixture requester','email',lookup,
    'company_name','','country','','service_required','Custom Software','subject_or_title','Fixture enquiry',
    'details','Fixture enquiry details','currency','INR','budget_range','','expected_timeline','','additional_requirements','');
  ASSERT (public.submit_portal_enquiry(NULL,scope,payload)->>'code')='RECORDED';
  ASSERT (public.submit_portal_enquiry(NULL,scope,payload)->>'code')='DUPLICATE';
  FOR n IN 3..5 LOOP
    ASSERT (public.submit_portal_enquiry(NULL,scope,payload)->>'code')='DUPLICATE';
  END LOOP;
  ASSERT (public.submit_portal_enquiry(NULL,scope,payload)->>'code')='RATE_LIMITED';
  SELECT id INTO STRICT enquiry FROM public.enquiries WHERE email=lookup;
  INSERT INTO auth.users(id,email) VALUES (actor,actor::text||'@example.invalid'),(client,lookup),
    (other_client,other_client::text||'@example.invalid');
  UPDATE public.user_roles SET role='admin' WHERE user_id=actor;
  ASSERT (public.update_portal_enquiry(actor,enquiry,'converted',NULL)->>'code')='CLIENT_REQUIRED';
  ASSERT (public.update_portal_enquiry(actor,enquiry,'converted',other_client)->>'code')='CLIENT_MISMATCH';
  BEGIN
    PERFORM public.update_portal_enquiry(actor,enquiry,'converted',client);
    RAISE EXCEPTION 'Unverified conversion succeeded';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  UPDATE auth.users SET email_confirmed_at=now() WHERE id=client;
  ASSERT (public.update_portal_enquiry(actor,enquiry,'converted',client)->>'code')='UPDATED';
  ASSERT EXISTS (SELECT FROM public.enquiries e WHERE e.id=enquiry AND e.client_id=client AND e.status='converted');
  ASSERT EXISTS (SELECT FROM public.enquiry_email_outbox WHERE enquiry_id=enquiry);
  job := public.claim_enquiry_email();
  ASSERT (job->'enquiry'->>'id')::uuid=enquiry;
  ASSERT public.finish_enquiry_email((job->>'claimId')::uuid,'review',NULL);
  ASSERT public.claim_enquiry_email() IS NULL;
  INSERT INTO public.enquiries(form_type,full_name,email,subject_or_title,details,status)
    VALUES('contact','Invite fixture','invite-'||actor||'@example.invalid','Invite fixture','Invite fixture details','under_review')
    RETURNING id INTO unregistered_enquiry;
  ASSERT (public.reserve_enquiry_client_invite(unregistered_enquiry,actor)->>'code')='RESERVED';
  ASSERT (public.reserve_enquiry_client_invite(unregistered_enquiry,actor)->>'code')='HELD';
  ASSERT NOT has_function_privilege('anon','public.submit_portal_enquiry(uuid,text,jsonb)','EXECUTE');
  ASSERT NOT has_table_privilege('authenticated','public.enquiries','INSERT');
END;
$$;
ROLLBACK;
