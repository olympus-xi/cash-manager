'use client';

import { useState, useTransition } from 'react';
import { runClientAction } from '@/lib/action-result';
import { removeTransaction, saveTransaction } from '@/lib/actions/transactions';
import { parseAmountToSatang } from '@/lib/money';
import { bangkokToday } from '@/lib/months';
import type { Category, Kind, Transaction } from '@/lib/types';

function pickCategoryId(categories: Category[], kind: Kind): string {
  const options = categories.filter((category) => category.kind === kind);
  return (options.find((category) => category.isFallback) ?? options[0])?.id ?? '';
}

export function AddTransactionSheet({
  categories,
  initial,
  defaultDate,
  open,
  onClose,
}: {
  categories: Category[];
  initial?: Transaction | null;
  defaultDate?: string;
  open: boolean;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<Kind>(initial?.kind ?? 'expense');
  const [amount, setAmount] = useState(
    initial ? (initial.amountSatang / 100).toFixed(2) : '',
  );
  const [categoryId, setCategoryId] = useState(
    initial?.categoryId ?? pickCategoryId(categories, initial?.kind ?? 'expense'),
  );
  const [occurredOn, setOccurredOn] = useState(
    initial?.occurredOn ?? defaultDate ?? bangkokToday(),
  );
  const [note, setNote] = useState(initial?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) return null;

  const visibleCategories = categories.filter((category) => category.kind === kind);
  const today = bangkokToday();

  function changeKind(nextKind: Kind) {
    setKind(nextKind);
    setCategoryId(pickCategoryId(categories, nextKind));
    setError(null);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (parseAmountToSatang(amount) === null) {
      setError('จำนวนเงินต้องมากกว่า 0');
      return;
    }

    startTransition(async () => {
      const result = await runClientAction(
        () =>
          saveTransaction({
            id: initial?.id,
            kind,
            amount,
            categoryId,
            occurredOn,
            note,
          }),
        'บันทึกไม่สำเร็จ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง',
      );

      if (!result.ok) {
        setError(result.error ?? 'บันทึกไม่สำเร็จ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง');
        return;
      }

      onClose();
    });
  }

  function handleDelete() {
    if (!initial) return;

    startTransition(async () => {
      const result = await runClientAction(
        () => removeTransaction(initial.id),
        'ลบรายการไม่สำเร็จ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง',
      );
      if (!result.ok) {
        setError(result.error ?? 'ลบรายการไม่สำเร็จ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง');
        return;
      }
      onClose();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={initial ? 'แก้ไขรายการ' : 'บันทึกรายการ'}
        className="w-full max-w-md rounded-t-3xl bg-slate-50 p-5 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {initial ? 'แก้ไขรายการ' : 'บันทึกรายการ'}
          </h2>
          <button
            type="button"
            aria-label="ปิด"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm"
          >
            ✕
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-200 p-1">
          <button
            type="button"
            onClick={() => changeKind('expense')}
            aria-pressed={kind === 'expense'}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              kind === 'expense' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500'
            }`}
          >
            รายจ่าย
          </button>
          <button
            type="button"
            onClick={() => changeKind('income')}
            aria-pressed={kind === 'income'}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              kind === 'income' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500'
            }`}
          >
            รายรับ
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-500">จำนวนเงิน</span>
            <div className="mt-1 flex items-center rounded-2xl bg-white px-4 py-3 shadow-sm">
              <span className="mr-2 text-2xl font-semibold text-slate-300">฿</span>
              <input
                aria-label="จำนวนเงิน"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                inputMode="decimal"
                placeholder="0.00"
                autoFocus
                className="w-full text-2xl font-bold text-slate-900 outline-none placeholder:text-slate-300"
              />
            </div>
          </label>

          <div>
            <p className="mb-2 text-xs font-medium text-slate-500">หมวด</p>
            <div className="flex flex-wrap gap-2">
              {visibleCategories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={categoryId === category.id}
                  onClick={() => setCategoryId(category.id)}
                  className={`flex items-center gap-1 rounded-full px-3 py-2 text-sm transition ${
                    categoryId === category.id
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'bg-white text-slate-600 shadow-sm'
                  }`}
                >
                  <span>{category.icon}</span>
                  <span>{category.name}</span>
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-500">วันที่</span>
            <input
              type="date"
              aria-label="วันที่"
              value={occurredOn}
              max={today}
              onChange={(event) => setOccurredOn(event.target.value)}
              className="mt-1 w-full rounded-xl bg-white px-4 py-3 text-sm text-slate-800 shadow-sm outline-none"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-500">โน้ต (ไม่บังคับ)</span>
            <input
              aria-label="โน้ต"
              value={note}
              maxLength={200}
              onChange={(event) => setNote(event.target.value)}
              placeholder="เช่น ข้าวเที่ยงกับเพื่อน"
              className="mt-1 w-full rounded-xl bg-white px-4 py-3 text-sm text-slate-800 shadow-sm outline-none placeholder:text-slate-300"
            />
          </label>

          {error ? (
            <p role="alert" className="text-sm text-rose-600">
              {error}
            </p>
          ) : null}

          <div className="flex gap-2 pt-1">
            {initial ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={pending}
                className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600 disabled:opacity-50"
              >
                ลบรายการ
              </button>
            ) : null}
            <button
              type="submit"
              disabled={pending}
              className="flex-1 rounded-xl bg-emerald-500 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending ? 'กำลังบันทึก…' : 'บันทึก'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
