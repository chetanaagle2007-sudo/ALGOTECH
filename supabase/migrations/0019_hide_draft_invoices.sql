BEGIN;
ALTER POLICY invoices_select_own_or_admin ON public.invoices
  USING ((client_id=auth.uid() AND status<>'draft') OR public.is_admin());
ALTER POLICY invoice_items_select_own_or_admin ON public.invoice_items
  USING (EXISTS (
    SELECT 1 FROM public.invoices i WHERE i.id=invoice_items.invoice_id
    AND ((i.client_id=auth.uid() AND i.status<>'draft') OR public.is_admin())
  ));
COMMIT;
