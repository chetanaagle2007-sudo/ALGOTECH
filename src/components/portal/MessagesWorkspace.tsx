import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, MessageSquare, Paperclip, Plus, Send } from 'lucide-react';
import { validateAttachmentMetadata } from '../../../shared/platform';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { useAuth } from '@/contexts/useAuth';
import { apiFetch } from '@/lib/platformApi';
import { subscribeToConversation } from '@/lib/supabaseClient';
import { cn } from '@/lib/utils';

interface ConversationRow {
  id: string;
  client_id: string;
  subject: string;
  status: string;
  last_message_at: string | null;
}

interface AttachmentRow {
  id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  object_path: string;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_role: 'client' | 'admin';
  body: string;
  read_at: string | null;
  created_at: string;
  attachments?: AttachmentRow[];
}

export function MessagesWorkspace({
  mode,
  clients = [],
}: {
  mode: 'client' | 'admin';
  clients?: Array<{ id: string; full_name: string; email: string }>;
}) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [bodyText, setBodyText] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newClientId, setNewClientId] = useState('');
  const [creatingNew, setCreatingNew] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadConversationsAndMessages = useCallback(async (targetId?: string) => {
    const query = targetId ? `?conversationId=${encodeURIComponent(targetId)}` : '';
    const res = await apiFetch<{ conversations: ConversationRow[]; messages: MessageRow[] }>(`/api/messages${query}`);
    if (res.ok && res.data) {
      setConversations(res.data.conversations);
      if (targetId) {
        setMessages(res.data.messages);
      } else if (res.data.conversations.length > 0) {
        const firstId = res.data.conversations[0].id;
        setSelectedId(firstId);
        const detail = await apiFetch<{ messages: MessageRow[] }>(`/api/messages?conversationId=${encodeURIComponent(firstId)}`);
        if (detail.ok && detail.data) setMessages(detail.data.messages);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    const query = selectedId ? `?conversationId=${encodeURIComponent(selectedId)}` : '';
    void apiFetch<{ conversations: ConversationRow[]; messages: MessageRow[] }>(`/api/messages${query}`).then(
      async (res) => {
        if (!active) return;
        if (res.ok && res.data) {
          setConversations(res.data.conversations);
          if (selectedId) {
            setMessages(res.data.messages);
          } else if (res.data.conversations.length > 0) {
            const firstId = res.data.conversations[0].id;
            setSelectedId(firstId);
            const detail = await apiFetch<{ messages: MessageRow[] }>(
              `/api/messages?conversationId=${encodeURIComponent(firstId)}`,
            );
            if (active && detail.ok && detail.data) setMessages(detail.data.messages);
          }
        }
        if (active) setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [selectedId]);

  // Selective Supabase Realtime subscription on active conversation
  useEffect(() => {
    if (!selectedId) return () => {};
    return subscribeToConversation(selectedId, () => {
      void loadConversationsAndMessages(selectedId);
    });
  }, [loadConversationsAndMessages, selectedId]);

  const handleSelectFiles = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const files = Array.from(e.target.files || []).slice(0, 3);
    for (const file of files) {
      const check = validateAttachmentMetadata({
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
      });
      if ('reason' in check) {
        setError(check.reason);
        return;
      }
    }
    setPendingFiles(files);
  };

  const handleDownloadAttachment = async (conversationId: string, objectPath: string) => {
    const res = await apiFetch<{ signedUrl: string }>('/api/messages/attachments', {
      method: 'POST',
      body: { action: 'download-url', conversationId, objectPath },
    });
    if (res.ok && res.data?.signedUrl) {
      window.open(res.data.signedUrl, '_blank', 'noopener,noreferrer');
    } else {
      setError(res.message || 'Unable to download attachment.');
    }
  };

  const handleMarkRead = async (messageId: string) => {
    await apiFetch(`/api/messages/${messageId}/read`, { method: 'PATCH' });
    await loadConversationsAndMessages(selectedId);
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!bodyText.trim()) return;
    setError(null);
    setSending(true);

    let targetConversationId = creatingNew ? '' : selectedId;
    const uploadedAttachments: Array<{
      objectPath: string;
      fileName: string;
      mimeType: string;
      sizeBytes: number;
    }> = [];

    if (pendingFiles.length > 0 && targetConversationId) {
      for (const file of pendingFiles) {
        const signRes = await apiFetch<{ objectPath: string; signedUploadUrl: string }>(
          '/api/messages/attachments',
          {
            method: 'POST',
            body: {
              action: 'upload-url',
              conversationId: targetConversationId,
              fileName: file.name,
              mimeType: file.type || 'application/octet-stream',
              sizeBytes: file.size,
            },
          },
        );
        if (!signRes.ok || !signRes.data?.signedUploadUrl) {
          setError(signRes.message || 'Unable to prepare attachment upload.');
          setSending(false);
          return;
        }
        const uploadPut = await fetch(signRes.data.signedUploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
          body: file,
        });
        if (!uploadPut.ok) {
          setError('Attachment upload failed.');
          setSending(false);
          return;
        }
        uploadedAttachments.push({
          objectPath: signRes.data.objectPath,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
        });
      }
    }

    const res = await apiFetch<{ conversationId: string }>('/api/messages', {
      method: 'POST',
      body: {
        conversationId: targetConversationId || undefined,
        clientId: mode === 'admin' && !targetConversationId ? newClientId : undefined,
        subject: !targetConversationId ? newSubject || 'Project Discussion' : undefined,
        body: bodyText.trim(),
        attachments: uploadedAttachments,
      },
    });

    setSending(false);
    if (!res.ok) {
      setError(res.message || 'Unable to deliver message.');
      return;
    }

    setBodyText('');
    setNewSubject('');
    setPendingFiles([]);
    setCreatingNew(false);
    targetConversationId = res.data?.conversationId || targetConversationId;
    setSelectedId(targetConversationId);
    await loadConversationsAndMessages(targetConversationId);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Conversation Sidebar */}
      <SurfaceCard className="p-4 lg:col-span-4">
        <div className="flex items-center justify-between border-b border-[#1E293B] pb-3">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-[#F8FAFC]">
            Conversations
          </h2>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setCreatingNew(true);
              setSelectedId('');
              setMessages([]);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New
          </Button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-xs text-[#94A3B8]">Loading conversations...</p>
        ) : conversations.length === 0 ? (
          <div className="py-10 text-center">
            <MessageSquare className="mx-auto h-7 w-7 text-[#94A3B8]" aria-hidden="true" />
            <p className="mt-2 text-xs text-[#94A3B8]">No conversations yet. Start one on the right.</p>
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {conversations.map((conv) => (
              <li key={conv.id}>
                <button
                  type="button"
                  onClick={() => {
                    setCreatingNew(false);
                    setSelectedId(conv.id);
                  }}
                  className={cn(
                    'flex min-h-[44px] w-full cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition-colors',
                    selectedId === conv.id && !creatingNew
                      ? 'border-[#10B981]/45 bg-[#10B981]/10'
                      : 'border-[#1E293B] bg-[#090B10]/80 hover:border-[#334155]',
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-[#F8FAFC]">{conv.subject}</span>
                    <StatusBadge status={conv.status} />
                  </div>
                  <span className="mt-1 text-[11px] text-[#94A3B8]">
                    {conv.last_message_at ? new Date(conv.last_message_at).toLocaleString() : 'New thread'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </SurfaceCard>

      {/* Message Thread & Composer */}
      <SurfaceCard className="flex flex-col border-t-emerald-bright p-4 sm:p-6 lg:col-span-8">
        {creatingNew || (!selectedId && conversations.length === 0) ? (
          <div className="mb-4 space-y-3 border-b border-[#1E293B] pb-4">
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">Start New Conversation</h2>
            {mode === 'admin' && (
              <div>
                <label htmlFor="msg-client-select" className="mb-1 block text-xs font-medium text-[#94A3B8]">
                  Select Client
                </label>
                <select
                  id="msg-client-select"
                  value={newClientId}
                  onChange={(e) => setNewClientId(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                >
                  <option value="">Choose a client account</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name || c.email} ({c.email})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <input
              type="text"
              aria-label="Conversation subject"
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="Conversation subject (e.g., Milestone 1 Architecture Questions)"
              className={cn(inputBaseClasses, getInputBorderClass(false))}
            />
          </div>
        ) : (
          <div className="mb-4 border-b border-[#1E293B] pb-3">
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              {conversations.find((c) => c.id === selectedId)?.subject || 'Conversation Thread'}
            </h2>
          </div>
        )}

        <div className="max-h-[420px] min-h-[240px] flex-1 space-y-3 overflow-y-auto rounded-md bg-[#0c141f] p-3">
          {messages.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#94A3B8]">
              No messages in this thread yet. Write your first message below.
            </p>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender_id === user?.id || msg.sender_role === mode;
              return (
                <div key={msg.id} className={cn('flex flex-col', isMine ? 'items-end' : 'items-start')}>
                  <div
                    className={cn(
                      'max-w-[85%] rounded-2xl border px-4 py-3 text-sm',
                      isMine
                        ? 'border-[#10B981]/35 bg-[#10B981]/12 text-[#F8FAFC]'
                        : 'border-[#1E293B] bg-[#090B10] text-[#F8FAFC]',
                    )}
                  >
                    <div className="mb-1 flex items-center gap-2 text-[11px] text-[#94A3B8]">
                      <span className="font-semibold text-[#34D399]">
                        {msg.sender_role === 'admin' ? 'ALGOTECH Team' : 'Client'}
                      </span>
                      <span>&middot;</span>
                      <span>{new Date(msg.created_at).toLocaleString()}</span>
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.body}</p>

                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mt-2.5 space-y-1.5 border-t border-[#1E293B] pt-2">
                        {msg.attachments.map((att) => (
                          <button
                            key={att.id}
                            type="button"
                            onClick={() => void handleDownloadAttachment(msg.conversation_id, att.object_path)}
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#101827] px-2.5 py-1 text-xs text-[#34D399] hover:border-[#10B981]/50"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{att.file_name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {!isMine && !msg.read_at && (
                    <button
                      type="button"
                      onClick={() => void handleMarkRead(msg.id)}
                      className="mt-1 cursor-pointer text-[11px] font-medium text-[#34D399] hover:underline"
                    >
                      Mark as read
                    </button>
                  )}
                  {msg.read_at && isMine && (
                    <span className="mt-0.5 text-[10px] text-slate-muted">Read</span>
                  )}
                </div>
              );
            })
          )}
        </div>

        <form onSubmit={handleSend} className="mt-4 space-y-3 border-t border-[#1E293B] pt-4">
          {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
          <textarea
            aria-label="Message"
            rows={3}
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            placeholder="Write a clear message to ALGOTECH..."
            className={cn(inputBaseClasses, 'resize-y', getInputBorderClass(false))}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            {selectedId && !creatingNew ? (
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#1E293B] bg-[#090B10] px-3.5 py-2 text-xs font-medium text-[#94A3B8] hover:border-[#10B981]/40 hover:text-[#F8FAFC]">
                <Paperclip className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                <span>{pendingFiles.length > 0 ? `${pendingFiles.length} file(s) staged` : 'Attach File (max 10 MB)'}</span>
                <input type="file" multiple className="sr-only" onChange={handleSelectFiles} />
              </label>
            ) : (
              <span className="text-xs text-slate-muted">Create thread first to attach private files.</span>
            )}

            <Button type="submit" size="md" variant="primary" disabled={sending || !bodyText.trim()}>
              <Send className="h-4 w-4" aria-hidden="true" />
              {sending ? 'Sending...' : 'Send Message'}
            </Button>
          </div>
        </form>
      </SurfaceCard>
    </div>
  );
}
