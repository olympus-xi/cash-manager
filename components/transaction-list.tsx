'use client';

import { TransactionItem } from '@/components/transaction-item';
import type { Category, Transaction } from '@/lib/types';

export function TransactionList({
  transactions,
  categories,
  onSelect,
}: {
  transactions: Transaction[];
  categories: Category[];
  onSelect?: (transaction: Transaction) => void;
}) {
  const categoriesById = new Map(categories.map((category) => [category.id, category]));

  if (transactions.length === 0) {
    return (
      <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-400 shadow-sm">
        ยังไม่มีรายการในเดือนนี้
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {transactions.map((transaction) => (
        <TransactionItem
          key={transaction.id}
          transaction={transaction}
          category={categoriesById.get(transaction.categoryId)}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
