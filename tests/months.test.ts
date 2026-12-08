import { describe, expect, it } from 'vitest';
import {
  addMonths,
  bangkokMonthKey,
  bangkokToday,
  formatThaiDate,
  formatThaiMonth,
  isMonthKey,
  monthRange,
} from '@/lib/months';

describe('bangkokToday', () => {
  it('returns the Bangkok date, not UTC', () => {
    expect(bangkokToday(new Date('2026-12-31T16:59:00Z'))).toBe('2026-12-31');
    expect(bangkokToday(new Date('2026-12-31T17:00:00Z'))).toBe('2027-01-01');
  });
});

describe('bangkokMonthKey', () => {
  it('uses the Bangkok month across the UTC boundary', () => {
    expect(bangkokMonthKey(new Date('2026-11-30T17:30:00Z'))).toBe('2026-12');
    expect(bangkokMonthKey(new Date('2026-12-31T16:59:00Z'))).toBe('2026-12');
    expect(bangkokMonthKey(new Date('2026-12-31T17:00:00Z'))).toBe('2027-01');
  });
});

describe('monthRange', () => {
  it('returns start and next-month start', () => {
    expect(monthRange('2026-12')).toEqual({ start: '2026-12-01', endExclusive: '2027-01-01' });
  });

  it('handles February in a leap year', () => {
    expect(monthRange('2028-02')).toEqual({ start: '2028-02-01', endExclusive: '2028-03-01' });
  });
});

describe('addMonths', () => {
  it('moves across year boundaries', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-06', 0)).toBe('2026-06');
  });
});

describe('isMonthKey', () => {
  it('accepts YYYY-MM only', () => {
    expect(isMonthKey('2026-12')).toBe(true);
    expect(isMonthKey('2026-13')).toBe(false);
    expect(isMonthKey('2026-1')).toBe(false);
    expect(isMonthKey('bad')).toBe(false);
  });
});

describe('formatThaiMonth', () => {
  it('formats month names with the Buddhist year', () => {
    expect(formatThaiMonth('2026-12')).toBe('ธันวาคม 2569');
    expect(formatThaiMonth('2027-01')).toBe('มกราคม 2570');
  });
});

describe('formatThaiDate', () => {
  it('formats day and short Thai month', () => {
    expect(formatThaiDate('2026-12-08')).toBe('8 ธ.ค.');
  });
});
