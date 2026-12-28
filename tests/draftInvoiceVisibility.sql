\set ON_ERROR_STOP on
BEGIN;
INSERT INTO auth.users(id,email) VALUES
 ('1b1ae5bd-a641-4bbe-a796-0fedc0703a16','draft-invoice-owner@example.invalid'),
 ('c134f567-0148-42e9-9c73-a46b87fd37e1','draft-invoice-admin@example.invalid');
UPDATE public.user_roles SET role='admin' WHERE user_id='c134f567-0148-42e9-9c73-a46b87fd37e1';
INSERT INTO public.invoices(id,invoice_number,client_id,created_by,subtotal_minor,total_minor,due_date,status) VALUES
 ('894fe970-af0d-43e3-9e5a-95e0327c9592','FIX-RLS-DRAFT','1b1ae5bd-a641-4bbe-a796-0fedc0703a16',
  'c134f567-0148-42e9-9c73-a46b87fd37e1',100,100,current_date,'draft'),
 ('0031c81c-da31-4fe4-849d-71a373dda728','FIX-RLS-ISSUED','1b1ae5bd-a641-4bbe-a796-0fedc0703a16',
  'c134f567-0148-42e9-9c73-a46b87fd37e1',100,100,current_date,'issued');
INSERT INTO public.invoice_items(invoice_id,description,unit_amount_minor,line_total_minor)
SELECT id,'Fixture',100,100 FROM public.invoices WHERE invoice_number IN ('FIX-RLS-DRAFT','FIX-RLS-ISSUED');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','1b1ae5bd-a641-4bbe-a796-0fedc0703a16',true);
DO $$ BEGIN
  ASSERT (SELECT count(*)=1 FROM public.invoices WHERE invoice_number IN ('FIX-RLS-DRAFT','FIX-RLS-ISSUED'));
  ASSERT NOT EXISTS (SELECT FROM public.invoice_items WHERE invoice_id='894fe970-af0d-43e3-9e5a-95e0327c9592');
  ASSERT EXISTS (SELECT FROM public.invoice_items WHERE invoice_id='0031c81c-da31-4fe4-849d-71a373dda728');
END $$;
SELECT set_config('request.jwt.claim.sub','c134f567-0148-42e9-9c73-a46b87fd37e1',true);
DO $$ BEGIN
  ASSERT EXISTS (SELECT FROM public.invoice_items WHERE invoice_id='894fe970-af0d-43e3-9e5a-95e0327c9592');
END $$;
RESET ROLE;
ROLLBACK;
