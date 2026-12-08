import { describe, expect, it } from 'vitest';
import { runClientAction } from '@/lib/action-result';

describe('runClientAction', () => {
  it('returns ok when the action succeeds', async () => {
    await expect(
      runClientAction(async () => ({ ok: true }), 'fallback'),
    ).resolves.toEqual({ ok: true });
  });

  it('keeps the action error', async () => {
    await expect(
      runClientAction(async () => ({ ok: false, error: 'ข้อความจากเซิร์ฟเวอร์' }), 'fallback'),
    ).resolves.toEqual({ ok: false, error: 'ข้อความจากเซิร์ฟเวอร์' });
  });

  it('uses the fallback when a failure has no message', async () => {
    await expect(runClientAction(async () => ({ ok: false }), 'fallback')).resolves.toEqual({
      ok: false,
      error: 'fallback',
    });
  });

  it('turns a rejected call into the fallback message', async () => {
    await expect(
      runClientAction(async () => {
        throw new Error('network down');
      }, 'fallback'),
    ).resolves.toEqual({ ok: false, error: 'fallback' });
  });

  it('rethrows a Next.js redirect so navigation still happens', async () => {
    const redirectError = Object.assign(new Error('NEXT_REDIRECT'), {
      digest: 'NEXT_REDIRECT;replace;/;123',
    });

    await expect(
      runClientAction(async () => {
        throw redirectError;
      }, 'fallback'),
    ).rejects.toBe(redirectError);
  });
});
