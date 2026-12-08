'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { runClientAction } from '@/lib/action-result';
import {
  removeCategory,
  reorderCategories,
  saveCategory,
} from '@/lib/actions/categories';
import { moveCategoryIds } from '@/lib/domain/categories';
import type { Category, Kind } from '@/lib/types';

interface Draft {
  id?: string;
  kind: Kind;
  name: string;
  icon: string;
  color: string;
}

const EMPTY_DRAFT = { name: '', icon: '🏷️', color: '#10b981' };

export function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; error?: string }>, closeOnSuccess = true) {
    setError(null);
    startTransition(async () => {
      const result = await runClientAction(
        action,
        'ดำเนินการไม่สำเร็จ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง',
      );
      if (!result.ok) {
        setError(result.error ?? 'เกิดข้อผิดพลาด');
        return;
      }
      if (closeOnSuccess) setDraft(null);
      router.refresh();
    });
  }

  function move(category: Category, delta: -1 | 1) {
    const ids = moveCategoryIds(categories, category.id, delta);
    if (!ids) return;
    run(() => reorderCategories(ids), false);
  }

  function handleDelete(category: Category) {
    const confirmed = window.confirm(
      `ลบหมวด "${category.name}"? รายการทั้งหมดจะถูกย้ายไป "อื่น ๆ"`,
    );
    if (!confirmed) return;
    run(() => removeCategory(category.id));
  }

  function renderGroup(kind: Kind) {
    const list = categories
      .filter((category) => category.kind === kind)
      .sort(
        (a, b) =>
          Number(a.isFallback) - Number(b.isFallback) || a.sortOrder - b.sortOrder,
      );
    const movable = list.filter((category) => !category.isFallback);

    return (
      <section key={kind} className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">
            หมวด{kind === 'expense' ? 'รายจ่าย' : 'รายรับ'}
          </h2>
          <button
            type="button"
            onClick={() => setDraft({ kind, ...EMPTY_DRAFT })}
            className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-600"
          >
            + เพิ่มหมวด
          </button>
        </div>

        <ul className="divide-y divide-slate-100">
          {list.map((category) => {
            const position = movable.findIndex((item) => item.id === category.id);
            return (
            <li key={category.id} className="flex items-center gap-2 py-2">
              <span className="text-lg">{category.icon}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-slate-800">
                {category.name}
                {category.isFallback ? (
                  <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-400">
                    ค่าเริ่มต้น
                  </span>
                ) : null}
              </span>

              {category.isFallback ? null : (
                <>
                  <button
                    type="button"
                    aria-label={`เลื่อน ${category.name} ขึ้น`}
                    disabled={pending || position <= 0}
                    onClick={() => move(category, -1)}
                    className="rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-500 disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`เลื่อน ${category.name} ลง`}
                    disabled={pending || position < 0 || position >= movable.length - 1}
                    onClick={() => move(category, 1)}
                    className="rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-500 disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        id: category.id,
                        kind: category.kind,
                        name: category.name,
                        icon: category.icon,
                        color: category.color,
                      })
                    }
                    className="rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-600"
                  >
                    แก้ไข
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(category)}
                    disabled={pending}
                    className="rounded-lg bg-rose-50 px-2 py-1 text-xs text-rose-600 disabled:opacity-50"
                  >
                    ลบ
                  </button>
                </>
              )}
            </li>
            );
          })}
        </ul>

        {draft && draft.kind === kind ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              run(() =>
                saveCategory({
                  id: draft.id,
                  kind: draft.kind,
                  name: draft.name,
                  icon: draft.icon,
                  color: draft.color,
                }),
              );
            }}
            className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3"
          >
            <div className="flex gap-2">
              <input
                aria-label={`ชื่อหมวด${draft.id ? ' (แก้ไข)' : 'ใหม่'}`}
                value={draft.name}
                maxLength={40}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                placeholder="ชื่อหมวด"
                className="min-w-0 flex-1 rounded-lg bg-white px-3 py-2 text-sm outline-none"
              />
              <input
                aria-label="ไอคอน"
                value={draft.icon}
                maxLength={4}
                onChange={(event) => setDraft({ ...draft, icon: event.target.value })}
                className="w-14 rounded-lg bg-white px-2 py-2 text-center text-sm outline-none"
              />
              <input
                type="color"
                aria-label="สี"
                value={draft.color}
                onChange={(event) => setDraft({ ...draft, color: event.target.value })}
                className="h-9 w-10 rounded-lg bg-white p-1"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={pending}
                className="flex-1 rounded-lg bg-emerald-500 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                บันทึกหมวด
              </button>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="rounded-lg bg-white px-3 py-2 text-sm text-slate-500"
              >
                ยกเลิก
              </button>
            </div>
          </form>
        ) : null}
      </section>
    );
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
          {error}
        </p>
      ) : null}
      {renderGroup('expense')}
      {renderGroup('income')}
    </div>
  );
}
