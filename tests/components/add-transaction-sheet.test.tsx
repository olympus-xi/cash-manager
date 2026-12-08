import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AddTransactionSheet } from '@/components/add-transaction-sheet';
import type { Category } from '@/lib/types';

const mocks = vi.hoisted(() => ({
  saveTransaction: vi.fn(),
  removeTransaction: vi.fn(),
}));

vi.mock('@/lib/actions/transactions', () => ({
  saveTransaction: mocks.saveTransaction,
  removeTransaction: mocks.removeTransaction,
}));

const food: Category = {
  id: 'c1',
  name: 'อาหาร',
  kind: 'expense',
  icon: '🍜',
  color: '#f59e0b',
  sortOrder: 10,
  isDefault: true,
  isFallback: false,
};
const expenseOther: Category = {
  ...food,
  id: 'c2',
  name: 'อื่น ๆ',
  isFallback: true,
  sortOrder: 999,
};
const incomeOther: Category = {
  ...food,
  id: 'c3',
  kind: 'income',
  name: 'อื่น ๆ',
  isFallback: true,
};
const categories = [food, expenseOther, incomeOther];

function renderSheet() {
  const onClose = vi.fn();
  render(
    <AddTransactionSheet categories={categories} open onClose={onClose} />,
  );
  return { onClose };
}

describe('AddTransactionSheet', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows a validation error for a zero amount without calling the action', async () => {
    const user = userEvent.setup();
    renderSheet();

    await user.type(screen.getByLabelText('จำนวนเงิน'), '0');
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));

    expect(await screen.findByText('จำนวนเงินต้องมากกว่า 0')).toBeInTheDocument();
    expect(mocks.saveTransaction).not.toHaveBeenCalled();
  });

  it('saves the selected category and typed amount', async () => {
    mocks.saveTransaction.mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.type(screen.getByLabelText('จำนวนเงิน'), '120.50');
    await user.click(screen.getByRole('button', { name: /อาหาร/ }));
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));

    await waitFor(() =>
      expect(mocks.saveTransaction).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'expense',
          amount: '120.50',
          categoryId: 'c1',
        }),
      ),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('disables the save button while the action is pending', async () => {
    let resolveSave: (value: { ok: true }) => void = () => {};
    mocks.saveTransaction.mockImplementation(
      () => new Promise<{ ok: true }>((resolve) => { resolveSave = resolve; }),
    );
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.type(screen.getByLabelText('จำนวนเงิน'), '50');
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));

    const pendingButton = await screen.findByRole('button', { name: /กำลังบันทึก/ });
    expect(pendingButton).toBeDisabled();

    resolveSave({ ok: true });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('keeps the typed value and shows the server error', async () => {
    mocks.saveTransaction.mockResolvedValue({ ok: false, error: 'บันทึกรายการไม่สำเร็จ' });
    const user = userEvent.setup();
    renderSheet();

    await user.type(screen.getByLabelText('จำนวนเงิน'), '50');
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));

    expect(await screen.findByText('บันทึกรายการไม่สำเร็จ')).toBeInTheDocument();
    expect(screen.getByLabelText('จำนวนเงิน')).toHaveValue('50');
  });

  it('shows a Thai error and keeps the draft when the action rejects', async () => {
    mocks.saveTransaction.mockRejectedValue(new Error('network down'));
    const user = userEvent.setup();
    renderSheet();

    await user.type(screen.getByLabelText('จำนวนเงิน'), '50');
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));

    expect(
      await screen.findByText('บันทึกไม่สำเร็จ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('จำนวนเงิน')).toHaveValue('50');
  });

  it('switches to the income fallback category when changing type', async () => {
    mocks.saveTransaction.mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    renderSheet();

    await user.click(screen.getByRole('button', { name: 'รายรับ' }));
    await user.type(screen.getByLabelText('จำนวนเงิน'), '1000');
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));

    await waitFor(() =>
      expect(mocks.saveTransaction).toHaveBeenCalledWith(
        expect.objectContaining({ kind: 'income', categoryId: 'c3' }),
      ),
    );
  });
});
