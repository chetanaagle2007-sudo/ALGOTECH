-- Same-client relationships. Forward migration; do not edit 0001-0006.
-- Requires PostgreSQL 15+. Validate existing rows; do not silently repair them.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

DO $$
BEGIN
  IF current_setting('server_version_num')::integer < 150000 THEN
    RAISE EXCEPTION 'PostgreSQL 15 or newer required';
  END IF;
END;
$$;

ALTER TABLE public.enquiries
  ADD CONSTRAINT enquiries_id_client_id_key UNIQUE (id, client_id);
ALTER TABLE public.proposals
  ADD CONSTRAINT proposals_id_client_id_key UNIQUE (id, client_id);

-- Replace, not duplicate, the existing foreign keys to avoid ambiguous
-- relationships in PostgREST. Preserve null-on-delete for the optional ID.

ALTER TABLE public.proposals
  DROP CONSTRAINT proposals_enquiry_id_fkey,
  ADD CONSTRAINT proposals_enquiry_id_fkey
    FOREIGN KEY (enquiry_id, client_id)
    REFERENCES public.enquiries(id, client_id)
    ON DELETE SET NULL (enquiry_id)
    ON UPDATE NO ACTION;

ALTER TABLE public.projects
  DROP CONSTRAINT projects_enquiry_id_fkey,
  ADD CONSTRAINT projects_enquiry_id_fkey
    FOREIGN KEY (enquiry_id, client_id)
    REFERENCES public.enquiries(id, client_id)
    ON DELETE SET NULL (enquiry_id)
    ON UPDATE NO ACTION;

ALTER TABLE public.projects
  DROP CONSTRAINT projects_proposal_id_fkey,
  ADD CONSTRAINT projects_proposal_id_fkey
    FOREIGN KEY (proposal_id, client_id)
    REFERENCES public.proposals(id, client_id)
    ON DELETE SET NULL (proposal_id)
    ON UPDATE NO ACTION;

ALTER TABLE public.invoices
  DROP CONSTRAINT invoices_project_id_fkey,
  ADD CONSTRAINT invoices_project_id_fkey
    FOREIGN KEY (project_id, client_id)
    REFERENCES public.projects(id, client_id)
    ON DELETE SET NULL (project_id)
    ON UPDATE NO ACTION;

ALTER TABLE public.invoices
  DROP CONSTRAINT invoices_proposal_id_fkey,
  ADD CONSTRAINT invoices_proposal_id_fkey
    FOREIGN KEY (proposal_id, client_id)
    REFERENCES public.proposals(id, client_id)
    ON DELETE SET NULL (proposal_id)
    ON UPDATE NO ACTION;

ALTER TABLE public.conversations
  DROP CONSTRAINT conversations_project_id_fkey,
  ADD CONSTRAINT conversations_project_id_fkey
    FOREIGN KEY (project_id, client_id)
    REFERENCES public.projects(id, client_id)
    ON DELETE SET NULL (project_id)
    ON UPDATE NO ACTION;

COMMIT;
