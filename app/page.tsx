import { MonthView } from '@/components/month-view';
import { ensureDefaultCategories, listCategories } from '@/lib/data/categories';
import { listTransactionsForMonth } from '@/lib/data/transactions';
import { bangkokMonthKey } from '@/lib/months';
import { createServerSupabase } from '@/lib/supabase/server';
import type { MonthlyTotals } from '@/lib/types';

export default async function HomePage() {
  const supabase = await createServerSupabase();
  await ensureDefaultCategories(supabase);

  const month = bangkokMonthKey();
  const [categories, transactions] = await Promise.all([
    listCategories(supabase),
    listTransactionsForMonth(supabase, month),
  ]);

  const totals = transactions.reduce<MonthlyTotals>(
    (accumulator, transaction) => {
      if (transaction.kind === 'income') accumulator.incomeSatang += transaction.amountSatang;
      else accumulator.expenseSatang += transaction.amountSatang;
      return accumulator;
    },
    { incomeSatang: 0, expenseSatang: 0, balanceSatang: 0 },
  );
  totals.balanceSatang = totals.incomeSatang - totals.expenseSatang;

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
