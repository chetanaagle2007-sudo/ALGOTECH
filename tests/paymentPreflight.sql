BEGIN READ ONLY;
SELECT current_database(), current_user;
SELECT invoice_id, count(*) AS unresolved_orders FROM public.payments
WHERE provider='razorpay' AND status IN ('created','pending','authorized','failed')
GROUP BY invoice_id HAVING count(*) > 1;
SELECT (SELECT count(*) FROM public.payments) AS payments,
  (SELECT count(*) FROM public.payment_events) AS payment_events,
  (SELECT count(*) FROM public.refunds) AS refunds,
  (SELECT count(*) FROM public.invoices WHERE paid_minor<>0 OR refunded_minor<>0) AS invoices_with_balances;
SELECT conrelid::regclass, conname, pg_get_constraintdef(oid)
FROM pg_constraint WHERE (conrelid='public.payments'::regclass AND conname='payments_invoice_id_fkey')
  OR (conrelid='public.refunds'::regclass AND conname='refunds_payment_id_fkey');
SELECT rolname, rolbypassrls FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role');
ROLLBACK;
