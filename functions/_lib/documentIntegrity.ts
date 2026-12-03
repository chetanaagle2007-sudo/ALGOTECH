export async function verifyDocumentBytes(
  stream: ReadableStream<Uint8Array>,
  expectedSize: number,
  expectedSha256: string,
): Promise<boolean> {
  const reader = stream.getReader();
  const bytes = new Uint8Array(expectedSize);
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.byteLength > expectedSize) {
        void reader.cancel().catch(() => undefined);
        return false;
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  if (length !== expectedSize) return false;
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('') === expectedSha256;
}
