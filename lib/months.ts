export type MonthKey = string;

const BANGKOK = 'Asia/Bangkok';
const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: BANGKOK,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export function bangkokToday(now: Date = new Date()): string {
  return dateFormatter.format(now);
}

export function bangkokMonthKey(now: Date = new Date()): MonthKey {
  return bangkokToday(now).slice(0, 7);
}

export function isMonthKey(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function resolveMonthParam(
  value: string | undefined,
  fallback: MonthKey,
): MonthKey {
  return value && isMonthKey(value) ? value : fallback;
}

export function monthRange(key: MonthKey): { start: string; endExclusive: string } {
  const [year, month] = key.split('-').map(Number);
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  return {
    start: `${year}-${String(month).padStart(2, '0')}-01`,
    endExclusive: `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`,
  };
}

export function addMonths(key: MonthKey, delta: number): MonthKey {
  const [year, month] = key.split('-').map(Number);
  const total = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(total / 12);
  const nextMonth = (total % 12) + 1;
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`;
}

export function formatThaiMonth(key: MonthKey): string {
  const [year, month] = key.split('-').map(Number);
  return `${THAI_MONTHS[month - 1]} ${year + 543}`;
}

export function formatThaiDate(date: string): string {
  const [, month, day] = date.split('-').map(Number);
  return `${day} ${THAI_MONTHS_SHORT[month - 1]}`;
}
