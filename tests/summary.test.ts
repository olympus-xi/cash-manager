import { describe, expect, it } from 'vitest';
import { categoryBreakdown, summarize } from '@/lib/domain/summary';
import type { Category, Transaction } from '@/lib/types';

const food: Category = {
  id: 'c1',
  name: 'อาหาร',
  kind: 'expense',
  icon: '🍜',
  color: '#f59e0b',
  sortOrder: 10,
  isDefault: true,
  isFallback: false,
};
const transport: Category = {
  ...food,
  id: 'c2',
  name: 'เดินทาง',
  icon: '🚌',
  color: '#3b82f6',
  sortOrder: 20,
};

function tx(overrides: Partial<Transaction> & Pick<Transaction, 'kind' | 'amountSatang' | 'categoryId'>): Transaction {
  return {
    id: 't1',
    occurredOn: '2026-12-08',
    note: null,
    ...overrides,
  };
}

describe('summarize', () => {
  it('returns zeros for no transactions', () => {
    expect(summarize([])).toEqual({
      incomeSatang: 0,
      expenseSatang: 0,
      balanceSatang: 0,
    });
  });

  it('adds income and expenses and computes the balance', () => {
    expect(
      summarize([
        tx({ kind: 'income', amountSatang: 3500000, categoryId: 'c9' }),
        tx({ kind: 'expense', amountSatang: 1200000, categoryId: 'c1' }),
      ]),
    ).toEqual({
      incomeSatang: 3500000,
      expenseSatang: 1200000,
      balanceSatang: 2300000,
    });
  });

  it('can produce a negative balance', () => {
    expect(
      summarize([tx({ kind: 'expense', amountSatang: 500, categoryId: 'c1' })]).balanceSatang,
    ).toBe(-500);
  });
});

describe('categoryBreakdown', () => {
  it('returns no rows for no transactions', () => {
    expect(categoryBreakdown([], [])).toEqual([]);
  });

  it('groups expenses, sorts descending, and excludes income', () => {
    const rows = categoryBreakdown(
      [
        tx({ kind: 'expense', amountSatang: 4000, categoryId: 'c1' }),
        tx({ kind: 'expense', amountSatang: 1000, categoryId: 'c2' }),
        tx({ kind: 'income', amountSatang: 100000, categoryId: 'c9' }),
      ],
      [food, transport],
    );

    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ categoryId: 'c1', name: 'อาหาร', totalSatang: 4000, percent: 80 });
    expect(rows[1]).toMatchObject({ categoryId: 'c2', name: 'เดินทาง', totalSatang: 1000, percent: 20 });
  });

  it('rounds percentages to one decimal', () => {
    const rows = categoryBreakdown(
      [
        tx({ kind: 'expense', amountSatang: 1000, categoryId: 'c1' }),
        tx({ kind: 'expense', amountSatang: 2000, categoryId: 'c2' }),
      ],
      [food, transport],
    );

    expect(rows[0].percent).toBe(66.7);
    expect(rows[1].percent).toBe(33.3);
  });

  it('buckets unknown categories under ไม่ระบุ', () => {
    const rows = categoryBreakdown(
      [tx({ kind: 'expense', amountSatang: 500, categoryId: 'missing' })],
      [food],
    );

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: 'ไม่ระบุ', totalSatang: 500, percent: 100 });
  });

  it('returns no rows when there are only incomes', () => {
    expect(
      categoryBreakdown([tx({ kind: 'income', amountSatang: 3500000, categoryId: 'c9' })], [food]),
    ).toEqual([]);
  });
});
