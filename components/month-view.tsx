'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AddTransactionSheet } from '@/components/add-transaction-sheet';
import { BottomNav } from '@/components/bottom-nav';
import { SummaryCards } from '@/components/summary-cards';
import { TransactionList } from '@/components/transaction-list';
import { formatThaiMonth, type MonthKey } from '@/lib/months';
import type { Category, MonthlyTotals, Transaction } from '@/lib/types';

export function MonthView({
  month,
  categories,
  transactions,
  totals,
  defaultDate,
  showHeader = true,
}: {
  month: MonthKey;
  categories: Category[];
  transactions: Transaction[];
  totals: MonthlyTotals;
  defaultDate?: string;
  showHeader?: boolean;
}) {
  const [sheet, setSheet] = useState<{ editing: Transaction | null } | null>(null);

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-32 pt-6">
      {showHeader ? (
        <header className="mb-5 flex items-start justify-between">
          <div>
            <p className="text-xs text-slate-400">ภาพรวม</p>
            <h1 className="text-xl font-bold text-slate-900">{formatThaiMonth(month)}</h1>
          </div>
          <Link
            href="/summary"
            className="rounded-full bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm"
          >
            ดูสรุป
          </Link>
        </header>
      ) : null}

      <SummaryCards totals={totals} />

      <section className="mt-6">
        <h2 className="mb-2 px-1 text-sm font-semibold text-slate-700">รายการในเดือนนี้</h2>
        <TransactionList
          transactions={transactions}
          categories={categories}
          onSelect={(transaction) => setSheet({ editing: transaction })}
        />
      </section>

      <button
        type="button"
        aria-label="เพิ่มรายการ"
        onClick={() => setSheet({ editing: null })}
        className="fixed bottom-24 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-2xl font-light text-white shadow-xl shadow-emerald-200 transition active:scale-95"
      >
        +
      </button>

      {sheet ? (
        <AddTransactionSheet
          categories={categories}
          initial={sheet.editing}
          defaultDate={defaultDate}
          open
          onClose={() => setSheet(null)}
        />
      ) : null}

      <BottomNav />
    </div>
  );
}
