import type { Category, Transaction } from '@/lib/types';

export function mapCategoryRow(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    name: String(row.name),
    kind: row.kind === 'income' ? 'income' : 'expense',
    icon: String(row.icon ?? ''),
    color: String(row.color ?? '#6b7280'),
    sortOrder: Number(row.sort_order ?? 0),
    isDefault: Boolean(row.is_default),
    isFallback: Boolean(row.is_fallback),
  };
}

export function mapTransactionRow(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    kind: row.kind === 'income' ? 'income' : 'expense',
    amountSatang: Number(row.amount_satang),
    categoryId: String(row.category_id),
    occurredOn: String(row.occurred_on),
    note: row.note == null ? null : String(row.note),
  };
}
