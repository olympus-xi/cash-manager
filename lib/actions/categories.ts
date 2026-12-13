'use server';

import { revalidatePath } from 'next/cache';
import { planReorder } from '@/lib/domain/categories';
import { createServerSupabase } from '@/lib/supabase/server';
import type { Kind } from '@/lib/types';

const REVALIDATE_PATHS = ['/', '/summary', '/transactions', '/settings'];

function revalidateAll(): void {
  for (const path of REVALIDATE_PATHS) revalidatePath(path);
}

export interface SaveCategoryInput {
  id?: string;
  name: string;
  kind: Kind;
  icon: string;
  color: string;
}

export async function saveCategory(
  input: SaveCategoryInput,
): Promise<{ ok: boolean; error?: string }> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: 'กรุณากรอกชื่อหมวด' };
  if (name.length > 40) return { ok: false, error: 'ชื่อหมวดยาวเกิน 40 ตัวอักษร' };

  const supabase = await createServerSupabase();

  if (input.id) {
    const { error } = await supabase
      .from('categories')
      .update({ name, icon: input.icon, color: input.color })
      .eq('id', input.id);

    if (error) {
      return {
        ok: false,
        error: error.code === '23505' ? 'มีหมวดชื่อนี้อยู่แล้ว' : 'บันทึกหมวดไม่สำเร็จ',
      };
    }
  } else {
    const { data: existing } = await supabase
      .from('categories')
      .select('sort_order, is_fallback')
      .eq('kind', input.kind);

    const maxSort = (existing ?? [])
      .filter((row) => !row.is_fallback)
      .reduce((max, row) => Math.max(max, Number(row.sort_order) || 0), 0);

    const { error } = await supabase.from('categories').insert({
      name,
      kind: input.kind,
      icon: input.icon,
      color: input.color,
      sort_order: maxSort + 10,
      is_default: false,
      is_fallback: false,
    });

    if (error) {
      return {
        ok: false,
        error: error.code === '23505' ? 'มีหมวดชื่อนี้อยู่แล้ว' : 'เพิ่มหมวดไม่สำเร็จ',
      };
    }
  }

  revalidateAll();
  return { ok: true };
}

export async function removeCategory(
  id: string,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createServerSupabase();

  const { data: category } = await supabase
    .from('categories')
    .select('*')
    .eq('id', id)
    .single();

  if (!category) return { ok: false, error: 'ไม่พบหมวด' };
  if (category.is_fallback) return { ok: false, error: 'ลบหมวด "อื่น ๆ" ไม่ได้' };

  const { data: fallback } = await supabase
    .from('categories')
    .select('*')
    .eq('kind', category.kind)
    .eq('is_fallback', true)
    .single();

  if (!fallback) return { ok: false, error: 'ไม่พบหมวด "อื่น ๆ"' };

  const { error: moveError } = await supabase
    .from('transactions')
    .update({ category_id: fallback.id })
    .eq('category_id', id);

  if (moveError) return { ok: false, error: 'ย้ายรายการไม่สำเร็จ' };

  const { error: deleteError } = await supabase
    .from('categories')
    .delete()
    .eq('id', id);

  if (deleteError) return { ok: false, error: 'ลบหมวดไม่สำเร็จ' };

  revalidateAll();
  return { ok: true };
}

export async function reorderCategories(
  ids: string[],
): Promise<{ ok: boolean; error?: string }> {
  if (ids.length === 0) return { ok: true };

  const supabase = await createServerSupabase();

  const { data, error } = await supabase
    .from('categories')
    .select('id, is_fallback')
    .in('id', ids);

  if (error) return { ok: false, error: 'เรียงหมวดไม่สำเร็จ' };

  const fallbackIds = new Set(
    (data ?? [])
      .filter((row) => row.is_fallback)
      .map((row) => String(row.id)),
  );

  for (const item of planReorder(ids, fallbackIds)) {
    const { error: updateError } = await supabase
      .from('categories')
      .update({ sort_order: item.sortOrder })
      .eq('id', item.id);

    if (updateError) return { ok: false, error: 'เรียงหมวดไม่สำเร็จ' };
  }

  revalidateAll();
  return { ok: true };
}
