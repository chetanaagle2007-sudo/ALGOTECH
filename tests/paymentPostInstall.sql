BEGIN READ ONLY;
SELECT indexdef FROM pg_indexes WHERE schemaname='public' AND indexname='payments_one_unresolved_razorpay_order';
SELECT cls.relname, cls.relrowsecurity, cls.relforcerowsecurity
FROM pg_class cls JOIN pg_namespace n ON n.oid=cls.relnamespace
WHERE n.nspname='public' AND cls.relname='payment_email_outbox';
SELECT rel.relname, con.conname, con.convalidated, pg_get_constraintdef(con.oid)
FROM pg_constraint con JOIN pg_class rel ON rel.oid=con.conrelid
WHERE con.conrelid IN ('public.payments'::regclass,'public.refunds'::regclass)
  AND con.conname IN ('payments_invoice_id_fkey','refunds_payment_id_fkey');
SELECT p.oid::regprocedure, p.prosecdef, p.proconfig,
  has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute,
  has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute,
  has_function_privilege('service_role',p.oid,'EXECUTE') AS service_execute
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND p.proname IN ('reserve_razorpay_order','finalize_razorpay_order',
  'reconcile_razorpay_event','recover_razorpay_attempt','claim_payment_email','finish_payment_email');
ROLLBACK;
