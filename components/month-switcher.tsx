import Link from 'next/link';
import { addMonths, formatThaiMonth, type MonthKey } from '@/lib/months';

export function MonthSwitcher({
  month,
  maxMonth,
  basePath = '/transactions',
}: {
  month: MonthKey;
  maxMonth?: MonthKey;
  basePath?: string;
}) {
  const max = maxMonth ?? month;
  const previous = addMonths(month, -1);
  const next = addMonths(month, 1);
  const canGoNext = next <= max;

  return (
    <div className="mb-4 flex items-center justify-between rounded-2xl bg-white p-2 shadow-sm">
      <Link
        aria-label="เดือนก่อนหน้า"
        href={`${basePath}?month=${previous}`}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-sm text-slate-600"
      >
        ◀
      </Link>
      <span className="text-sm font-semibold text-slate-800">{formatThaiMonth(month)}</span>
      {canGoNext ? (
        <Link
          aria-label="เดือนถัดไป"
          href={`${basePath}?month=${next}`}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-sm text-slate-600"
        >
          ▶
        </Link>
      ) : (
        <span aria-hidden className="h-9 w-9" />
      )}
    </div>
  );
}
