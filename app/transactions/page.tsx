import { MonthSwitcher } from '@/components/month-switcher';
import { MonthView } from '@/components/month-view';
import { ensureDefaultCategories, listCategories } from '@/lib/data/categories';
import { listTransactionsForMonth } from '@/lib/data/transactions';
import { summarize } from '@/lib/domain/summary';
import { bangkokMonthKey, resolveMonthParam } from '@/lib/months';
import { createServerSupabase } from '@/lib/supabase/server';

export default async function TransactionsPage({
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

  const [categories, transactions] = await Promise.all([
    listCategories(supabase),
    listTransactionsForMonth(supabase, month),
  ]);

  const totals = summarize(transactions);

  return (
    <main className="min-h-dvh bg-slate-50">
      <div className="mx-auto w-full max-w-md px-4 pt-5">
        <MonthSwitcher month={month} maxMonth={currentMonth} />
      </div>
      <MonthView
        showHeader={false}
        month={month}
        categories={categories}
        transactions={transactions}
        totals={totals}
        defaultDate={month === currentMonth ? undefined : `${month}-01`}
      />
    </main>
  );
}
