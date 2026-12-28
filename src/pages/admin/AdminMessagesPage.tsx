import { useEffect, useState } from 'react';
import { SeoHead } from '@/components/SeoHead';
import { MessagesWorkspace } from '@/components/portal/MessagesWorkspace';
import { PortalShell } from '@/components/portal/PortalShell';
import { apiFetch } from '@/lib/platformApi';

export default function AdminMessagesPage() {
  const [clients, setClients] = useState<Array<{ id: string; full_name: string; email: string }>>([]);

  useEffect(() => {
    void apiFetch<{ clients: Array<{ id: string; full_name: string; email: string }> }>('/api/admin/clients?limit=100').then((res) => {
      if (res.ok && res.data) setClients(res.data.clients);
    });
  }, []);

  return (
    <>
      <SeoHead title="Admin Messages" description="Client conversations." path="/admin/messages" noIndex />
      <PortalShell mode="admin" title="Client Conversations" subtitle="Respond to clients and share private technical attachments">
        <MessagesWorkspace mode="admin" clients={clients} />
      </PortalShell>
    </>
  );
}
