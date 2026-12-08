import { describe, expect, it } from 'vitest';
import { formatSatang, parseAmountToSatang } from '@/lib/money';

describe('parseAmountToSatang', () => {
  it('converts whole baht to satang', () => {
    expect(parseAmountToSatang('120')).toBe(12000);
  });

  it('accepts 1-2 decimals and comma grouping', () => {
    expect(parseAmountToSatang('120.5')).toBe(12050);
    expect(parseAmountToSatang('1,200.50')).toBe(120050);
  });

  it('rejects zero, negative, >2 decimals and junk', () => {
    expect(parseAmountToSatang('0')).toBeNull();
    expect(parseAmountToSatang('-5')).toBeNull();
    expect(parseAmountToSatang('120.555')).toBeNull();
    expect(parseAmountToSatang('abc')).toBeNull();
  });
});

describe('formatSatang', () => {
  it('formats with two decimals and grouping', () => {
    expect(formatSatang(120050)).toBe('1,200.50');
    expect(formatSatang(0)).toBe('0.00');
  });

  it('optionally adds ฿', () => {
    expect(formatSatang(120050, { showSymbol: true })).toBe('฿1,200.50');
  });
});
