import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createServerSupabase: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabase: mocks.createServerSupabase,
}));

vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }));

import {
  removeCategory,
  reorderCategories,
  saveCategory,
} from '@/lib/actions/categories';
import {
  DEFAULT_CATEGORIES,
  ensureDefaultCategories,
} from '@/lib/data/categories';

type Row = Record<string, unknown>;

function fakeSupabase(options: {
  count?: number;
  singles?: Array<Row | null>;
  insertLog?: Row[];
  data?: Row[];
  error?: { code?: string; message?: string } | null;
} = {}) {
  const calls: string[] = [];
  const singles = [...(options.singles ?? [])];
  const updates: Array<Row & { id: unknown }> = [];
  let pendingUpdate: Row | null = null;
  const result: {
    supabase: { from: () => Record<string, unknown> };
    calls: string[];
    updates: Array<Row & { id: unknown }>;
    upsertOptions?: Record<string, unknown>;
  } = {
    supabase: { from: () => builder },
    calls,
    updates,
  };

  const builder: Record<string, unknown> = {};
  builder.select = () => builder;
  builder.order = () => builder;
  builder.limit = () => builder;
  builder.in = () => builder;
  builder.eq = (column: unknown, value: unknown) => {
    if (pendingUpdate) {
      updates.push({ ...pendingUpdate, id: value });
      pendingUpdate = null;
    }
    return builder;
  };
  builder.update = (payload: Row) => {
    calls.push('update');
    pendingUpdate = payload;
    return builder;
  };
  builder.delete = () => {
    calls.push('delete');
    return builder;
  };
  builder.insert = (rows: Row | Row[]) => {
    calls.push('insert');
    options.insertLog?.push(...(Array.isArray(rows) ? rows : [rows]));
    return builder;
  };
  builder.upsert = (rows: Row | Row[], upsertOptions: Record<string, unknown>) => {
    calls.push('upsert');
    options.insertLog?.push(...(Array.isArray(rows) ? rows : [rows]));
    result.upsertOptions = upsertOptions;
    return builder;
  };
  builder.single = async () => ({ data: singles.shift() ?? null, error: null });
  builder.then = (resolve: (value: unknown) => unknown) =>
    resolve({
      data: options.data ?? [],
      error: options.error ?? null,
      count: options.count ?? 0,
    });

  return result;
}

function categoryRow(overrides: Row = {}): Row {
  return {
    id: 'c1',
    name: 'อาหาร',
    kind: 'expense',
    icon: '🍜',
    color: '#f59e0b',
    sort_order: 10,
    is_default: true,
    is_fallback: false,
    ...overrides,
  };
}

describe('DEFAULT_CATEGORIES', () => {
  it('has exactly one fallback per kind', () => {
    expect(DEFAULT_CATEGORIES.filter((c) => c.isFallback && c.kind === 'expense')).toHaveLength(1);
    expect(DEFAULT_CATEGORIES.filter((c) => c.isFallback && c.kind === 'income')).toHaveLength(1);
  });

  it('includes the seeded food category', () => {
    expect(DEFAULT_CATEGORIES.some((c) => c.name === 'อาหาร' && c.kind === 'expense')).toBe(true);
  });
});

describe('ensureDefaultCategories', () => {
  beforeEach(() => vi.clearAllMocks());

  it('seeds defaults with an idempotent upsert', async () => {
    const insertLog: Row[] = [];
    const fake = fakeSupabase({ count: 0, insertLog });

    await ensureDefaultCategories(fake.supabase as never);

    expect(fake.calls).toContain('upsert');
    expect(fake.upsertOptions).toMatchObject({
      onConflict: 'user_id,kind,name',
      ignoreDuplicates: true,
    });
    expect(insertLog).toHaveLength(DEFAULT_CATEGORIES.length);
    expect(insertLog.filter((row) => row.is_fallback)).toHaveLength(2);
  });

  it('does nothing when categories already exist', async () => {
    const { supabase, calls } = fakeSupabase({ count: 3 });

    await ensureDefaultCategories(supabase as never);

    expect(calls).not.toContain('insert');
  });
});

describe('removeCategory', () => {
  beforeEach(() => vi.clearAllMocks());

  it('refuses to delete a fallback category', async () => {
    const { supabase, calls } = fakeSupabase({
      singles: [categoryRow({ id: 'c2', name: 'อื่น ๆ', is_fallback: true })],
    });
    mocks.createServerSupabase.mockResolvedValue(supabase);

    const result = await removeCategory('c2');

    expect(result).toEqual({ ok: false, error: 'ลบหมวด "อื่น ๆ" ไม่ได้' });
    expect(calls).not.toContain('update');
    expect(calls).not.toContain('delete');
  });

  it('moves transactions to the fallback before deleting the category', async () => {
    const { supabase, calls } = fakeSupabase({
      singles: [
        categoryRow(),
        categoryRow({ id: 'c2', name: 'อื่น ๆ', is_fallback: true }),
      ],
    });
    mocks.createServerSupabase.mockResolvedValue(supabase);

    const result = await removeCategory('c1');

    expect(result).toEqual({ ok: true });
    expect(calls.indexOf('update')).toBeGreaterThan(-1);
    expect(calls.indexOf('update')).toBeLessThan(calls.indexOf('delete'));
  });

  it('reports a missing category', async () => {
    const { supabase } = fakeSupabase({ singles: [null] });
    mocks.createServerSupabase.mockResolvedValue(supabase);

    const result = await removeCategory('missing');

    expect(result).toEqual({ ok: false, error: 'ไม่พบหมวด' });
  });
});

describe('reorderCategories', () => {
  beforeEach(() => vi.clearAllMocks());

  it('keeps the fallback at 999 and numbers the rest from 10', async () => {
    const { supabase, updates } = fakeSupabase({
      data: [
        { id: 'c1', is_fallback: false },
        { id: 'c2', is_fallback: false },
        { id: 'c4', is_fallback: true },
      ],
    });
    mocks.createServerSupabase.mockResolvedValue(supabase);

    const result = await reorderCategories(['c1', 'c4', 'c2']);

    expect(result).toEqual({ ok: true });
    expect(updates).toEqual([
      { id: 'c1', sort_order: 10 },
      { id: 'c2', sort_order: 20 },
      { id: 'c4', sort_order: 999 },
    ]);
  });
});

describe('saveCategory', () => {
  beforeEach(() => vi.clearAllMocks());

  it('rejects an empty name before touching the database', async () => {
    const result = await saveCategory({ name: '   ', kind: 'expense', icon: '', color: '#000' });

    expect(result).toEqual({ ok: false, error: 'กรุณากรอกชื่อหมวด' });
    expect(mocks.createServerSupabase).not.toHaveBeenCalled();
  });

  it('rejects a name longer than 40 characters', async () => {
    const result = await saveCategory({
      name: 'x'.repeat(41),
      kind: 'expense',
      icon: '',
      color: '#000',
    });

    expect(result).toEqual({ ok: false, error: 'ชื่อหมวดยาวเกิน 40 ตัวอักษร' });
  });

  it('inserts a new category with the next sort order', async () => {
    const insertLog: Row[] = [];
    const { supabase, calls } = fakeSupabase({ insertLog });
    mocks.createServerSupabase.mockResolvedValue(supabase);

    const result = await saveCategory({
      name: 'กาแฟ',
      kind: 'expense',
      icon: '☕',
      color: '#92400e',
    });

    expect(result).toEqual({ ok: true });
    expect(calls).toContain('insert');
    expect(insertLog[0]).toMatchObject({ name: 'กาแฟ', kind: 'expense', sort_order: 10 });
  });

  it('inserts new categories before the fallback sentinel', async () => {
    const insertLog: Row[] = [];
    const { supabase } = fakeSupabase({
      data: [
        { sort_order: 10, is_fallback: false },
        { sort_order: 999, is_fallback: true },
      ],
      insertLog,
    });
    mocks.createServerSupabase.mockResolvedValue(supabase);

    await saveCategory({ name: 'กาแฟ', kind: 'expense', icon: '☕', color: '#92400e' });

    expect(insertLog[0].sort_order).toBe(20);
  });

  it('reports a duplicate category name', async () => {
    const { supabase } = fakeSupabase({
      error: { code: '23505', message: 'duplicate key' },
    });
    mocks.createServerSupabase.mockResolvedValue(supabase);

    const result = await saveCategory({
      name: 'อาหาร',
      kind: 'expense',
      icon: '🍜',
      color: '#f59e0b',
    });

    expect(result).toEqual({ ok: false, error: 'มีหมวดชื่อนี้อยู่แล้ว' });
  });
});
