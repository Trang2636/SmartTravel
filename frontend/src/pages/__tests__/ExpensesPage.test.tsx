import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ExpensesPage } from '../ExpensesPage';
import type { Expense, Member, Trip } from '../../types/travel';
import { calculateBalancesAndSettlements } from '../../utils/format';

const members: Member[] = [
  { id: 'm1', name: 'Nguyễn An', email: 'an@example.com', avatar: '', role: 'Chủ chuyến đi', status: 'Đã tham gia' },
  { id: 'm2', name: 'Trần Bình', email: 'binh@example.com', avatar: '', role: 'Thành viên', status: 'Đã tham gia' },
  { id: 'm3', name: 'Lê Chi', email: 'chi@example.com', avatar: '', role: 'Thành viên', status: 'Đã tham gia' },
];

const demoTrip: Trip = {
  id: 'trip-demo',
  title: 'Đà Lạt 3N2Đ',
  destination: 'Đà Lạt',
  startDate: '2026-05-12',
  endDate: '2026-05-14',
  totalBudget: 10000000,
  budgetBreakdown: { accommodation: 4000000, food: 3000000, transport: 2000000, activities: 1000000 },
  preferences: ['Ẩm thực'],
  status: 'Đang lập kế hoạch',
  image: '',
  members,
  activities: [],
  centerLng: 108.4583,
  centerLat: 11.9404,
};

describe('calculateBalancesAndSettlements', () => {
  it('computes 900,000 VND split equally across 3 members', () => {
    const expenses: Expense[] = [
      {
        id: 'e1',
        tripId: 'trip-demo',
        title: 'Khách sạn',
        amount: 900000,
        paidById: 'm1',
        participantIds: ['m1', 'm2', 'm3'],
        date: '2026-05-12',
        category: 'Khách sạn',
      },
    ];
    const res = calculateBalancesAndSettlements(members, expenses, new Set());
    expect(res.totalExpense).toBe(900000);
    expect(res.settlements).toHaveLength(2);
    expect(res.settlements.map((s) => s.amount)).toEqual([300000, 300000]);
  });

  it('preserves exact sum when splitting 100,000 VND across 3 members', () => {
    const expenses: Expense[] = [
      {
        id: 'e2',
        tripId: 'trip-demo',
        title: 'Cà phê',
        amount: 100000,
        paidById: 'm1',
        participantIds: ['m1', 'm2', 'm3'],
        date: '2026-05-12',
        category: 'Ăn uống',
      },
    ];
    const res = calculateBalancesAndSettlements(members, expenses, new Set());
    const sumShares = res.balances.reduce((sum, b) => sum + b.share, 0);
    const sumNet = res.balances.reduce((sum, b) => sum + b.net, 0);
    expect(sumShares).toBe(100000);
    expect(sumNet).toBe(0);
  });
});

describe('ExpensesPage validation', () => {
  it('shows inline error when submitting blank title', () => {
    const onAddExpense = vi.fn();
    render(
      <ExpensesPage
        trip={demoTrip}
        expenses={[]}
        onAddExpense={onAddExpense}
        onNotify={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Thêm khoản chi/i }));
    fireEvent.click(screen.getByRole('button', { name: /Lưu khoản chi/i }));

    expect(screen.getByText('Tên khoản chi không được để trống.')).toBeInTheDocument();
    expect(onAddExpense).not.toHaveBeenCalled();
  });

  it('displays who owes whom and marks settlement as paid after confirmation', () => {
    const expenses: Expense[] = [
      {
        id: 'e1',
        tripId: 'trip-demo',
        title: 'Khách sạn',
        amount: 900000,
        paidById: 'm1',
        participantIds: ['m1', 'm2', 'm3'],
        date: '2026-05-12',
        category: 'Khách sạn',
      },
    ];
    const onNotify = vi.fn();
    render(
      <ExpensesPage
        trip={demoTrip}
        expenses={expenses}
        onAddExpense={vi.fn()}
        onNotify={onNotify}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Quyết toán công nợ/i }));
    const confirmButtons = screen.getAllByRole('button', { name: /Xác nhận đã thanh toán/i });
    expect(confirmButtons).toHaveLength(2);

    fireEvent.click(confirmButtons[0]);
    const modalConfirmButtons = screen.getAllByRole('button', { name: /Xác nhận đã thanh toán/i });
    fireEvent.click(modalConfirmButtons[modalConfirmButtons.length - 1]);

    expect(screen.getByText('Hoàn tất')).toBeInTheDocument();
    expect(onNotify).toHaveBeenCalledWith('success', 'Đã xác nhận trạng thái đã thanh toán.');
  });

  it('requires authentication before adding expense in guest mode', () => {
    const onRequireAuth = vi.fn().mockReturnValue(false);
    render(
      <ExpensesPage
        trip={demoTrip}
        expenses={[]}
        onAddExpense={vi.fn()}
        onRequireAuth={onRequireAuth}
        onNotify={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Thêm khoản chi/i }));
    expect(onRequireAuth).toHaveBeenCalledWith('thêm khoản chi');
    expect(screen.queryByText('Thêm khoản chi mới')).not.toBeInTheDocument();
  });
});
