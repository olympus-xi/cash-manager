import { parseAmountToSatang } from '@/lib/money';
import { bangkokToday } from '@/lib/months';
import type { Category, Kind, TransactionDraft, ValidatedTransaction } from '@/lib/types';

export type ValidationResult =
  | { ok: true; value: ValidatedTransaction }
  | { ok: false; error: string };

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validateTransactionDraft(
  draft: TransactionDraft,
  categories: Category[],
): ValidationResult {
  const amountSatang = parseAmountToSatang(draft.amount);
  if (amountSatang === null) return { ok: false, error: 'จำนวนเงินต้องมากกว่า 0' };

  const category = categories.find((item) => item.id === draft.categoryId);
  if (!category) return { ok: false, error: 'กรุณาเลือกหมวด' };
  if (category.kind !== draft.kind) return { ok: false, error: 'หมวดไม่ตรงกับชนิดรายการ' };

  if (!isRealDate(draft.occurredOn) || draft.occurredOn > bangkokToday()) {
    return { ok: false, error: 'วันที่ไม่ถูกต้อง' };
  }

  const note = draft.note?.trim() ?? '';
  if (note.length > 200) return { ok: false, error: 'โน้ตยาวเกิน 200 ตัวอักษร' };

  return {
    ok: true,
    value: {
      kind: draft.kind,
      amountSatang,
      categoryId: category.id,
      occurredOn: draft.occurredOn,
      note: note.length > 0 ? note : null,
    },
  };
}

export function fallbackCategory(categories: Category[], kind: Kind): Category {
  const category = categories.find((item) => item.isFallback && item.kind === kind);
  if (!category) throw new Error(`fallback category not found for ${kind}`);
  return category;
}
