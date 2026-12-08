import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Category, Kind } from '@/lib/types';

const mocks = vi.hoisted(() => ({
  createServerSupabase: vi.fn(),
  listCategories: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabase: mocks.createServerSupabase,
}));

vi.mock('@/lib/data/categories', () => ({
  listCategories: mocks.listCategories,
}));

vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }));

import { removeTransaction, saveTransaction } from '@/lib/actions/transactions';
import { buildMonthlyTrend } from '@/lib/data/transactions';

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

type DbCall = { op: 'insert' | 'update' | 'delete'; table: string; payload?: unknown };

function fakeSupabase() {
  const calls: DbCall[] = [];

  const supabase = {
    from(table: string) {
      const builder: Record<string, unknown> = {};
      builder.insert = (payload: unknown) => {
        calls.push({ op: 'insert', table, payload });
        return builder;
      };
      builder.update = (payload: unknown) => {
        calls.push({ op: 'update', table, payload });
        return builder;
      };
      builder.delete = () => {
        calls.push({ op: 'delete', table });
        return builder;
      };
      builder.eq = () => builder;
      builder.then = (resolve: (value: unknown) => unknown) =>
        resolve({ data: null, error: null });
      return builder;
    },
  };

  return { supabase, calls };
}

describe('saveTransaction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listCategories.mockResolvedValue([food]);
  });

  it('inserts validated satang amounts', async () => {
    const { supabase, calls } = fakeSupabase();
    mocks.createServerSupabase.mockResolvedValue(supabase);

    const result = await saveTransaction({
      kind: 'expense',
      amount: '120.50',
      categoryId: 'c1',
      occurredOn: '2026-12-08',
    });

    expect(result).toEqual({ ok: true });
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      op: 'insert',
      table: 'transactions',
      payload: {
        kind: 'expense',
        amount_satang: 12050,
        category_id: 'c1',
        occurred_on: '2026-12-08',
        note: null,
      },
    });
  });

  it('updates when the draft has an id', async () => {
    const { supabase, calls } = fakeSupabase();
    mocks.createServerSupabase.mockResolvedValue(supabase);

    const result = await saveTransaction({
      id: 't1',
      kind: 'expense',
      amount: '50',
      categoryId: 'c1',
      occurredOn: '2026-12-08',
    });

    expect(result).toEqual({ ok: true });
    expect(calls[0]).toMatchObject({ op: 'update', table: 'transactions' });
  });

  it('rejects an invalid amount without writing', async () => {
    const { supabase, calls } = fakeSupabase();
    mocks.createServerSupabase.mockResolvedValue(supabase);

    const result = await saveTransaction({
      kind: 'expense',
      amount: '0',
      categoryId: 'c1',
      occurredOn: '2026-12-08',
    });

    expect(result).toEqual({ ok: false, error: 'จำนวนเงินต้องมากกว่า 0' });
    expect(calls).toHaveLength(0);
  });
});

describe('removeTransaction', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deletes the row and revalidates pages', async () => {
    const { supabase, calls } = fakeSupabase();
    mocks.createServerSupabase.mockResolvedValue(supabase);

    const result = await removeTransaction('t1');

    expect(result).toEqual({ ok: true });
    expect(calls).toEqual([{ op: 'delete', table: 'transactions' }]);
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/');
  });
});

describe('buildMonthlyTrend', () => {
  it('fills empty months and aggregates by Bangkok month', () => {
    const rows: Array<{ kind: Kind; amount_satang: number; occurred_on: string }> = [
      { kind: 'income', amount_satang: 10000, occurred_on: '2026-12-01' },
      { kind: 'expense', amount_satang: 2500, occurred_on: '2026-11-15' },
      { kind: 'expense', amount_satang: 999, occurred_on: '2026-06-30' },
    ];

    const trend = buildMonthlyTrend(rows, '2026-12', 6);

    expect(trend.map((point) => point.month)).toEqual([
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    expect(trend[4].totals).toEqual({
      incomeSatang: 0,
      expenseSatang: 2500,
      balanceSatang: -2500,
    });
    expect(trend[5].totals).toEqual({
      incomeSatang: 10000,
      expenseSatang: 0,
      balanceSatang: 10000,
    });
  });
});
