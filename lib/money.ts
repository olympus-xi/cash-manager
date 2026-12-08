export function parseAmountToSatang(input: string): number | null {
  const raw = input.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const satang = Math.round(Number(raw) * 100);
  return satang > 0 && Number.isSafeInteger(satang) ? satang : null;
}

export function formatSatang(satang: number, opts: { showSymbol?: boolean } = {}): string {
  const text = (satang / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return opts.showSymbol ? `฿${text}` : text;
}
