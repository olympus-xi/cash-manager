import type { Kind } from '@/lib/types';

export interface CsvRow {
  occurredOn: string;
  kind: Kind;
  amountSatang: number;
  categoryName: string;
  note: string | null;
}

const HEADER = ['วันที่', 'ชนิด', 'จำนวนเงิน', 'หมวด', 'โน้ต'];

function escapeValue(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function toTransactionsCsv(rows: CsvRow[]): string {
  const lines = rows.map((row) =>
    [
      row.occurredOn,
      row.kind === 'income' ? 'รายรับ' : 'รายจ่าย',
      (row.amountSatang / 100).toFixed(2),
      row.categoryName,
      row.note ?? '',
    ]
      .map(escapeValue)
      .join(','),
  );

  return `\uFEFF${HEADER.join(',')}\n${lines.join('\n')}`;
}
