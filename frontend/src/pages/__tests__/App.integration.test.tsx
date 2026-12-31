import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../App';

describe('App Integration — Guest Mode, Auth Gate, and Reload Persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('starts in guest mode with sample data, hides sample user profile, and gates create trip', () => {
    render(<App />);

    expect(screen.getByText('Chào mừng bạn trở lại!')).toBeInTheDocument();
    expect(screen.queryByText('nguyen.an@example.com')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Đăng nhập \/ Đăng ký/i }).length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('button', { name: /Tạo chuyến đi mới/i })[0]);
    expect(
      screen.getByRole('button', { name: /Quay lại xem giao diện ứng dụng/i })
    ).toBeInTheDocument();
  });

  it('restores authenticated session from localStorage on reload without sample trips', async () => {
    window.localStorage.setItem(
      'smarttravel_auth_session',
      JSON.stringify({
        name: 'Lê Minh',
        email: 'minh@example.com',
        accessToken: 'signed-token-123',
      })
    );

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.includes('/api/users/preferences')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              email: 'minh@example.com',
              name: 'Lê Minh',
              phone: '0901234567',
              language: 'Tiếng Việt',
              currency: 'VND (₫)',
              emailInvites: true,
              itineraryReminders: true,
              expenseUpdates: true,
              defaultPreferences: [],
              avatar: '',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        );
      }
      if (url.includes('/api/trips')) {
        return Promise.resolve(
          new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        );
      }
      return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Chào mừng bạn trở lại, Lê Minh!')).toBeInTheDocument();
    });
    expect(screen.getByText('minh@example.com')).toBeInTheDocument();
    expect(screen.queryByText('nguyen.an@example.com')).not.toBeInTheDocument();
  });
});
