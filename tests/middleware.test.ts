import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  createServerClient: vi.fn(),
  getUser: vi.fn(),
}));

vi.mock('@supabase/ssr', () => ({
  createServerClient: mocks.createServerClient,
}));

import { updateSession } from '@/lib/supabase/middleware';

describe('updateSession', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    mocks.createServerClient.mockReturnValue({
      auth: { getUser: mocks.getUser },
    });
  });

  it('forwards an auth code on /login to the callback route', async () => {
    const response = await updateSession(
      new NextRequest('http://localhost:3000/login?code=abc'),
    );

    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/auth/callback?code=abc',
    );
  });

  it('redirects unauthenticated protected routes to /login', async () => {
    const response = await updateSession(new NextRequest('http://localhost:3000/'));

    expect(response.headers.get('location')).toBe('http://localhost:3000/login');
  });
});
