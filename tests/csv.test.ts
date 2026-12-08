import { describe, expect, it } from 'vitest';
import { toTransactionsCsv } from '@/lib/csv';

describe('toTransactionsCsv', () => {
  it('writes a BOM, Thai header, and escaped values', () => {
    const csv = toTransactionsCsv([
      {
        occurredOn: '2026-12-08',
        kind: 'expense',
        amountSatang: 12050,
        categoryName: 'อาหาร',
        note: 'ข้าว, กาแฟ',
      },
    ]);

    expect(csv).toBe(
      '\uFEFFวันที่,ชนิด,จำนวนเงิน,หมวด,โน้ต\n2026-12-08,รายจ่าย,120.50,อาหาร,"ข้าว, กาแฟ"',
    );
  });

  it('writes only the header for no rows', () => {
    expect(toTransactionsCsv([])).toBe('\uFEFFวันที่,ชนิด,จำนวนเงิน,หมวด,โน้ต\n');
  });

  it('labels income and doubles quotes inside a note', () => {
    const csv = toTransactionsCsv([
      {
        occurredOn: '2026-12-01',
        kind: 'income',
        amountSatang: 3500000,
        categoryName: 'เงินเดือน',
        note: 'he said "hi"',
      },
    ]);

    expect(csv).toContain('2026-12-01,รายรับ,35000.00,เงินเดือน,"he said ""hi"""');
  });

  it('leaves an empty note blank', () => {
    const csv = toTransactionsCsv([
      {
        occurredOn: '2026-12-02',
        kind: 'expense',
        amountSatang: 100,
        categoryName: 'อื่น ๆ',
        note: null,
      },
    ]);

    expect(csv).toContain('2026-12-02,รายจ่าย,1.00,อื่น ๆ,');
  });
});
