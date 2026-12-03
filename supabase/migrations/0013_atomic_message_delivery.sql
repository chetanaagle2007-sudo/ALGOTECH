BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
CREATE FUNCTION public.deliver_portal_message(
  p_actor_id uuid, p_client_id uuid, p_conversation_id uuid, p_project_id uuid,
  p_subject text, p_body text, p_attachments jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE
  actor_role text;
  conversation public.conversations%ROWTYPE;
  message public.messages%ROWTYPE;
BEGIN
  SELECT role INTO actor_role FROM public.user_roles WHERE user_id=p_actor_id FOR SHARE;
  IF actor_role IS NULL OR (actor_role<>'admin' AND p_client_id IS DISTINCT FROM p_actor_id)
    OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=p_client_id)
  THEN RAISE EXCEPTION 'Unauthorized message actor or client' USING ERRCODE='42501'; END IF;
  IF coalesce(length(btrim(p_body)),0) NOT BETWEEN 1 AND 5000 OR
    jsonb_typeof(p_attachments) IS DISTINCT FROM 'array'
  THEN RAISE EXCEPTION 'Invalid message'; END IF;
  IF jsonb_array_length(p_attachments)>5 THEN RAISE EXCEPTION 'Too many attachments'; END IF;
  IF p_conversation_id IS NULL THEN
    IF p_attachments <> '[]'::jsonb OR coalesce(length(btrim(p_subject)),0) NOT BETWEEN 1 AND 160
    THEN RAISE EXCEPTION 'Invalid new conversation'; END IF;
    IF p_project_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.projects WHERE id=p_project_id AND client_id=p_client_id FOR SHARE
    ) THEN RAISE EXCEPTION 'Project is outside the client scope' USING ERRCODE='42501'; END IF;
    INSERT INTO public.conversations(client_id,project_id,subject,created_by,last_message_at)
      VALUES(p_client_id,p_project_id,p_subject,p_actor_id,now()) RETURNING * INTO conversation;
  ELSE
    SELECT * INTO conversation FROM public.conversations WHERE id=p_conversation_id FOR UPDATE;
    IF NOT FOUND OR conversation.client_id IS DISTINCT FROM p_client_id
    THEN RAISE EXCEPTION 'Conversation is outside the client scope' USING ERRCODE='42501'; END IF;
  END IF;
  INSERT INTO public.messages(conversation_id,sender_id,sender_role,body)
    VALUES(conversation.id,p_actor_id,actor_role,p_body) RETURNING * INTO message;
  IF EXISTS (
    SELECT FROM jsonb_to_recordset(p_attachments) a("objectPath" text,"fileName" text)
    WHERE split_part(a."objectPath",'/',1) IS DISTINCT FROM p_client_id::text
      OR split_part(a."objectPath",'/',2) IS DISTINCT FROM conversation.id::text
      OR array_length(string_to_array(a."objectPath",'/'),1) IS DISTINCT FROM 3
      OR coalesce(length(a."fileName"),0) NOT BETWEEN 1 AND 160
  ) THEN RAISE EXCEPTION 'Invalid attachment scope'; END IF;
  INSERT INTO public.message_attachments(message_id,conversation_id,uploader_id,object_path,file_name,mime_type,size_bytes)
    SELECT message.id,conversation.id,p_actor_id,a."objectPath",a."fileName",a."mimeType",a."sizeBytes"
    FROM jsonb_to_recordset(p_attachments) a("objectPath" text,"fileName" text,"mimeType" text,"sizeBytes" bigint);
  UPDATE public.conversations SET last_message_at=greatest(last_message_at,message.created_at) WHERE id=conversation.id;
  IF actor_role='admin' THEN
    INSERT INTO public.notifications(user_id,type,title,body,link_path,entity_type,entity_id)
    VALUES(p_client_id,'new_message','New message from ALGOTECH',left(p_body,140),
      '/client/messages?conversationId='||conversation.id,'conversation',conversation.id);
  ELSE
    INSERT INTO public.notifications(user_id,type,title,body,link_path,entity_type,entity_id)
    SELECT r.user_id,'new_message','New message from '||p.full_name,left(p_body,140),
      '/admin/messages?conversationId='||conversation.id,'conversation',conversation.id
    FROM public.user_roles r CROSS JOIN public.profiles p WHERE r.role='admin' AND p.id=p_actor_id;
  END IF;
  RETURN jsonb_build_object('id',message.id,'conversation_id',conversation.id,'sender_id',message.sender_id,
    'sender_role',message.sender_role,'body',message.body,'read_at',message.read_at,'created_at',message.created_at);
END;
$$;
REVOKE ALL ON FUNCTION public.deliver_portal_message(uuid,uuid,uuid,uuid,text,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.deliver_portal_message(uuid,uuid,uuid,uuid,text,text,jsonb) TO service_role;
COMMIT;
