'use server';

import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase/server';

export async function requestLoginOtp(
  email: string,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: { shouldCreateUser: false },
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
