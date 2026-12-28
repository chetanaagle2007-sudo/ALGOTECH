BEGIN READ ONLY;
SELECT current_setting('server_version') AS server_version;
WITH expected(name) AS (VALUES
 ('deliver_portal_message'), ('create_portal_proposal'), ('create_portal_invoice'), ('create_portal_project'),
 ('submit_portal_enquiry'), ('claim_enquiry_email'), ('finish_enquiry_email'), ('update_portal_enquiry'),
 ('authorized_document_version_delivery'), ('list_authorized_document_versions'), ('append_project_document_version'),
 ('reserve_enquiry_client_invite'), ('create_document_folder'), ('set_document_workspace_access'),
 ('save_project_milestone'), ('submit_project_feedback'), ('admin_operational_overview'),
 ('update_portal_project'), ('update_billing_settings'), ('acknowledge_portal_nda')
)
SELECT e.name,p.oid::regprocedure AS signature,
  has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute,
  has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute,
  has_function_privilege('service_role',p.oid,'EXECUTE') AS service_execute
FROM expected e LEFT JOIN (SELECT p.* FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public') p
  ON p.proname=e.name ORDER BY e.name;
SELECT c.relname,c.relrowsecurity,c.relforcerowsecurity FROM pg_class c
JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public'
  AND c.relname IN ('enquiry_submission_limits','enquiry_email_outbox','enquiry_client_invitations');
SELECT schemaname,tablename,policyname,qual FROM pg_policies WHERE schemaname='public'
  AND policyname IN ('invoices_select_own_or_admin','invoice_items_select_own_or_admin');
SELECT tgname,tgenabled FROM pg_trigger WHERE tgname IN ('check_enquiry_conversion_identity','seed_default_document_folders');
SELECT has_table_privilege('authenticated','public.enquiries','INSERT') AS authenticated_enquiry_insert;
ROLLBACK;
