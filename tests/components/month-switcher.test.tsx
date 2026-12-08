import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MonthSwitcher } from '@/components/month-switcher';
import { resolveMonthParam } from '@/lib/months';

describe('resolveMonthParam', () => {
  it('accepts a valid month', () => {
    expect(resolveMonthParam('2026-11', '2026-12')).toBe('2026-11');
  });

  it('falls back for invalid or missing values', () => {
    expect(resolveMonthParam('bad', '2026-12')).toBe('2026-12');
    expect(resolveMonthParam(undefined, '2026-12')).toBe('2026-12');
  });
});

describe('MonthSwitcher', () => {
  it('links to the previous month', () => {
    render(<MonthSwitcher month="2026-12" maxMonth="2026-12" />);

    expect(screen.getByLabelText('เดือนก่อนหน้า')).toHaveAttribute(
      'href',
      '/transactions?month=2026-11',
    );
  });

  it('does not link into the future', () => {
    render(<MonthSwitcher month="2026-12" maxMonth="2026-12" />);

    expect(screen.queryByLabelText('เดือนถัดไป')).not.toBeInTheDocument();
  });

  it('links to the next month when it is not the max', () => {
    render(<MonthSwitcher month="2026-11" maxMonth="2026-12" />);

    expect(screen.getByLabelText('เดือนถัดไป')).toHaveAttribute(
      'href',
      '/transactions?month=2026-12',
    );
  });
});
