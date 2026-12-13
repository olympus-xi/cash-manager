import type { SupabaseClient } from '@supabase/supabase-js';
import type { Category, Kind } from '@/lib/types';
import { mapCategoryRow } from '@/lib/data/mappers';

export interface DefaultCategory {
  name: string;
  kind: Kind;
  icon: string;
  color: string;
  sortOrder: number;
  isFallback: boolean;
}

export const DEFAULT_CATEGORIES: ReadonlyArray<DefaultCategory> = [
  { name: 'อาหาร', kind: 'expense', icon: '🍜', color: '#f59e0b', sortOrder: 10, isFallback: false },
  { name: 'เดินทาง', kind: 'expense', icon: '🚌', color: '#3b82f6', sortOrder: 20, isFallback: false },
  { name: 'ช้อปปิ้ง', kind: 'expense', icon: '🛍️', color: '#ec4899', sortOrder: 30, isFallback: false },
  { name: 'บิล/สาธารณูปโภค', kind: 'expense', icon: '🧾', color: '#8b5cf6', sortOrder: 40, isFallback: false },
  { name: 'สุขภาพ', kind: 'expense', icon: '💊', color: '#10b981', sortOrder: 50, isFallback: false },
  { name: 'บันเทิง', kind: 'expense', icon: '🎬', color: '#f43f5e', sortOrder: 60, isFallback: false },
  { name: 'อื่น ๆ', kind: 'expense', icon: '📦', color: '#6b7280', sortOrder: 999, isFallback: true },
  { name: 'เงินเดือน', kind: 'income', icon: '💼', color: '#10b981', sortOrder: 10, isFallback: false },
  { name: 'รายได้เสริม', kind: 'income', icon: '💡', color: '#3b82f6', sortOrder: 20, isFallback: false },
  { name: 'อื่น ๆ', kind: 'income', icon: '📦', color: '#6b7280', sortOrder: 999, isFallback: true },
];

export async function ensureDefaultCategories(supabase: SupabaseClient): Promise<void> {
  const { count, error } = await supabase
    .from('categories')
    .select('id', { count: 'exact', head: true });

  if (error) throw error;
  if ((count ?? 0) > 0) return;

  const rows = DEFAULT_CATEGORIES.map((category) => ({
    name: category.name,
    kind: category.kind,
    icon: category.icon,
    color: category.color,
    sort_order: category.sortOrder,
    is_default: true,
    is_fallback: category.isFallback,
  }));

  const { error: insertError } = await supabase
    .from('categories')
    .upsert(rows, { onConflict: 'user_id,kind,name', ignoreDuplicates: true });
  if (insertError) throw insertError;
}

export async function listCategories(supabase: SupabaseClient): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('kind')
    .order('sort_order');

  if (error) throw error;
  return (data ?? []).map((row) => mapCategoryRow(row as Record<string, unknown>));
}
