import { formatSatang } from '@/lib/money';
import { formatThaiDate } from '@/lib/months';
import type { MonthlyTrendPoint } from '@/lib/data/transactions';

export function TrendChart({ points }: { points: MonthlyTrendPoint[] }) {
  const max = Math.max(
    1,
    ...points.flatMap((point) => [point.totals.incomeSatang, point.totals.expenseSatang]),
  );

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700">แนวโน้ม 6 เดือน</h2>
        <div className="flex items-center gap-3 text-[10px] text-slate-400">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> รับ
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-rose-400" /> จ่าย
          </span>
        </div>
      </div>

      <div className="flex items-end justify-between gap-2">
        {points.map((point) => (
          <div key={point.month} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-24 w-full items-end justify-center gap-1">
              <div
                title={`รับ ${formatSatang(point.totals.incomeSatang, { showSymbol: true })}`}
                className="w-2.5 rounded-t bg-emerald-400"
                style={{ height: `${Math.max(2, (point.totals.incomeSatang / max) * 100)}%` }}
              />
              <div
                title={`จ่าย ${formatSatang(point.totals.expenseSatang, { showSymbol: true })}`}
                className="w-2.5 rounded-t bg-rose-400"
                style={{ height: `${Math.max(2, (point.totals.expenseSatang / max) * 100)}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-400">
              {formatThaiDate(`${point.month}-01`).split(' ')[1]}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
