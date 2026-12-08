import { formatSatang } from '@/lib/money';
import type { CategoryBreakdownRow } from '@/lib/domain/summary';

export function CategoryBreakdown({
  rows,
  expenseTotal,
}: {
  rows: CategoryBreakdownRow[];
  expenseTotal: number;
}) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700">รายจ่ายแยกหมวด</h2>
        <span className="text-xs text-slate-400">รวม {formatSatang(expenseTotal, { showSymbol: true })}</span>
      </div>

      {rows.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-400">ยังไม่มีรายจ่ายในเดือนนี้</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.categoryId}>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span>{row.icon}</span>
                  <span>{row.name}</span>
                </span>
                <span className="text-slate-500">
                  {formatSatang(row.totalSatang)}
                  <span className="ml-1 text-xs text-slate-400">({row.percent}%)</span>
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${row.percent}%`, backgroundColor: row.color }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
