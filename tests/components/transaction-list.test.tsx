import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TransactionList } from '@/components/transaction-list';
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

const lunch: Transaction = {
  id: 't1',
  kind: 'expense',
  amountSatang: 12050,
  categoryId: 'c1',
  occurredOn: '2026-12-08',
  note: null,
};

describe('TransactionList', () => {
  it('shows an empty state for a month with no transactions', () => {
    render(<TransactionList transactions={[]} categories={[food]} />);

    expect(screen.getByText('ยังไม่มีรายการในเดือนนี้')).toBeInTheDocument();
  });

  it('shows category, signed amount and date', () => {
    render(<TransactionList transactions={[lunch]} categories={[food]} />);

    expect(screen.getByText('อาหาร')).toBeInTheDocument();
    expect(screen.getByText('🍜')).toBeInTheDocument();
    expect(screen.getByText('-120.50')).toBeInTheDocument();
    expect(screen.getByText('8 ธ.ค.')).toBeInTheDocument();
  });

  it('marks income with a plus sign', () => {
    render(
      <TransactionList
        transactions={[{ ...lunch, id: 't2', kind: 'income', amountSatang: 3500000 }]}
        categories={[food]}
      />,
    );

    expect(screen.getByText('+35,000.00')).toBeInTheDocument();
  });
});
