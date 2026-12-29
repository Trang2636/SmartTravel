import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  RefreshCw,
  Sparkles,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import {
  forgotPasswordApi,
  loginApi,
  registerApi,
  resendVerificationApi,
  resetPasswordApi,
  verifyEmailApi,
} from '../services/authService';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
  onAuthSuccess: (payload: {
    name: string;
    email: string;
    isNewUser: boolean;
    accessToken?: string;
  }) => void;
  onContinueAsGuest: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function AuthPage({
  initialMode = 'login',
  onAuthSuccess,
  onContinueAsGuest,
  onNotify,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Register state (Step 1: info, Step 2: 6-digit email OTP)
  const [regStep, setRegStep] = useState<'form' | 'verify'>('form');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Email OTP state
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendSeconds, setResendSeconds] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Forgot password state
  const [forgotStep, setForgotStep] = useState<'request' | 'reset'>('request');
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [debugResetCode, setDebugResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  const clearErrors = () => {
    setFieldErrors({});
    setFormError('');
  };

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const extractNetworkOrServerError = (err: unknown): string => {
    if (err instanceof TypeError || (err instanceof Error && err.message.includes('Failed to fetch'))) {
      return 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng hoặc thử lại sau.';
    }
    if (err instanceof Error && err.message) {
      return err.message;
    }
    return 'Đã xảy ra lỗi. Vui lòng thử lại.';
  };

  const sendOtpToEmail = async (targetEmail: string, isResend = false): Promise<boolean> => {
    setIsSubmitting(true);
    setFormError('');
    try {
      const res = isResend
        ? await resendVerificationApi(targetEmail)
        : await registerApi(regName.trim(), targetEmail, regPassword);
      setGeneratedOtp(res.debugOtpCode ?? '');
      setOtpDigits(['', '', '', '', '', '']);
      setResendSeconds(60);
      onNotify('success', res.message);
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
      return true;
    } catch (err) {
      const msg = extractNetworkOrServerError(err);
      setFormError(msg);
      onNotify('error', msg);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = forgotEmail.trim();
    if (!trimmedEmail) {
      setFieldErrors({ forgotEmail: 'Vui lòng nhập email.' });
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setFieldErrors({ forgotEmail: 'Email không đúng định dạng.' });
      return;
    }

    setFieldErrors({});
    setFormError('');
    setIsSubmitting(true);
    try {
      const res = await forgotPasswordApi(trimmedEmail);
      setDebugResetCode(res.debugResetCode ?? '');
      setResetCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setForgotStep('reset');
      onNotify('success', res.message);
    } catch (err) {
      const msg = extractNetworkOrServerError(err);
      setFormError(msg);
      onNotify('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const errors: Record<string, string> = {};
    if (!resetCode.trim() || resetCode.trim().length < 6) {
      errors.resetCode = 'Vui lòng nhập mã xác nhận gồm 6 chữ số.';
    }
    if (!newPassword) {
      errors.newPassword = 'Mật khẩu mới không được để trống.';
    } else if (!newPassword.trim()) {
      errors.newPassword = 'Mật khẩu mới không được chỉ chứa dấu cách.';
    } else if (newPassword.length < 6) {
      errors.newPassword = 'Mật khẩu mới phải có ít nhất 6 ký tự.';
    } else if (newPassword.length > 100) {
      errors.newPassword = 'Mật khẩu mới không được vượt quá 100 ký tự.';
    }
    if (!confirmNewPassword) {
      errors.confirmNewPassword = 'Vui lòng xác nhận mật khẩu mới.';
    } else if (confirmNewPassword !== newPassword) {
      errors.confirmNewPassword = 'Mật khẩu xác nhận không khớp.';
    }

    setFieldErrors(errors);
    setFormError('');
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      const res = await resetPasswordApi(forgotEmail.trim(), resetCode.trim(), newPassword);
      onNotify('success', res.message);
      setLoginEmail(forgotEmail.trim());
      setLoginPassword('');
      setMode('login');
      setForgotStep('request');
      clearErrors();
    } catch (err) {
      const msg = extractNetworkOrServerError(err);
      setFormError(msg);
      onNotify('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = loginEmail.trim();
    const errors: Record<string, string> = {};

    if (!trimmedEmail) {
      errors.loginEmail = 'Vui lòng nhập email.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.loginEmail = 'Email không đúng định dạng.';
    } else if (trimmedEmail.length > 180) {
      errors.loginEmail = 'Email không được vượt quá 180 ký tự.';
    }

    if (!loginPassword) {
      errors.loginPassword = 'Vui lòng nhập mật khẩu.';
    } else if (loginPassword.length > 100) {
      errors.loginPassword = 'Mật khẩu không được vượt quá 100 ký tự.';
    }

    setFieldErrors(errors);
    setFormError('');
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      const user = await loginApi(trimmedEmail, loginPassword);
      onAuthSuccess({
        name: user.name,
        email: user.email,
        isNewUser: false,
        accessToken: user.accessToken,
      });
    } catch (err) {
      const msg = extractNetworkOrServerError(err);
      setFormError(msg);
      onNotify('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedName = regName.trim();
    const trimmedEmail = regEmail.trim();
    const errors: Record<string, string> = {};

    if (!trimmedName) {
      errors.regName = 'Họ và tên không được để trống.';
    } else if (trimmedName.length < 2 || trimmedName.length > 120) {
      errors.regName = 'Họ và tên phải từ 2 đến 120 ký tự.';
    }

    if (!trimmedEmail) {
      errors.regEmail = 'Email không được để trống.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.regEmail = 'Email không đúng định dạng.';
    } else if (trimmedEmail.length > 180) {
      errors.regEmail = 'Email không được vượt quá 180 ký tự.';
    }

    if (!regPassword) {
      errors.regPassword = 'Mật khẩu không được để trống.';
    } else if (!regPassword.trim()) {
      errors.regPassword = 'Mật khẩu không được chỉ chứa dấu cách.';
    } else if (regPassword.length < 6) {
      errors.regPassword = 'Mật khẩu phải có ít nhất 6 ký tự.';
    } else if (regPassword.length > 100) {
      errors.regPassword = 'Mật khẩu không được vượt quá 100 ký tự.';
    }

    if (!regConfirmPassword) {
      errors.regConfirmPassword = 'Vui lòng xác nhận mật khẩu.';
    } else if (regConfirmPassword !== regPassword) {
      errors.regConfirmPassword = 'Mật khẩu xác nhận không khớp.';
    }

    if (!agreeTerms) {
      errors.agreeTerms = 'Vui lòng đồng ý với điều khoản sử dụng và chính sách bảo mật.';
    }

    setFieldErrors(errors);
    setFormError('');
    if (Object.keys(errors).length > 0) return;

    const ok = await sendOtpToEmail(trimmedEmail, false);
    if (ok) {
      setRegStep('verify');
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    clearFieldError('otp');
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    clearFieldError('otp');
    const focusIdx = Math.min(5, pasted.length);
    otpRefs.current[focusIdx]?.focus();
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const entered = otpDigits.join('');
    if (entered.length < 6) {
      setFieldErrors({ otp: 'Vui lòng nhập đủ 6 chữ số mã xác nhận.' });
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    try {
      const verified = await verifyEmailApi(regEmail.trim(), entered);
      onAuthSuccess({
        name: verified.name,
        email: verified.email,
        isNewUser: true,
        accessToken: verified.accessToken,
      });
    } catch (err) {
      const msg = extractNetworkOrServerError(err);
      setFieldErrors({ otp: msg });
      onNotify('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] text-[#0F172A]">
      {/* Left Showcase Panel (Desktop) */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[#0F172A] p-10 text-white lg:flex">
        <img
          src="https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1400&q=80"
          alt="Smart Travel Planner"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0F172A]/90 via-[#0F172A]/70 to-[#EC4899]/35" />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EC4899] text-white shadow-lg">
            <Compass className="h-6 w-6" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">Smart Travel Planner</p>
            <p className="text-xs text-pink-200">Nền tảng lập kế hoạch du lịch thông minh</p>
          </div>
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 max-w-lg space-y-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-pink-200 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-[#EC4899]" />
            Lập kế hoạch bằng AI • Quản lý chi tiêu nhóm
          </span>
          <h1 className="text-4xl font-bold leading-tight">
            Lập kế hoạch thông minh, đi cùng nhau, chi tiêu hợp lý.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Tạo lịch trình du lịch cá nhân hóa theo ngân sách, chỉnh sửa bằng ngôn ngữ tự nhiên,
            mời bạn bè qua email và quyết toán công nợ minh bạch.
          </p>

          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-3.5 backdrop-blur-sm">
              <Sparkles className="h-5 w-5 text-pink-300" />
              <p className="mt-2 text-xs font-semibold">Lịch trình AI</p>
              <p className="mt-0.5 text-[11px] text-slate-300">Tối ưu từng ngày &amp; bản đồ</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-3.5 backdrop-blur-sm">
              <Users className="h-5 w-5 text-pink-300" />
              <p className="mt-2 text-xs font-semibold">Đi cùng nhóm</p>
              <p className="mt-0.5 text-[11px] text-slate-300">Mời bạn bè qua email</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-3.5 backdrop-blur-sm">
              <Wallet className="h-5 w-5 text-pink-300" />
              <p className="mt-2 text-xs font-semibold">Chia tiền dễ dàng</p>
              <p className="mt-0.5 text-[11px] text-slate-300">Tự động tính công nợ</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-400">
          © 2026 Smart Travel Planner. Thiết kế dành cho trải nghiệm du lịch hiện đại.
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex flex-1 flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Brand Header */}
          <div className="flex items-center justify-center gap-2.5 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EC4899] text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-[#0F172A]">Smart Travel Planner</span>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
            {/* Mode Switch Tabs */}
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setRegStep('form');
                  clearErrors();
                }}
                className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
                  mode === 'login'
                    ? 'bg-white text-[#EC4899] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setRegStep('form');
                  clearErrors();
                }}
                className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
                  mode === 'register'
                    ? 'bg-white text-[#EC4899] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Đăng ký
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                {formError}
              </div>
            )}

            {mode === 'login' ? (
              <>
                <div className="mt-6">
                  <h2 className="text-2xl font-bold text-[#0F172A]">Chào mừng trở lại!</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Đăng nhập để tiếp tục quản lý chuyến đi và chi tiêu của bạn.
                  </p>
                </div>

                <form noValidate onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="mb-1.5 block text-xs font-semibold text-slate-700"
                    >
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        id="login-email"
                        type="email"
                        value={loginEmail}
                        onChange={(e) => {
                          setLoginEmail(e.target.value);
                          clearFieldError('loginEmail');
                        }}
                        placeholder="ban@example.com"
                        className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 ${
                          fieldErrors.loginEmail
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                            : 'border-slate-200 focus:border-[#EC4899] focus:ring-pink-500/20'
                        }`}
                      />
                    </div>
                    {fieldErrors.loginEmail && (
                      <p className="mt-1 text-xs font-medium text-rose-600">
                        {fieldErrors.loginEmail}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="login-password"
                        className="text-xs font-semibold text-slate-700"
                      >
                        Mật khẩu
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setForgotStep('request');
                          setForgotEmail(loginEmail);
                          clearErrors();
                        }}
                        className="text-xs font-semibold text-[#EC4899] hover:underline"
                      >
                        Quên mật khẩu?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => {
                          setLoginPassword(e.target.value);
                          clearFieldError('loginPassword');
                        }}
                        placeholder="••••••••"
                        className={`w-full rounded-xl border py-2.5 pl-10 pr-10 text-sm focus:outline-none focus:ring-2 ${
                          fieldErrors.loginPassword
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                            : 'border-slate-200 focus:border-[#EC4899] focus:ring-pink-500/20'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-3 top-2.5 rounded-lg p-1 text-slate-400 hover:text-slate-600"
                        aria-label="Hiện/ẩn mật khẩu"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {fieldErrors.loginPassword && (
                      <p className="mt-1 text-xs font-medium text-rose-600">
                        {fieldErrors.loginPassword}
                      </p>
                    )}
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#EC4899]"
                    />
                    <span>Ghi nhớ đăng nhập</span>
                  </label>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#DB2777] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Đang đăng nhập...</span>
                      </>
                    ) : (
                      <>
                        <span>Đăng nhập</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>

                  <p className="pt-2 text-center text-xs text-slate-500">
                    Chưa có tài khoản?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setRegStep('form');
                        clearErrors();
                      }}
                      className="font-semibold text-[#EC4899] hover:underline"
                    >
                      Đăng ký ngay
                    </button>
                  </p>
                </form>
              </>
            ) : mode === 'forgot' ? (
              forgotStep === 'request' ? (
                <>
                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        clearErrors();
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#EC4899]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Quay lại đăng nhập</span>
                    </button>
                    <h2 className="mt-3 text-2xl font-bold text-[#0F172A]">Quên mật khẩu?</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Nhập email đã đăng ký để nhận mã xác nhận đặt lại mật khẩu (hiệu lực 15 phút).
                    </p>
                  </div>

                  <form noValidate onSubmit={handleForgotRequestSubmit} className="mt-6 space-y-4">
                    <div>
                      <label
                        htmlFor="forgot-email"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        Email
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                        <input
                          id="forgot-email"
                          type="email"
                          value={forgotEmail}
                          onChange={(e) => {
                            setForgotEmail(e.target.value);
                            clearFieldError('forgotEmail');
                          }}
                          placeholder="ban@example.com"
                          className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 ${
                            fieldErrors.forgotEmail
                              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                              : 'border-slate-200 focus:border-[#EC4899] focus:ring-pink-500/20'
                          }`}
                        />
                      </div>
                      {fieldErrors.forgotEmail && (
                        <p className="mt-1 text-xs font-medium text-rose-600">
                          {fieldErrors.forgotEmail}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#DB2777] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Đang gửi mã...</span>
                        </>
                      ) : (
                        <>
                          <span>Gửi mã đặt lại mật khẩu</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep('request');
                        clearErrors();
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#EC4899]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Đổi email khác</span>
                    </button>
                    <h2 className="mt-3 text-2xl font-bold text-[#0F172A]">Đặt lại mật khẩu</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Nhập mã 6 chữ số đã gửi tới <strong>{forgotEmail}</strong> và mật khẩu mới.
                    </p>
                  </div>

                  {debugResetCode && (
                    <div className="mt-4 rounded-xl border border-pink-200 bg-[#FDF2F8] px-3.5 py-2.5 text-center text-xs text-slate-700">
                      Mã đặt lại thử nghiệm (Demo):{' '}
                      <span className="font-mono font-bold tracking-widest text-[#EC4899]">
                        {debugResetCode}
                      </span>
                    </div>
                  )}

                  <form noValidate onSubmit={handleResetPasswordSubmit} className="mt-5 space-y-4">
                    <div>
                      <label
                        htmlFor="reset-code"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        Mã xác nhận (6 chữ số)
                      </label>
                      <input
                        id="reset-code"
                        type="text"
                        value={resetCode}
                        onChange={(e) => {
                          setResetCode(e.target.value);
                          clearFieldError('resetCode');
                        }}
                        placeholder="Nhập mã 6 chữ số"
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                          fieldErrors.resetCode
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                            : 'border-slate-200 focus:border-[#EC4899] focus:ring-pink-500/20'
                        }`}
                      />
                      {fieldErrors.resetCode && (
                        <p className="mt-1 text-xs font-medium text-rose-600">
                          {fieldErrors.resetCode}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reset-new-password"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        Mật khẩu mới
                      </label>
                      <input
                        id="reset-new-password"
                        type={showPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          clearFieldError('newPassword');
                        }}
                        placeholder="Ít nhất 6 ký tự"
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                          fieldErrors.newPassword
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                            : 'border-slate-200 focus:border-[#EC4899] focus:ring-pink-500/20'
                        }`}
                      />
                      {fieldErrors.newPassword && (
                        <p className="mt-1 text-xs font-medium text-rose-600">
                          {fieldErrors.newPassword}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reset-confirm-password"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        Xác nhận mật khẩu mới
                      </label>
                      <input
                        id="reset-confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        value={confirmNewPassword}
                        onChange={(e) => {
                          setConfirmNewPassword(e.target.value);
                          clearFieldError('confirmNewPassword');
                        }}
                        placeholder="Nhập lại mật khẩu mới"
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                          fieldErrors.confirmNewPassword
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                            : 'border-slate-200 focus:border-[#EC4899] focus:ring-pink-500/20'
                        }`}
                      />
                      {fieldErrors.confirmNewPassword && (
                        <p className="mt-1 text-xs font-medium text-rose-600">
                          {fieldErrors.confirmNewPassword}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#DB2777] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Đang đặt lại mật khẩu...</span>
                        </>
                      ) : (
                        <>
                          <span>Đặt lại mật khẩu</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </form>
                </>
              )
            ) : regStep === 'form' ? (
              <>
                <div className="mt-6">
                  <h2 className="text-2xl font-bold text-[#0F172A]">Tạo tài khoản mới</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Nhập thông tin và xác nhận qua mã gửi về email của bạn.
                  </p>
                </div>

                <form noValidate onSubmit={handleRegisterFormSubmit} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="mb-1.5 block text-xs font-semibold text-slate-700"
                    >
                      Họ và tên
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        id="reg-name"
                        type="text"
                        value={regName}
                        onChange={(e) => {
                          setRegName(e.target.value);
                          clearFieldError('regName');
                        }}
                        placeholder="VD: Nguyễn Minh Anh"
                        className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 ${
                          fieldErrors.regName
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                            : 'border-slate-200 focus:border-[#EC4899] focus:ring-pink-500/20'
                        }`}
                      />
                    </div>
                    {fieldErrors.regName && (
                      <p className="mt-1 text-xs font-medium text-rose-600">
                        {fieldErrors.regName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-email"
                      className="mb-1.5 block text-xs font-semibold text-slate-700"
                    >
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        id="reg-email"
                        type="email"
                        value={regEmail}
                        onChange={(e) => {
                          setRegEmail(e.target.value);
                          clearFieldError('regEmail');
                        }}
                        placeholder="ban@example.com"
                        className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 ${
                          fieldErrors.regEmail
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                            : 'border-slate-200 focus:border-[#EC4899] focus:ring-pink-500/20'
                        }`}
                      />
                    </div>
                    {fieldErrors.regEmail && (
                      <p className="mt-1 text-xs font-medium text-rose-600">
                        {fieldErrors.regEmail}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-password"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        Mật khẩu
                      </label>
                      <input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        value={regPassword}
                        onChange={(e) => {
                          setRegPassword(e.target.value);
                          clearFieldError('regPassword');
                        }}
                        placeholder="Ít nhất 6 ký tự"
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                          fieldErrors.regPassword
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                            : 'border-slate-200 focus:border-[#EC4899] focus:ring-pink-500/20'
                        }`}
                      />
                      {fieldErrors.regPassword && (
                        <p className="mt-1 text-xs font-medium text-rose-600">
                          {fieldErrors.regPassword}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="reg-confirm-password"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        Xác nhận mật khẩu
                      </label>
                      <input
                        id="reg-confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        value={regConfirmPassword}
                        onChange={(e) => {
                          setRegConfirmPassword(e.target.value);
                          clearFieldError('regConfirmPassword');
                        }}
                        placeholder="Nhập lại mật khẩu"
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                          fieldErrors.regConfirmPassword
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                            : 'border-slate-200 focus:border-[#EC4899] focus:ring-pink-500/20'
                        }`}
                      />
                      {fieldErrors.regConfirmPassword && (
                        <p className="mt-1 text-xs font-medium text-rose-600">
                          {fieldErrors.regConfirmPassword}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-600">
                      <input
                        id="reg-agree-terms"
                        type="checkbox"
                        checked={agreeTerms}
                        onChange={(e) => {
                          setAgreeTerms(e.target.checked);
                          clearFieldError('agreeTerms');
                        }}
                        className="mt-0.5 h-4 w-4 rounded accent-[#EC4899]"
                      />
                      <span>
                        Tôi đồng ý với{' '}
                        <span className="font-semibold text-[#EC4899]">Điều khoản sử dụng</span> và{' '}
                        <span className="font-semibold text-[#EC4899]">Chính sách bảo mật</span>.
                      </span>
                    </label>
                    {fieldErrors.agreeTerms && (
                      <p className="mt-1 text-xs font-medium text-rose-600">
                        {fieldErrors.agreeTerms}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#DB2777] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Đang gửi mã xác nhận...</span>
                      </>
                    ) : (
                      <>
                        <span>Gửi mã xác nhận qua email</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>

                  <p className="pt-2 text-center text-xs text-slate-500">
                    Đã có tài khoản?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        clearErrors();
                      }}
                      className="font-semibold text-[#EC4899] hover:underline"
                    >
                      Đăng nhập
                    </button>
                  </p>
                </form>
              </>
            ) : (
              /* Step 2: Email Verification OTP */
              <form noValidate onSubmit={handleVerifyOtpSubmit} className="mt-6 space-y-5">
                <button
                  type="button"
                  onClick={() => {
                    setRegStep('form');
                    clearErrors();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#EC4899]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Quay lại chỉnh sửa thông tin</span>
                </button>

                <div className="flex flex-col items-center text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDF2F8] text-[#EC4899]">
                    <MailCheck className="h-7 w-7" />
                  </div>
                  <h2 className="mt-3 text-xl font-bold text-[#0F172A]">
                    Xác nhận địa chỉ email
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    Chúng tôi đã gửi mã xác nhận gồm 6 chữ số tới{' '}
                    <strong className="text-[#0F172A]">{regEmail}</strong>. Vui lòng nhập mã bên
                    dưới để hoàn tất đăng ký.
                  </p>
                </div>

                {/* Demo helper banner (only shown when MAIL_ENABLED=false on backend) */}
                {generatedOtp && (
                  <div className="rounded-xl border border-pink-200 bg-[#FDF2F8] px-3.5 py-2.5 text-center text-xs text-slate-700">
                    Mã xác nhận thử nghiệm (Demo):{' '}
                    <span className="font-mono font-bold tracking-widest text-[#EC4899]">
                      {generatedOtp}
                    </span>
                  </div>
                )}

                {/* 6-digit OTP Boxes */}
                <div>
                  <div className="flex justify-center gap-2 sm:gap-2.5">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        onPaste={handleOtpPaste}
                        className="h-12 w-10 rounded-xl border border-slate-200 text-center text-lg font-bold text-[#0F172A] transition-all focus:border-[#EC4899] focus:outline-none focus:ring-2 focus:ring-pink-500/20 sm:h-13 sm:w-12"
                        aria-label={`Chữ số thứ ${idx + 1}`}
                      />
                    ))}
                  </div>
                  {fieldErrors.otp && (
                    <p className="mt-2 text-center text-xs font-medium text-rose-600">
                      {fieldErrors.otp}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#DB2777] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Đang xác nhận...</span>
                    </>
                  ) : (
                    <>
                      <span>Xác nhận &amp; Tạo tài khoản</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                  <span>Không nhận được mã?</span>
                  {resendSeconds > 0 ? (
                    <span className="font-semibold text-slate-400">
                      Gửi lại sau {resendSeconds}s
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => sendOtpToEmail(regEmail.trim(), true)}
                      className="inline-flex items-center gap-1 font-semibold text-[#EC4899] hover:underline disabled:opacity-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Gửi lại mã</span>
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* Back to app demo shortcut */}
          <div className="text-center">
            <button
              type="button"
              onClick={onContinueAsGuest}
              className="text-xs font-medium text-slate-500 hover:text-[#EC4899] hover:underline"
            >
              Quay lại xem giao diện ứng dụng →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
