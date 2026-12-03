import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { verifyDocumentBytes } from '../functions/_lib/documentIntegrity.ts';

test('document integrity rejects equal-length replacement and truncated or oversized bytes', async () => {
  const original = Uint8Array.of(0, 128, 255);
  const sha256 = createHash('sha256').update(original).digest('hex');
  function stream(bytes: Uint8Array) {
    return new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, 1));
        controller.enqueue(bytes.slice(1));
        controller.close();
      },
    });
  }
  assert.equal(await verifyDocumentBytes(stream(original), 3, sha256), true);
  assert.equal(await verifyDocumentBytes(stream(Uint8Array.of(0, 128, 254)), 3, sha256), false);
  assert.equal(await verifyDocumentBytes(stream(original.slice(0, 2)), 3, sha256), false);
  assert.equal(await verifyDocumentBytes(stream(original), 2, sha256), false);
});
