import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MembersPage } from '../MembersPage';
import type { Trip } from '../../types/travel';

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
  members: [
    { id: 'm1', name: 'Nguyễn An', email: 'an@example.com', avatar: '', role: 'Chủ chuyến đi', status: 'Đã tham gia' },
  ],
  activities: [],
  centerLng: 108.4583,
  centerLat: 11.9404,
};

describe('MembersPage guest restriction', () => {
  it('requires authentication before sending member invitations in guest mode', () => {
    const onRequireAuth = vi.fn().mockReturnValue(false);
    render(
      <MembersPage
        trip={demoTrip}
        onUpdateTrip={vi.fn()}
        onRequireAuth={onRequireAuth}
        onNotify={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Gửi lời mời/i }));
    expect(onRequireAuth).toHaveBeenCalledWith('mời thành viên');
  });
});
