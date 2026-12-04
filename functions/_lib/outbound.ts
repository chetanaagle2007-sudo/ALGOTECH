export interface OutboundEnv {
  OUTBOUND_COMMUNICATIONS_PAUSED?: string;
}

export function outboundPaused(env: OutboundEnv): boolean {
  return env.OUTBOUND_COMMUNICATIONS_PAUSED?.trim().toLowerCase() === 'true';
}
