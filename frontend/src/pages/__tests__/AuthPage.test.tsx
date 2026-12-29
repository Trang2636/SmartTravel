import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authService from '../../services/authService';
import { AuthPage } from '../AuthPage';

vi.mock('../../services/authService', () => ({
  forgotPasswordApi: vi.fn(),
  loginApi: vi.fn(),
  registerApi: vi.fn(),
  resendVerificationApi: vi.fn(),
  resetPasswordApi: vi.fn(),
  verifyEmailApi: vi.fn(),
}));

describe('AuthPage — Login & Register Validation', () => {
  const onAuthSuccess = vi.fn();
  const onContinueAsGuest = vi.fn();
  const onNotify = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderAuth = (initialMode: 'login' | 'register' = 'login') =>
    render(
      <AuthPage
        initialMode={initialMode}
        onAuthSuccess={onAuthSuccess}
        onContinueAsGuest={onContinueAsGuest}
        onNotify={onNotify}
      />
    );

  const getLoginSubmitButton = () => {
    const btn = screen
      .getAllByRole('button', { name: 'Đăng nhập' })
      .find((b) => b.getAttribute('type') === 'submit');
    if (!btn) throw new Error('Login submit button not found');
    return btn;
  };

  // ---------------- LOGIN TESTS ----------------
  it('Login: rejects empty email and password with inline errors', () => {
    renderAuth('login');
    fireEvent.click(getLoginSubmitButton());

    expect(screen.getByText('Vui lòng nhập email.')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng nhập mật khẩu.')).toBeInTheDocument();
    expect(authService.loginApi).not.toHaveBeenCalled();
  });

  it('Login: rejects invalid email format', () => {
    renderAuth('login');
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'sai-dinh-dang' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: '123456' } });
    fireEvent.click(getLoginSubmitButton());

    expect(screen.getByText('Email không đúng định dạng.')).toBeInTheDocument();
    expect(authService.loginApi).not.toHaveBeenCalled();
  });

  it('Login: handles wrong credentials / unverified / server error without fake login', async () => {
    vi.mocked(authService.loginApi).mockRejectedValueOnce(
      new Error('Email hoặc mật khẩu không chính xác.')
    );
    renderAuth('login');
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'an@example.com' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'wrongpass' } });
    fireEvent.click(getLoginSubmitButton());

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Email hoặc mật khẩu không chính xác.'
      );
    });
    expect(onAuthSuccess).not.toHaveBeenCalled();
  });

  it('Login: handles network failure cleanly without bypassing auth', async () => {
    vi.mocked(authService.loginApi).mockRejectedValueOnce(new TypeError('Failed to fetch'));
    renderAuth('login');
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'an@example.com' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: '123456' } });
    fireEvent.click(getLoginSubmitButton());

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Không thể kết nối đến máy chủ');
    });
    expect(onAuthSuccess).not.toHaveBeenCalled();
  });

  it('Login: succeeds with valid credentials', async () => {
    vi.mocked(authService.loginApi).mockResolvedValueOnce({
      id: 1,
      name: 'Nguyễn An',
      email: 'an@example.com',
      emailVerified: true,
    });
    renderAuth('login');
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: '  an@example.com  ' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: '123456' } });
    fireEvent.click(getLoginSubmitButton());

    await waitFor(() => {
      expect(authService.loginApi).toHaveBeenCalledWith('an@example.com', '123456');
      expect(onAuthSuccess).toHaveBeenCalledWith({
        name: 'Nguyễn An',
        email: 'an@example.com',
        isNewUser: false,
      });
    });
  });

  // ---------------- REGISTER TESTS ----------------
  it('Register: shows inline errors when all fields are empty', () => {
    renderAuth('register');
    fireEvent.click(screen.getByRole('button', { name: /Gửi mã xác nhận qua email/i }));

    expect(screen.getByText('Họ và tên không được để trống.')).toBeInTheDocument();
    expect(screen.getByText('Email không được để trống.')).toBeInTheDocument();
    expect(screen.getByText('Mật khẩu không được để trống.')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng xác nhận mật khẩu.')).toBeInTheDocument();
    expect(
      screen.getByText('Vui lòng đồng ý với điều khoản sử dụng và chính sách bảo mật.')
    ).toBeInTheDocument();
    expect(authService.registerApi).not.toHaveBeenCalled();
  });

  it('Register: rejects whitespace-only name and missing email domain', () => {
    renderAuth('register');
    fireEvent.change(screen.getByLabelText('Họ và tên'), { target: { value: '    ' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'user@' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: '123456' } });
    fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /Gửi mã xác nhận qua email/i }));

    expect(screen.getByText('Họ và tên không được để trống.')).toBeInTheDocument();
    expect(screen.getByText('Email không đúng định dạng.')).toBeInTheDocument();
    expect(authService.registerApi).not.toHaveBeenCalled();
  });

  it('Register: rejects 1-char, 5-char, >100-char password and mismatched confirmPassword', () => {
    renderAuth('register');
    fireEvent.change(screen.getByLabelText('Họ và tên'), { target: { value: 'Nguyễn An' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'an@example.com' } });
    fireEvent.click(screen.getByRole('checkbox'));

    // 1 char
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'a' } });
    fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu'), { target: { value: 'a' } });
    fireEvent.click(screen.getByRole('button', { name: /Gửi mã xác nhận qua email/i }));
    expect(screen.getByText('Mật khẩu phải có ít nhất 6 ký tự.')).toBeInTheDocument();

    // 5 chars
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: '12345' } });
    fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu'), { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('button', { name: /Gửi mã xác nhận qua email/i }));
    expect(screen.getByText('Mật khẩu phải có ít nhất 6 ký tự.')).toBeInTheDocument();

    // > 100 chars
    const longPw = 'a'.repeat(101);
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: longPw } });
    fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu'), { target: { value: longPw } });
    fireEvent.click(screen.getByRole('button', { name: /Gửi mã xác nhận qua email/i }));
    expect(screen.getByText('Mật khẩu không được vượt quá 100 ký tự.')).toBeInTheDocument();

    // Mismatch
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: '123456' } });
    fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu'), { target: { value: '654321' } });
    fireEvent.click(screen.getByRole('button', { name: /Gửi mã xác nhận qua email/i }));
    expect(screen.getByText('Mật khẩu xác nhận không khớp.')).toBeInTheDocument();
  });

  it('Register: accepts exact 6-char password, prevents double submit, and verifies OTP', async () => {
    let resolveRegister!: (value: authService.RegisterApiResponse) => void;
    vi.mocked(authService.registerApi).mockImplementationOnce(
      () =>
        new Promise((res) => {
          resolveRegister = res;
        })
    );
    vi.mocked(authService.verifyEmailApi).mockResolvedValueOnce({
      id: 10,
      name: 'Nguyễn An',
      email: 'new@example.com',
      emailVerified: true,
    });

    renderAuth('register');
    fireEvent.change(screen.getByLabelText('Họ và tên'), { target: { value: '  Nguyễn An  ' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: '  new@example.com ' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: '123456' } });
    fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('checkbox'));

    const submitBtn = screen.getByRole('button', { name: /Gửi mã xác nhận qua email/i });
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn); // double-submit attempt

    expect(authService.registerApi).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Đang gửi mã xác nhận/i })).toBeDisabled();

    resolveRegister({
      message: 'Đã gửi mã xác nhận qua email.',
      email: 'new@example.com',
      expiresInMinutes: 30,
      debugOtpCode: '654321',
    });

    await waitFor(() => {
      expect(screen.getByText('Xác nhận địa chỉ email')).toBeInTheDocument();
    });

    // Enter 6-digit OTP
    for (let i = 0; i < 6; i++) {
      fireEvent.change(screen.getByLabelText(`Chữ số thứ ${i + 1}`), {
        target: { value: String(6 - i) },
      });
    }
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận & Tạo tài khoản/i }));

    await waitFor(() => {
      expect(authService.verifyEmailApi).toHaveBeenCalledWith('new@example.com', '654321');
      expect(onAuthSuccess).toHaveBeenCalledWith({
        name: 'Nguyễn An',
        email: 'new@example.com',
        isNewUser: true,
      });
    });
  });

  it('Register: shows server error (e.g. duplicate email) and keeps valid input', async () => {
    vi.mocked(authService.registerApi).mockRejectedValueOnce(
      new Error('Email này đã được đăng ký và xác minh.')
    );
    renderAuth('register');
    fireEvent.change(screen.getByLabelText('Họ và tên'), { target: { value: 'Nguyễn An' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'dup@example.com' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: '123456' } });
    fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /Gửi mã xác nhận qua email/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Email này đã được đăng ký và xác minh.'
      );
    });
    expect(screen.getByLabelText('Họ và tên')).toHaveValue('Nguyễn An');
    expect(screen.getByLabelText('Email')).toHaveValue('dup@example.com');
  });

  // ---------------- FORGOT & RESET PASSWORD TESTS ----------------
  it('Forgot Password: validates email, resets password, and returns to login', async () => {
    vi.mocked(authService.forgotPasswordApi).mockResolvedValueOnce({
      message: 'Nếu email tồn tại trong hệ thống, mã đặt lại mật khẩu đã được gửi.',
      expiresInMinutes: 15,
      debugResetCode: '112233',
    });
    vi.mocked(authService.resetPasswordApi).mockResolvedValueOnce({
      message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.',
    });

    renderAuth('login');
    fireEvent.click(screen.getByRole('button', { name: 'Quên mật khẩu?' }));

    // Empty email rejected
    fireEvent.click(screen.getByRole('button', { name: /Gửi mã đặt lại mật khẩu/i }));
    expect(screen.getByText('Vui lòng nhập email.')).toBeInTheDocument();

    // Invalid email rejected
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'bad-email' } });
    fireEvent.click(screen.getByRole('button', { name: /Gửi mã đặt lại mật khẩu/i }));
    expect(screen.getByText('Email không đúng định dạng.')).toBeInTheDocument();

    // Valid email sends code
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'an@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Gửi mã đặt lại mật khẩu/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Đặt lại mật khẩu' })).toBeInTheDocument();
    });

    // Mismatch & short password rejected
    fireEvent.change(screen.getByLabelText('Mã xác nhận (6 chữ số)'), {
      target: { value: '112233' },
    });
    fireEvent.change(screen.getByLabelText('Mật khẩu mới'), { target: { value: '123' } });
    fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu mới'), {
      target: { value: '456' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Đặt lại mật khẩu/i }));
    expect(screen.getByText('Mật khẩu mới phải có ít nhất 6 ký tự.')).toBeInTheDocument();
    expect(screen.getByText('Mật khẩu xác nhận không khớp.')).toBeInTheDocument();

    // Valid reset succeeds
    fireEvent.change(screen.getByLabelText('Mật khẩu mới'), { target: { value: 'newpass123' } });
    fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu mới'), {
      target: { value: 'newpass123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Đặt lại mật khẩu/i }));

    await waitFor(() => {
      expect(authService.resetPasswordApi).toHaveBeenCalledWith(
        'an@example.com',
        '112233',
        'newpass123'
      );
      expect(screen.getByText('Chào mừng trở lại!')).toBeInTheDocument();
    });
  });
});
