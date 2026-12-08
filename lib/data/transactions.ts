import type { SupabaseClient } from '@supabase/supabase-js';
import { addMonths, monthRange, type MonthKey } from '@/lib/months';
import type { Kind, MonthlyTotals, Transaction } from '@/lib/types';
import { mapTransactionRow } from '@/lib/data/mappers';

export interface MonthlyTrendPoint {
  month: MonthKey;
  totals: MonthlyTotals;
}

export interface CsvSourceRow {
  occurredOn: string;
  kind: Kind;
  amountSatang: number;
  categoryName: string;
  note: string | null;
}

export async function listTransactionsForMonth(
  supabase: SupabaseClient,
  month: MonthKey,
): Promise<Transaction[]> {
  const { start, endExclusive } = monthRange(month);

  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .gte('occurred_on', start)
    .lt('occurred_on', endExclusive)
    .order('occurred_on', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map((row) => mapTransactionRow(row as Record<string, unknown>));
}

export function buildMonthlyTrend(
  rows: Array<{ kind: Kind; amount_satang: number | string; occurred_on: string }>,
  endMonth: MonthKey,
  count = 6,
): MonthlyTrendPoint[] {
  const months = Array.from({ length: count }, (_, index) =>
    addMonths(endMonth, -(count - 1 - index)),
  );

  const totalsByMonth = new Map<MonthKey, MonthlyTotals>(
    months.map((month) => [
      month,
      { incomeSatang: 0, expenseSatang: 0, balanceSatang: 0 },
    ]),
  );

  for (const row of rows) {
    const month = row.occurred_on.slice(0, 7);
    const totals = totalsByMonth.get(month);
    if (!totals) continue;

    const amount = Number(row.amount_satang);
    if (row.kind === 'income') totals.incomeSatang += amount;
    else totals.expenseSatang += amount;
  }

  return months.map((month) => {
    const totals = totalsByMonth.get(month)!;
    totals.balanceSatang = totals.incomeSatang - totals.expenseSatang;
    return { month, totals };
  });
}

export async function listMonthsTrend(
  supabase: SupabaseClient,
  endMonth: MonthKey,
  count = 6,
): Promise<MonthlyTrendPoint[]> {
  const startMonth = addMonths(endMonth, -(count - 1));
  const { start } = monthRange(startMonth);
  const { endExclusive } = monthRange(endMonth);

  const { data, error } = await supabase
    .from('transactions')
    .select('kind, amount_satang, occurred_on')
    .gte('occurred_on', start)
    .lt('occurred_on', endExclusive);

  if (error) throw error;

  return buildMonthlyTrend(
    (data ?? []) as Array<{ kind: Kind; amount_satang: number; occurred_on: string }>,
    endMonth,
    count,
  );
}

export async function listAllTransactionsWithCategory(
  supabase: SupabaseClient,
): Promise<CsvSourceRow[]> {
  const { data, error } = await supabase
    .from('transactions')
    .select('occurred_on, kind, amount_satang, note, categories(name)')
    .order('occurred_on', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((raw) => {
    const row = raw as Record<string, unknown>;
    const category = Array.isArray(row.categories) ? row.categories[0] : row.categories;
    const categoryName =
      category && typeof category === 'object' && 'name' in category
        ? String((category as { name: unknown }).name)
        : 'ไม่ระบุ';

    return {
      occurredOn: String(row.occurred_on),
      kind: row.kind === 'income' ? 'income' : 'expense',
      amountSatang: Number(row.amount_satang),
      categoryName,
      note: row.note == null ? null : String(row.note),
    };
  });
}
