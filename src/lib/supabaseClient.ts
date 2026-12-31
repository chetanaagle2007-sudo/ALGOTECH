import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

let browserClient: SupabaseClient | null = null;
let clientPromise: Promise<SupabaseClient | null> | null = null;

export function isSupabaseBrowserConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export async function loadSupabaseClient(): Promise<SupabaseClient | null> {
  if (!isSupabaseBrowserConfigured()) return null;
  if (browserClient) return browserClient;
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js')
      .then(({ createClient }) => {
        browserClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        });
        return browserClient;
      })
      .catch(() => {
        clientPromise = null;
        return null;
      });
  }
  return clientPromise;
}

export async function getAccessToken(): Promise<string | null> {
  const client = await loadSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token ?? null;
}

/**
 * Subscribes selectively to newly inserted messages for a single authorized conversation.
 */
export function subscribeToConversation(
  conversationId: string,
  onInsert: (message: Record<string, unknown>) => void,
): () => void {
  if (!isSupabaseBrowserConfigured() || !conversationId) return () => {};

  let cancelled = false;
  let activeClient: SupabaseClient | null = null;
  let channel: RealtimeChannel | null = null;

  void loadSupabaseClient().then((client) => {
    if (cancelled || !client) return;
    activeClient = client;
    channel = client
      .channel(`conversation:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            onInsert(payload.new as Record<string, unknown>);
          }
        },
      )
      .subscribe();
  });

  return () => {
    cancelled = true;
    if (activeClient && channel) {
      void activeClient.removeChannel(channel);
    }
  };
}

/**
 * Subscribes selectively to newly created notifications for the signed-in user.
 */
export function subscribeToUserNotifications(
  userId: string,
  onInsert: (notification: Record<string, unknown>) => void,
): () => void {
  if (!isSupabaseBrowserConfigured() || !userId) return () => {};

  let cancelled = false;
  let activeClient: SupabaseClient | null = null;
  let channel: RealtimeChannel | null = null;

  void loadSupabaseClient().then((client) => {
    if (cancelled || !client) return;
    activeClient = client;
    channel = client
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            onInsert(payload.new as Record<string, unknown>);
          }
        },
      )
      .subscribe();
  });

  return () => {
    cancelled = true;
    if (activeClient && channel) {
      void activeClient.removeChannel(channel);
    }
  };
}
