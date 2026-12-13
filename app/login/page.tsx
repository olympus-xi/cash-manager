import type { Metadata } from 'next';
import { LoginForm } from './login-form';

export const metadata: Metadata = {
  title: 'เข้าสู่ระบบ | รายรับรายจ่าย',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-emerald-50 px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500 text-3xl shadow-lg shadow-emerald-200">
            💰
          </div>
          <h1 className="text-2xl font-bold text-slate-900">รายรับรายจ่าย</h1>
          <p className="mt-1 text-sm text-slate-500">จดง่าย ดูภาพรวมรายเดือน</p>
        </div>
        <div className="rounded-3xl bg-white p-6 shadow-xl shadow-emerald-100/60">
          <LoginForm
            initialError={
              params.error === 'auth'
                ? 'ลิงก์เข้าสู่ระบบหมดอายุหรือใช้งานไม่ได้ กรุณาขอรหัสใหม่'
                : null
            }
          />
        </div>
      </div>
    </main>
  );
}
