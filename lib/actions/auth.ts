'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase/server';

async function currentOrigin(): Promise<string> {
  const headerStore = await headers();
  const origin = headerStore.get('origin');
  if (origin) return origin;

  const host = headerStore.get('x-forwarded-host') ?? headerStore.get('host');
  const protocol = headerStore.get('x-forwarded-proto') ?? 'http';
  return host ? `${protocol}://${host}` : 'http://localhost:3000';
}

export async function requestLoginOtp(
  email: string,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createServerSupabase();
  const origin = await currentOrigin();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return { ok: false, error: 'ส่งรหัสไม่สำเร็จ ลองใหม่อีกครั้ง' };
  }

  return { ok: true };
}

export async function verifyLoginOtp(
  email: string,
  token: string,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: 'email',
  });

  if (error) {
    return { ok: false, error: 'รหัสไม่ถูกต้องหรือหมดอายุ' };
  }

  redirect('/');
}

export async function signOut(): Promise<void> {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect('/login');
}
