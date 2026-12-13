'use client';

import { useState, useTransition } from 'react';
import { runClientAction } from '@/lib/action-result';
import { requestLoginOtp, verifyLoginOtp } from '@/lib/actions/auth';

export function LoginForm({ initialError = null }: { initialError?: string | null }) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(initialError);
  const [pending, startTransition] = useTransition();

  function handleRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await runClientAction(
        () => requestLoginOtp(email),
        'ส่งรหัสไม่สำเร็จ ลองใหม่อีกครั้ง',
      );
      if (!result.ok) {
        setError(result.error ?? 'ส่งรหัสไม่สำเร็จ ลองใหม่อีกครั้ง');
        return;
      }
      setStep('code');
    });
  }

  function handleVerify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await runClientAction(
        () => verifyLoginOtp(email, code),
        'รหัสไม่ถูกต้องหรือหมดอายุ',
      );
      if (!result.ok) {
        setError(result.error ?? 'รหัสไม่ถูกต้องหรือหมดอายุ');
      }
    });
  }

  if (step === 'code') {
    return (
      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <p className="text-sm font-medium text-slate-700">กรอกรหัส 6 หลัก</p>
          <p className="mt-1 break-all text-xs text-slate-500">
            ส่งไปที่ {email} — หรือคลิกลิงก์ในอีเมลเพื่อเข้าสู่ระบบทันที
          </p>
        </div>
        <input
          aria-label="รหัส OTP"
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="______"
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-center text-2xl tracking-[0.5em] text-slate-900 outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
        />
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        <button
          type="submit"
          disabled={pending || code.length !== 6}
          className="w-full rounded-xl bg-emerald-500 py-3 font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? 'กำลังตรวจสอบ…' : 'เข้าสู่ระบบ'}
        </button>
        <button
          type="button"
          onClick={() => {
            setStep('email');
            setCode('');
            setError(null);
          }}
          className="w-full text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          ใช้อีเมลอื่น
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleRequest} className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium text-slate-700">อีเมล</span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-900 outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
        />
      </label>
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      <button
        type="submit"
        disabled={pending || email.trim().length === 0}
        className="w-full rounded-xl bg-emerald-500 py-3 font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? 'กำลังส่งรหัส…' : 'ส่งรหัสเข้าสู่ระบบ'}
      </button>
      <p className="text-center text-xs text-slate-400">
        ระบบจะส่งรหัส 6 หลักไปที่อีเมลของคุณ
      </p>
    </form>
  );
}
