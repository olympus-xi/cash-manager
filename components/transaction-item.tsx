import { formatSatang } from '@/lib/money';
import { formatThaiDate } from '@/lib/months';
import type { Category, Transaction } from '@/lib/types';

export function TransactionItem({
  transaction,
  category,
  onSelect,
}: {
  transaction: Transaction;
  category?: Category;
  onSelect?: (transaction: Transaction) => void;
}) {
  const income = transaction.kind === 'income';

  return (
    <button
      type="button"
      onClick={() => onSelect?.(transaction)}
      className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-sm transition active:scale-[0.99]"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-lg">
        {category?.icon || '📦'}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-slate-800">
          {category?.name ?? 'ไม่ระบุ'}
        </span>
        {transaction.note ? (
          <span className="block truncate text-xs text-slate-400">{transaction.note}</span>
        ) : null}
      </span>
      <span className="shrink-0 text-right">
        <span
          className={`block text-sm font-semibold ${
            income ? 'text-emerald-600' : 'text-rose-600'
          }`}
        >
          {income ? '+' : '-'}
          {formatSatang(transaction.amountSatang)}
        </span>
        <span className="block text-xs text-slate-400">
          {formatThaiDate(transaction.occurredOn)}
        </span>
      </span>
    </button>
  );
}
