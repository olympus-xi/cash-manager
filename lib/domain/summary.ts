import type { Category, MonthlyTotals, Transaction } from '@/lib/types';

export interface CategoryBreakdownRow {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  totalSatang: number;
  percent: number;
}

export function summarize(
  transactions: Array<Pick<Transaction, 'kind' | 'amountSatang'>>,
): MonthlyTotals {
  const totals: MonthlyTotals = {
    incomeSatang: 0,
    expenseSatang: 0,
    balanceSatang: 0,
  };

  for (const transaction of transactions) {
    if (transaction.kind === 'income') totals.incomeSatang += transaction.amountSatang;
    else totals.expenseSatang += transaction.amountSatang;
  }

  totals.balanceSatang = totals.incomeSatang - totals.expenseSatang;
  return totals;
}

export function categoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
): CategoryBreakdownRow[] {
  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  const grouped = new Map<
    string,
    Omit<CategoryBreakdownRow, 'percent'>
  >();

  for (const transaction of transactions) {
    if (transaction.kind !== 'expense') continue;

    const category = categoriesById.get(transaction.categoryId);
    const key = category ? category.id : 'unknown';
    const existing = grouped.get(key) ?? {
      categoryId: key,
      name: category?.name ?? 'ไม่ระบุ',
      icon: category?.icon ?? '📦',
      color: category?.color ?? '#6b7280',
      totalSatang: 0,
    };

    existing.totalSatang += transaction.amountSatang;
    grouped.set(key, existing);
  }

  const expenseTotal = [...grouped.values()].reduce(
    (sum, row) => sum + row.totalSatang,
    0,
  );

  return [...grouped.values()]
    .map((row) => ({
      ...row,
      percent:
        expenseTotal > 0 ? Math.round((row.totalSatang / expenseTotal) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.totalSatang - a.totalSatang);
}
