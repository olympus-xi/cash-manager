'use server';

import { revalidatePath } from 'next/cache';
import { listCategories } from '@/lib/data/categories';
import { validateTransactionDraft } from '@/lib/domain/transactions';
import { createServerSupabase } from '@/lib/supabase/server';
import type { TransactionDraft } from '@/lib/types';

const REVALIDATE_PATHS = ['/', '/summary', '/transactions'];

function revalidateAll(): void {
  for (const path of REVALIDATE_PATHS) revalidatePath(path);
}

export async function saveTransaction(
  draft: TransactionDraft,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createServerSupabase();
  const categories = await listCategories(supabase);

  const validation = validateTransactionDraft(draft, categories);
  if (!validation.ok) return validation;

  const payload = {
    kind: validation.value.kind,
    amount_satang: validation.value.amountSatang,
    category_id: validation.value.categoryId,
    occurred_on: validation.value.occurredOn,
    note: validation.value.note,
  };

  const { error } = draft.id
    ? await supabase.from('transactions').update(payload).eq('id', draft.id)
    : await supabase.from('transactions').insert(payload);

  if (error) return { ok: false, error: 'บันทึกรายการไม่สำเร็จ' };

  revalidateAll();
  return { ok: true };
}

export async function removeTransaction(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.from('transactions').delete().eq('id', id);

  if (error) return { ok: false, error: 'ลบรายการไม่สำเร็จ' };

  revalidateAll();
  return { ok: true };
}
