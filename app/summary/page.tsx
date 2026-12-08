import Link from 'next/link';
import { BottomNav } from '@/components/bottom-nav';
import { CategoryBreakdown } from '@/components/category-breakdown';
import { MonthSwitcher } from '@/components/month-switcher';
import { SummaryCards } from '@/components/summary-cards';
import { TrendChart } from '@/components/trend-chart';
import { ensureDefaultCategories, listCategories } from '@/lib/data/categories';
import { listMonthsTrend, listTransactionsForMonth } from '@/lib/data/transactions';
import { categoryBreakdown, summarize } from '@/lib/domain/summary';
import { bangkokMonthKey, resolveMonthParam } from '@/lib/months';
import { createServerSupabase } from '@/lib/supabase/server';

export default async function SummaryPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const params = await searchParams;
  const currentMonth = bangkokMonthKey();
  const requested = resolveMonthParam(params.month, currentMonth);
  const month = requested > currentMonth ? currentMonth : requested;

  const supabase = await createServerSupabase();
  await ensureDefaultCategories(supabase);

  const [categories, transactions, trend] = await Promise.all([
    listCategories(supabase),
    listTransactionsForMonth(supabase, month),
    listMonthsTrend(supabase, month, 6),
  ]);

  const totals = summarize(transactions);
  const rows = categoryBreakdown(transactions, categories);

  return (
    <main className="min-h-dvh bg-slate-50 pb-24">
      <div className="mx-auto w-full max-w-md space-y-4 px-4 pt-6">
        <header>
          <p className="text-xs text-slate-400">แดชบอร์ด</p>
          <h1 className="text-xl font-bold text-slate-900">สรุปเดือน</h1>
        </header>

        <MonthSwitcher month={month} maxMonth={currentMonth} basePath="/summary" />

        <SummaryCards totals={totals} />
        <CategoryBreakdown rows={rows} expenseTotal={totals.expenseSatang} />
        <TrendChart points={trend} />

        <Link
          href={`/transactions?month=${month}`}
          className="block rounded-xl bg-white py-3 text-center text-sm font-semibold text-emerald-600 shadow-sm"
        >
          ดูรายการเดือนนี้
        </Link>
      </div>

      <BottomNav />
    </main>
  );
}
