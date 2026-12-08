import { describe, expect, it } from 'vitest';
import { moveCategoryIds } from '@/lib/domain/categories';
import type { Category } from '@/lib/types';

function category(id: string, sortOrder: number, isFallback = false): Category {
  return {
    id,
    name: id,
    kind: 'expense',
    icon: '🏷️',
    color: '#000000',
    sortOrder,
    isDefault: false,
    isFallback,
  };
}

const food = category('c1', 10);
const transport = category('c2', 20);
const shopping = category('c3', 30);
const other = category('c4', 999, true);
const categories = [food, transport, shopping, other];

describe('moveCategoryIds', () => {
  it('moves a category up over a normal neighbour', () => {
    expect(moveCategoryIds(categories, 'c2', -1)).toEqual(['c2', 'c1', 'c3', 'c4']);
  });

  it('moves a category down while keeping the fallback last', () => {
    expect(moveCategoryIds(categories, 'c2', 1)).toEqual(['c1', 'c3', 'c2', 'c4']);
  });

  it('rejects moves past either end', () => {
    expect(moveCategoryIds(categories, 'c1', -1)).toBeNull();
    expect(moveCategoryIds(categories, 'c3', 1)).toBeNull();
  });

  it('never moves the fallback category', () => {
    expect(moveCategoryIds(categories, 'c4', -1)).toBeNull();
  });

  it('rejects unknown categories', () => {
    expect(moveCategoryIds(categories, 'missing', 1)).toBeNull();
  });
});
