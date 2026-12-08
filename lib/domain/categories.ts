import type { Category } from '@/lib/types';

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
