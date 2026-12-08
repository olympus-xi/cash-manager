import { formatSatang } from '@/lib/money';
import type { MonthlyTotals } from '@/lib/types';

export function SummaryCards({ totals }: { totals: MonthlyTotals }) {
  const negative = totals.balanceSatang < 0;

  return (
    <section className="space-y-3">
      <div
        className={`rounded-3xl p-5 text-white shadow-lg ${
          negative ? 'bg-rose-500 shadow-rose-100' : 'bg-emerald-500 shadow-emerald-100'
        }`}
      >
        <p className="text-sm text-white/80">คงเหลือเดือนนี้</p>
        <p className="mt-1 text-3xl font-bold tracking-tight">
          {formatSatang(totals.balanceSatang, { showSymbol: true })}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">รายรับ</p>
          <p className="mt-1 text-lg font-semibold text-emerald-600">
            {formatSatang(totals.incomeSatang, { showSymbol: true })}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">รายจ่าย</p>
          <p className="mt-1 text-lg font-semibold text-rose-600">
            {formatSatang(totals.expenseSatang, { showSymbol: true })}
          </p>
        </div>
      </div>
    </section>
  );
}
