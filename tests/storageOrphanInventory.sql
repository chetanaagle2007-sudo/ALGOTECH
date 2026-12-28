-- Authorized maintenance only. This inventories candidates and never deletes.
BEGIN READ ONLY;
SELECT o.bucket_id, o.name, o.created_at
FROM storage.objects o
WHERE o.created_at < now() - interval '3 hours'
  AND (
    (o.bucket_id='project-documents'
      AND NOT EXISTS (SELECT FROM public.project_documents d WHERE d.bucket_id=o.bucket_id AND d.object_path=o.name)
      AND NOT EXISTS (SELECT FROM public.project_document_versions v WHERE v.object_path=o.name))
    OR
    (o.bucket_id='message-attachments'
      AND NOT EXISTS (SELECT FROM public.message_attachments a WHERE a.bucket_id=o.bucket_id AND a.object_path=o.name))
  )
ORDER BY o.created_at,o.bucket_id,o.name
LIMIT 100;
ROLLBACK;
