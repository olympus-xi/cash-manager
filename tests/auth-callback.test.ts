import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  createServerSupabase: vi.fn(),
  exchangeCodeForSession: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabase: mocks.createServerSupabase,
}));

import { GET } from '@/app/auth/callback/route';

describe('auth callback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createServerSupabase.mockResolvedValue({
      auth: { exchangeCodeForSession: mocks.exchangeCodeForSession },
    });
  });

  it('exchanges the code and redirects home', async () => {
    mocks.exchangeCodeForSession.mockResolvedValue({ error: null });

    const response = await GET(new NextRequest('https://app.test/auth/callback?code=abc'));

    expect(mocks.exchangeCodeForSession).toHaveBeenCalledWith('abc');
    expect(response.headers.get('location')).toBe('https://app.test/');
  });

  it('redirects to login when the exchange fails', async () => {
    mocks.exchangeCodeForSession.mockResolvedValue({ error: { message: 'invalid' } });

    const response = await GET(new NextRequest('https://app.test/auth/callback?code=abc'));

    expect(response.headers.get('location')).toBe('https://app.test/login?error=auth');
  });

  it('redirects to login when the code is missing', async () => {
    const response = await GET(new NextRequest('https://app.test/auth/callback'));

    expect(mocks.exchangeCodeForSession).not.toHaveBeenCalled();
    expect(response.headers.get('location')).toBe('https://app.test/login?error=auth');
  });
});
