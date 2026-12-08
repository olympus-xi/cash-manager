import { describe, expect, it } from 'vitest';
import { validateTransactionDraft, fallbackCategory } from '@/lib/domain/transactions';
import type { Category } from '@/lib/types';

const food: Category = {
  id: 'c1',
  name: 'อาหาร',
  kind: 'expense',
  icon: '🍜',
  color: '#000000',
  sortOrder: 1,
  isDefault: true,
  isFallback: false,
};
const expenseOther: Category = { ...food, id: 'c2', name: 'อื่น ๆ', isFallback: true };
const incomeOther: Category = {
  ...food,
  id: 'c3',
  kind: 'income',
  name: 'อื่น ๆ',
  isFallback: true,
};
const cats = [food, expenseOther, incomeOther];

describe('validateTransactionDraft', () => {
  it('returns satang and normalizes an empty note to null', () => {
    expect(
      validateTransactionDraft(
        { kind: 'expense', amount: '120.50', categoryId: 'c1', occurredOn: '2026-12-08' },
        cats,
      ),
    ).toEqual({
      ok: true,
      value: {
        kind: 'expense',
        amountSatang: 12050,
        categoryId: 'c1',
        occurredOn: '2026-12-08',
        note: null,
      },
    });
  });

  it('rejects a zero amount', () => {
    expect(
      validateTransactionDraft(
        { kind: 'expense', amount: '0', categoryId: 'c1', occurredOn: '2026-12-08' },
        cats,
      ),
    ).toMatchObject({ ok: false });
  });

  it('rejects a category of the wrong kind', () => {
    expect(
      validateTransactionDraft(
        { kind: 'expense', amount: '10', categoryId: 'c3', occurredOn: '2026-12-08' },
        cats,
      ),
    ).toMatchObject({ ok: false, error: 'หมวดไม่ตรงกับชนิดรายการ' });
  });

  it('rejects a note longer than 200 characters', () => {
    expect(
      validateTransactionDraft(
        {
          kind: 'expense',
          amount: '10',
          categoryId: 'c1',
          occurredOn: '2026-12-08',
          note: 'x'.repeat(201),
        },
        cats,
      ),
    ).toMatchObject({ ok: false });
  });

  it('rejects a future date', () => {
    expect(
      validateTransactionDraft(
        { kind: 'expense', amount: '10', categoryId: 'c1', occurredOn: '2999-01-01' },
        cats,
      ),
    ).toMatchObject({ ok: false, error: 'วันที่ไม่ถูกต้อง' });
  });

  it('trims a note and keeps it', () => {
    const result = validateTransactionDraft(
      {
        kind: 'expense',
        amount: '10',
        categoryId: 'c1',
        occurredOn: '2026-12-08',
        note: '  ข้าวเที่ยง  ',
      },
      cats,
    );
    expect(result.ok && result.value.note).toBe('ข้าวเที่ยง');
  });
});

describe('fallbackCategory', () => {
  it('returns the fallback of the requested kind', () => {
    expect(fallbackCategory(cats, 'income').id).toBe('c3');
    expect(fallbackCategory(cats, 'expense').id).toBe('c2');
  });

  it('throws when a kind has no fallback', () => {
    expect(() => fallbackCategory([food], 'expense')).toThrow();
  });
});
