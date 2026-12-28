\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE
  a uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  other_client uuid := gen_random_uuid();
  p uuid := gen_random_uuid();
  other_project uuid := gen_random_uuid();
  m uuid;
  feedback jsonb;
  counts jsonb;
  acknowledgement jsonb;
BEGIN
  INSERT INTO auth.users(id,email) VALUES(a,a||'@example.invalid'),(c,c||'@example.invalid'),(other_client,other_client||'@example.invalid');
  UPDATE public.user_roles SET role='admin' WHERE user_id=a;
  INSERT INTO public.projects(id,client_id,title) VALUES(p,c,'Fixture work plan'),(other_project,other_client,'Other work plan');
  m := (public.save_project_milestone(p,a,NULL,'Build','','','in_progress',current_date)->>'id')::uuid;
  ASSERT m IS NOT NULL;
  ASSERT public.save_project_milestone(other_project,a,m,'Wrong scope','','','completed',NULL) IS NULL;
  ASSERT (public.save_project_milestone(p,a,m,'Build','','','completed',current_date)->>'status')='completed';
  ASSERT (SELECT count(*)=2 FROM public.notifications WHERE user_id=c AND entity_id=p);
  ASSERT public.submit_project_feedback(p,other_client,'Wrong scope') IS NULL;
  ASSERT public.submit_project_feedback(p,a,'Impersonation attempt') IS NULL;
  feedback := public.submit_project_feedback(p,c,'Fixture feedback');
  ASSERT feedback=public.submit_project_feedback(p,c,'Fixture feedback');
  ASSERT (SELECT count(*)=1 FROM public.project_feedback WHERE project_id=p);
  ASSERT (SELECT count(*)=1 FROM public.notifications WHERE user_id=a AND entity_id=p AND type='project_feedback');
  ASSERT (public.update_portal_project(p,a,'Enquiry Received','{"status":"Under Review"}','Fixture',false)->>'status')='Under Review';
  ASSERT public.update_portal_project(p,a,'Enquiry Received','{}','Stale announcement',true) IS NULL;
  ASSERT (public.update_portal_project(p,a,'Under Review','{}','Valid announcement',true)->>'status')='Under Review';
  ASSERT (SELECT count(*)=1 FROM public.project_activity WHERE project_id=p AND activity_type='admin_update');
  ASSERT (SELECT count(*)=1 FROM public.notifications WHERE entity_id=p AND type='project_status_changed');
  ASSERT (public.update_billing_settings(a,'{"default_tax_rate_bps":100}')->>'default_tax_rate_bps')='100';
  ASSERT EXISTS (SELECT FROM public.admin_audit_logs WHERE actor_user_id=a
    AND action='billing_settings_updated' AND metadata='{"fields":["default_tax_rate_bps"]}');
  acknowledgement := public.acknowledge_portal_nda(c,NULL,p,'First synthetic signature');
  ASSERT (acknowledgement->>'signed_by_name')='First synthetic signature';
  ASSERT public.acknowledge_portal_nda(c,NULL,p,'Second synthetic signature')=acknowledgement;
  ASSERT public.acknowledge_portal_nda(c,(acknowledgement->>'id')::uuid,p,'Overwrite attempt')=acknowledgement;
  ASSERT public.acknowledge_portal_nda(other_client,(acknowledgement->>'id')::uuid,NULL,'Wrong tenant') IS NULL;
  ASSERT (SELECT count(*)=1 FROM public.notifications WHERE entity_id=(acknowledgement->>'id')::uuid AND type='nda_acknowledged');
  counts := public.admin_operational_overview()->'metrics';
  ASSERT (counts->>'activeProjects')::integer>=2;
  ASSERT NOT has_function_privilege('authenticated','public.admin_operational_overview()','EXECUTE');
  ASSERT NOT has_table_privilege('authenticated','public.project_feedback','INSERT');
END;
$$;
ROLLBACK;
