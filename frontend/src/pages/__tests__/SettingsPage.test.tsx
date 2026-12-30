import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SettingsPage } from '../SettingsPage';
import type { UserProfile } from '../../types/travel';

const authedUser: UserProfile = {
  name: 'Trần Minh',
  email: 'minh@example.com',
  phone: '0901234567',
  avatar: '',
  notifications: {
    emailInvites: true,
    itineraryReminders: true,
    expenseUpdates: true,
  },
  language: 'Tiếng Việt',
  currency: 'VND (₫)',
};

describe('SettingsPage guest & profile editing', () => {
  it('shows login/register prompt in guest mode without showing sample account', () => {
    const onGoToAuth = vi.fn();
    render(
      <SettingsPage
        user={{ ...authedUser, name: '', email: '' }}
        isAuthenticated={false}
        onUpdateUser={vi.fn()}
        onLogout={vi.fn()}
        onGoToAuth={onGoToAuth}
        onNotify={vi.fn()}
      />
    );

    expect(screen.getByText('Bạn đang xem ở chế độ dữ liệu mẫu')).toBeInTheDocument();
    expect(screen.queryByText('Nguyễn An')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Đăng nhập \/ Đăng ký/i }));
    expect(onGoToAuth).toHaveBeenCalledWith('login');
  });

  it('validates blank name and invalid phone, then saves valid profile updates', async () => {
    const onUpdateUser = vi.fn().mockResolvedValue(undefined);
    const onNotify = vi.fn();

    render(
      <SettingsPage
        user={authedUser}
        isAuthenticated={true}
        onUpdateUser={onUpdateUser}
        onLogout={vi.fn()}
        onGoToAuth={vi.fn()}
        onNotify={onNotify}
      />
    );

    const nameInput = screen.getByLabelText(/Họ và tên/i);
    const phoneInput = screen.getByLabelText(/Số điện thoại/i);

    fireEvent.change(nameInput, { target: { value: '   ' } });
    fireEvent.change(phoneInput, { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }));

    expect(screen.getByText('Họ và tên không được để trống.')).toBeInTheDocument();
    expect(screen.getByText('Số điện thoại không hợp lệ (6–20 ký tự số).')).toBeInTheDocument();
    expect(onUpdateUser).not.toHaveBeenCalled();

    fireEvent.change(nameInput, { target: { value: 'Trần Minh Updated' } });
    fireEvent.change(phoneInput, { target: { value: '0988777666' } });
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }));

    await waitFor(() => {
      expect(onUpdateUser).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Trần Minh Updated',
          phone: '0988777666',
        })
      );
    });
    expect(onNotify).toHaveBeenCalledWith('success', 'Đã lưu thông tin hồ sơ và ảnh đại diện.');
  });
});
