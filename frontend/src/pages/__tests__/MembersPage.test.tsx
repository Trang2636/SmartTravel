import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

describe('MembersPage guest restriction & invitation management', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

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

  it('shows inline error for invalid email and syncs pending invitations with resend/revoke', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.includes('/members')) {
        return Promise.resolve(
          new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        );
      }
      if (url.includes('/invitations')) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: 10,
                tripId: 42,
                inviterEmail: 'an@example.com',
                inviteeEmail: 'pending.friend@example.com',
                token: 'tok-1',
                status: 'PENDING',
                expiresAt: '2028-01-01T00:00:00Z',
                createdAt: '2026-12-31T00:00:00Z',
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        );
      }
      return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
    });

    render(
      <MembersPage
        trip={{ ...demoTrip, id: '42' }}
        onUpdateTrip={vi.fn()}
        onNotify={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('pending.friend@example.com')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Gửi lại/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thu hồi/i })).toBeInTheDocument();

    const input = screen.getByPlaceholderText(/linh.tran@example.com/i);
    fireEvent.change(input, { target: { value: 'invalid-email' } });
    fireEvent.click(screen.getByRole('button', { name: /Gửi lời mời/i }));

    expect(screen.getByText('Email "invalid-email" không hợp lệ.')).toBeInTheDocument();
  });
});
