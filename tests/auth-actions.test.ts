import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  signInWithOtp: vi.fn(),
  verifyOtp: vi.fn(),
  signOut: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabase: vi.fn(async () => ({
    auth: {
      signInWithOtp: mocks.signInWithOtp,
      verifyOtp: mocks.verifyOtp,
      signOut: mocks.signOut,
    },
  })),
}));

vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));

vi.mock('next/headers', () => ({
  headers: vi.fn(async () => new Headers({ origin: 'https://app.test' })),
}));

import { requestLoginOtp, signOut, verifyLoginOtp } from '@/lib/actions/auth';

describe('auth actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends an OTP without allowing new sign-ups', async () => {
    mocks.signInWithOtp.mockResolvedValue({ error: null });

    const result = await requestLoginOtp(' me@example.com ');

    expect(result).toEqual({ ok: true });
    expect(mocks.signInWithOtp).toHaveBeenCalledWith({
      email: 'me@example.com',
      options: {
        shouldCreateUser: false,
        emailRedirectTo: 'https://app.test/auth/callback',
      },
    });
  });

  it('returns a Thai error when sending the OTP fails', async () => {
    mocks.signInWithOtp.mockResolvedValue({ error: { message: 'rate limited' } });

    const result = await requestLoginOtp('me@example.com');

    expect(result).toEqual({ ok: false, error: 'ส่งรหัสไม่สำเร็จ ลองใหม่อีกครั้ง' });
  });

  it('verifies the trimmed code and redirects home', async () => {
    mocks.verifyOtp.mockResolvedValue({ error: null });

    await verifyLoginOtp('me@example.com', ' 123456 ');

    expect(mocks.verifyOtp).toHaveBeenCalledWith({
      email: 'me@example.com',
      token: '123456',
      type: 'email',
    });
    expect(mocks.redirect).toHaveBeenCalledWith('/');
  });

  it('returns a Thai error for an invalid code and does not redirect', async () => {
    mocks.verifyOtp.mockResolvedValue({ error: { message: 'invalid' } });

    const result = await verifyLoginOtp('me@example.com', '000000');

    expect(result).toEqual({ ok: false, error: 'รหัสไม่ถูกต้องหรือหมดอายุ' });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it('signs out and redirects to the login page', async () => {
    mocks.signOut.mockResolvedValue({ error: null });

    await signOut();

    expect(mocks.signOut).toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith('/login');
  });
});
