export type Kind = 'income' | 'expense';

export interface Category {
  id: string;
  name: string;
  kind: Kind;
  icon: string;
  color: string;
  sortOrder: number;
  isDefault: boolean;
  isFallback: boolean;
}

export interface Transaction {
  id: string;
  kind: Kind;
  amountSatang: number;
  categoryId: string;
  occurredOn: string;
  note: string | null;
}

export interface MonthlyTotals {
  incomeSatang: number;
  expenseSatang: number;
  balanceSatang: number;
}
