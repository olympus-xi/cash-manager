import { BottomNav } from '@/components/bottom-nav';
import { signOut } from '@/lib/actions/auth';
import { ensureDefaultCategories, listCategories } from '@/lib/data/categories';
import { createServerSupabase } from '@/lib/supabase/server';
import { CategoryManager } from './category-manager';

export default async function SettingsPage() {
  const supabase = await createServerSupabase();
  await ensureDefaultCategories(supabase);
  const categories = await listCategories(supabase);

  return (
    <main className="min-h-dvh bg-slate-50 pb-28">
      <div className="mx-auto w-full max-w-md space-y-4 px-4 pt-6">
        <header>
          <p className="text-xs text-slate-400">จัดการ</p>
          <h1 className="text-xl font-bold text-slate-900">ตั้งค่า</h1>
        </header>

        <CategoryManager categories={categories} />

        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-2 text-sm font-semibold text-slate-700">ข้อมูลของฉัน</h2>
          <a
            href="/settings/export"
            className="block rounded-xl bg-emerald-50 py-3 text-center text-sm font-semibold text-emerald-600"
          >
            ดาวน์โหลดข้อมูล (CSV)
          </a>
        </section>

        <form action={signOut}>
          <button
            type="submit"
            className="w-full rounded-xl bg-white py-3 text-sm font-semibold text-rose-600 shadow-sm"
          >
            ออกจากระบบ
          </button>
        </form>
      </div>

      <BottomNav />
    </main>
  );
}
