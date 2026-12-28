BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
CREATE TABLE public.enquiry_submission_limits (
  scope_key text PRIMARY KEY CHECK (scope_key ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz NOT NULL,
  requests integer NOT NULL CHECK (requests > 0)
);
CREATE INDEX enquiry_submission_limits_age ON public.enquiry_submission_limits(window_started_at);
CREATE TABLE public.enquiry_email_outbox (
  enquiry_id uuid PRIMARY KEY REFERENCES public.enquiries(id) ON DELETE CASCADE,
  queued_at timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0,
  claim_id uuid,
  claimed_at timestamptz,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  review_required boolean NOT NULL DEFAULT false,
  accepted_at timestamptz,
  provider_message_id text
);
ALTER TABLE public.enquiry_submission_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiry_submission_limits FORCE ROW LEVEL SECURITY;
ALTER TABLE public.enquiry_email_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiry_email_outbox FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.enquiry_submission_limits, public.enquiry_email_outbox FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.enquiry_submission_limits TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.enquiry_email_outbox TO service_role;
CREATE INDEX enquiries_recent_submission_lookup ON public.enquiries(lower(email), form_type, created_at DESC);
REVOKE INSERT, UPDATE, DELETE ON public.enquiries FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.submit_portal_enquiry(p_actor_id uuid,p_scope_key text,p_enquiry jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE
  input public.enquiries%ROWTYPE;
  enquiry public.enquiries%ROWTYPE;
  request_count integer;
  observed_time timestamptz := clock_timestamp();
BEGIN
  input := jsonb_populate_record(NULL::public.enquiries,p_enquiry);
  IF p_scope_key IS NULL OR p_scope_key !~ '^[a-f0-9]{64}$'
    OR lower(coalesce(input.email,'')) !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    OR length(input.email)>180 OR coalesce(length(input.full_name),0) NOT BETWEEN 2 AND 120
    OR coalesce(length(input.subject_or_title),0) NOT BETWEEN 3 AND 180
    OR coalesce(length(input.details),0) NOT BETWEEN 15 AND 5000
  THEN RAISE EXCEPTION 'Invalid enquiry input'; END IF;
  INSERT INTO public.enquiry_submission_limits AS limits(scope_key,window_started_at,requests)
    VALUES(p_scope_key,observed_time,1)
  ON CONFLICT (scope_key) DO UPDATE SET
    requests=CASE WHEN limits.window_started_at <= excluded.window_started_at - interval '1 minute' THEN 1
      ELSE least(limits.requests+1,6) END,
    window_started_at=CASE WHEN limits.window_started_at <= excluded.window_started_at - interval '1 minute'
      THEN excluded.window_started_at ELSE limits.window_started_at END
  RETURNING requests INTO request_count;
  IF request_count>5 THEN RETURN jsonb_build_object('code','RATE_LIMITED'); END IF;
  -- Serialize deduplication across distinct IPs for the same form and email.
  PERFORM pg_advisory_xact_lock(hashtextextended(lower(input.email)||':'||input.form_type,143));
  SELECT * INTO enquiry FROM public.enquiries e
  WHERE e.client_id IS NOT DISTINCT FROM p_actor_id
    AND lower(e.email)=lower(input.email) AND e.form_type=input.form_type
    AND e.created_at>=observed_time-interval '2 minutes'
    AND (e.full_name,e.company_name,e.country,e.service_required,e.subject_or_title,e.details,e.currency,
      e.budget_range,e.expected_timeline,e.additional_requirements) IS NOT DISTINCT FROM
      (input.full_name,input.company_name,input.country,input.service_required,input.subject_or_title,input.details,input.currency,
      input.budget_range,input.expected_timeline,input.additional_requirements)
  ORDER BY e.created_at DESC LIMIT 1;
  IF FOUND THEN RETURN jsonb_build_object('code','DUPLICATE'); END IF;
  INSERT INTO public.enquiries(client_id,form_type,full_name,email,company_name,country,service_required,subject_or_title,
    details,currency,budget_range,expected_timeline,additional_requirements,correlation_id)
  VALUES(p_actor_id,input.form_type,input.full_name,lower(input.email),input.company_name,input.country,input.service_required,
    input.subject_or_title,input.details,input.currency,input.budget_range,input.expected_timeline,input.additional_requirements,
    input.correlation_id) RETURNING * INTO enquiry;
  INSERT INTO public.enquiry_email_outbox(enquiry_id) VALUES(enquiry.id);
  INSERT INTO public.notifications(user_id,type,title,body,link_path,entity_type,entity_id)
  SELECT r.user_id,'new_enquiry','New '||enquiry.form_type||' enquiry: '||enquiry.subject_or_title,
    enquiry.full_name||' submitted a '||enquiry.form_type||' enquiry.','/admin/enquiries','enquiry',enquiry.id
  FROM public.user_roles r WHERE r.role='admin';
  RETURN jsonb_build_object('code','RECORDED');
END;
$$;
REVOKE ALL ON FUNCTION public.submit_portal_enquiry(uuid,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_portal_enquiry(uuid,text,jsonb) TO service_role;

CREATE FUNCTION public.claim_enquiry_email() RETURNS jsonb
LANGUAGE sql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
  WITH next_job AS (
    SELECT o.enquiry_id FROM public.enquiry_email_outbox o
    WHERE o.claim_id IS NULL AND o.accepted_at IS NULL AND NOT o.review_required
      AND o.attempts < 5 AND o.next_attempt_at <= now()
    ORDER BY o.next_attempt_at,o.enquiry_id LIMIT 1 FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.enquiry_email_outbox o SET claim_id=gen_random_uuid(),claimed_at=now(),attempts=o.attempts+1
    FROM next_job n WHERE o.enquiry_id=n.enquiry_id RETURNING o.enquiry_id,o.claim_id
  )
  SELECT jsonb_build_object('claimId',c.claim_id,'enquiry',to_jsonb(e))
  FROM claimed c JOIN public.enquiries e ON e.id=c.enquiry_id;
$$;
CREATE FUNCTION public.finish_enquiry_email(p_claim_id uuid,p_outcome text,p_message_id text) RETURNS boolean
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
BEGIN
  IF p_outcome IS NULL OR p_outcome NOT IN ('accepted','retry','review')
    OR (p_outcome='accepted' AND coalesce(length(p_message_id),0) NOT BETWEEN 1 AND 250)
  THEN RAISE EXCEPTION 'Invalid enquiry email completion'; END IF;
  UPDATE public.enquiry_email_outbox o SET claim_id=NULL,claimed_at=NULL,
    accepted_at=CASE WHEN p_outcome='accepted' THEN now() END,
    provider_message_id=CASE WHEN p_outcome='accepted' THEN p_message_id END,
    review_required=p_outcome='review' OR (p_outcome='retry' AND o.attempts>=5),
    next_attempt_at=now()+make_interval(mins=>15*o.attempts)
  WHERE o.claim_id=p_claim_id AND o.accepted_at IS NULL;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_enquiry_email(), public.finish_enquiry_email(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_enquiry_email(), public.finish_enquiry_email(uuid,text,text) TO service_role;
COMMIT;
