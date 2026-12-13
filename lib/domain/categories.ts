import type { Category } from '@/lib/types';

export interface CategoryOrder {
  id: string;
  sortOrder: number;
}

export function planReorder(
  orderedIds: string[],
  fallbackIds: ReadonlySet<string>,
): CategoryOrder[] {
  const normal = orderedIds.filter((id) => !fallbackIds.has(id));
  const fallback = orderedIds.filter((id) => fallbackIds.has(id));

  return [
    ...normal.map((id, index) => ({ id, sortOrder: (index + 1) * 10 })),
    ...fallback.map((id) => ({ id, sortOrder: 999 })),
  ];
}

export function moveCategoryIds(
  categories: Category[],
  categoryId: string,
  delta: -1 | 1,
): string[] | null {
  const movable = categories
    .filter((category) => !category.isFallback)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const currentIndex = movable.findIndex((category) => category.id === categoryId);
  if (currentIndex === -1) return null;

  const targetIndex = currentIndex + delta;
  if (targetIndex < 0 || targetIndex >= movable.length) return null;

  const reordered = [...movable];
  [reordered[currentIndex], reordered[targetIndex]] = [
    reordered[targetIndex],
    reordered[currentIndex],
  ];

  return [
    ...reordered.map((category) => category.id),
    ...categories.filter((category) => category.isFallback).map((category) => category.id),
  ];
}
