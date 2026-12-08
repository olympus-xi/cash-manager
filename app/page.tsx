import { MonthView } from '@/components/month-view';
import { ensureDefaultCategories, listCategories } from '@/lib/data/categories';
import { listTransactionsForMonth } from '@/lib/data/transactions';
import { summarize } from '@/lib/domain/summary';
import { bangkokMonthKey } from '@/lib/months';
import { createServerSupabase } from '@/lib/supabase/server';

export default async function HomePage() {
  const supabase = await createServerSupabase();
  await ensureDefaultCategories(supabase);

  const month = bangkokMonthKey();
  const [categories, transactions] = await Promise.all([
    listCategories(supabase),
    listTransactionsForMonth(supabase, month),
  ]);

  const totals = summarize(transactions);

  return (
    <main className="min-h-dvh bg-slate-50">
      <MonthView
        month={month}
        categories={categories}
        transactions={transactions}
        totals={totals}
      />
    </main>
  );
}
