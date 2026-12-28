import { SeoHead } from '@/components/SeoHead';
import { MessagesWorkspace } from '@/components/portal/MessagesWorkspace';
import { PortalShell } from '@/components/portal/PortalShell';

export default function ClientMessagesPage() {
  return (
    <>
      <SeoHead title="Messages" description="Direct two-way ALGOTECH portal messaging." path="/client/messages" noIndex />
      <PortalShell
        mode="client"
        title="Messages & File Exchange"
        subtitle="Persistent two-way communication and private file attachments with ALGOTECH"
      >
        <MessagesWorkspace mode="client" />
      </PortalShell>
    </>
  );
}
