import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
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
  loginApi,
  registerApi,
  resendVerificationApi,
  verifyEmailApi,
} from '../services/authService';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
  onAuthSuccess: (payload: { name: string; email: string; isNewUser: boolean }) => void;
  onContinueAsGuest: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function AuthPage({
  initialMode = 'login',
  onAuthSuccess,
  onContinueAsGuest,
  onNotify,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [showPassword, setShowPassword] = useState(false);

  // Login state
  const [loginEmail, setLoginEmail] = useState('nguyen.an@example.com');
  const [loginPassword, setLoginPassword] = useState('12345678');
  const [rememberMe, setRememberMe] = useState(true);

  // Register state (Step 1: info, Step 2: 6-digit email OTP)
  const [regStep, setRegStep] = useState<'form' | 'verify'>('form');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Email OTP state
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendSeconds, setResendSeconds] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  const sendOtpToEmail = async (targetEmail: string, isResend = false) => {
    try {
      const res = isResend
        ? await resendVerificationApi(targetEmail)
        : await registerApi(regName.trim(), targetEmail, regPassword);
      setGeneratedOtp(res.debugOtpCode ?? '');
      setOtpDigits(['', '', '', '', '', '']);
      setResendSeconds(60);
      onNotify('success', res.message);
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg && !msg.includes('Failed to fetch')) {
        onNotify('error', msg);
        return false;
      }
      // Fallback local demo mode when backend is offline
      const code = String(Math.floor(100000 + Math.random() * 900000));
      setGeneratedOtp(code);
      setOtpDigits(['', '', '', '', '', '']);
      setResendSeconds(60);
      onNotify('success', `Đã gửi mã xác nhận 6 chữ số tới ${targetEmail}.`);
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    }
    return true;
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword.trim()) {
      onNotify('error', 'Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }
    try {
      const user = await loginApi(loginEmail.trim(), loginPassword);
      onAuthSuccess({ name: user.name, email: user.email, isNewUser: false });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg && !msg.includes('Failed to fetch')) {
        onNotify('error', msg);
        return;
      }
      const derivedName =
        loginEmail.toLowerCase() === 'nguyen.an@example.com'
          ? 'Nguyễn An'
          : loginEmail.split('@')[0];
      onAuthSuccess({ name: derivedName, email: loginEmail.trim(), isNewUser: false });
    }
  };

  const handleRegisterFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !regPassword.trim()) {
      onNotify('error', 'Vui lòng điền đầy đủ họ tên, email và mật khẩu.');
      return;
    }
    if (regPassword.length < 6) {
      onNotify('error', 'Mật khẩu cần có ít nhất 6 ký tự.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      onNotify('error', 'Mật khẩu xác nhận không khớp.');
      return;
    }
    if (!agreeTerms) {
      onNotify('error', 'Vui lòng đồng ý với điều khoản sử dụng.');
      return;
    }
    const ok = await sendOtpToEmail(regEmail.trim(), false);
    if (ok) {
      setRegStep('verify');
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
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
    const focusIdx = Math.min(5, pasted.length);
    otpRefs.current[focusIdx]?.focus();
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const entered = otpDigits.join('');
    if (entered.length < 6) {
      onNotify('error', 'Vui lòng nhập đủ 6 chữ số mã xác nhận.');
      return;
    }
    try {
      const verified = await verifyEmailApi(regEmail.trim(), entered);
      onAuthSuccess({ name: verified.name, email: verified.email, isNewUser: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg && !msg.includes('Failed to fetch')) {
        onNotify('error', msg);
        return;
      }
      if (entered !== generatedOtp) {
        onNotify('error', 'Mã xác nhận không đúng. Vui lòng kiểm tra lại email.');
        return;
      }
      onAuthSuccess({ name: regName.trim(), email: regEmail.trim(), isNewUser: true });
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

            {mode === 'login' ? (
              <>
                <div className="mt-6">
                  <h2 className="text-2xl font-bold text-[#0F172A]">Chào mừng trở lại!</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Đăng nhập để tiếp tục quản lý chuyến đi và chi tiêu của bạn.
                  </p>
                </div>

                <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="ban@example.com"
                        className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-[#EC4899] focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">Mật khẩu</label>
                      <button
                        type="button"
                        onClick={() =>
                          onNotify('info', 'Đã gửi hướng dẫn khôi phục mật khẩu tới email của bạn.')
                        }
                        className="text-xs font-semibold text-[#EC4899] hover:underline"
                      >
                        Quên mật khẩu?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-10 text-sm focus:border-[#EC4899] focus:outline-none focus:ring-2 focus:ring-pink-500/20"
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
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#DB2777]"
                  >
                    <span>Đăng nhập</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="bg-white px-3 text-slate-400">Hoặc</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onAuthSuccess({
                        name: 'Nguyễn An',
                        email: 'nguyen.an@example.com',
                        isNewUser: false,
                      })
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <span>Tiếp tục với tài khoản Google</span>
                  </button>

                  <p className="pt-2 text-center text-xs text-slate-500">
                    Chưa có tài khoản?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setRegStep('form');
                      }}
                      className="font-semibold text-[#EC4899] hover:underline"
                    >
                      Đăng ký ngay
                    </button>
                  </p>
                </form>
              </>
            ) : regStep === 'form' ? (
              <>
                <div className="mt-6">
                  <h2 className="text-2xl font-bold text-[#0F172A]">Tạo tài khoản mới</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Nhập thông tin và xác nhận qua mã gửi về email của bạn.
                  </p>
                </div>

                <form onSubmit={handleRegisterFormSubmit} className="mt-6 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Họ và tên
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="VD: Nguyễn Minh Anh"
                        className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-[#EC4899] focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="ban@example.com"
                        className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-[#EC4899] focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Mật khẩu
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Ít nhất 6 ký tự"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#EC4899] focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Xác nhận mật khẩu
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="Nhập lại mật khẩu"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#EC4899] focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded accent-[#EC4899]"
                    />
                    <span>
                      Tôi đồng ý với{' '}
                      <span className="font-semibold text-[#EC4899]">Điều khoản sử dụng</span> và{' '}
                      <span className="font-semibold text-[#EC4899]">Chính sách bảo mật</span>.
                    </span>
                  </label>

                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#DB2777]"
                  >
                    <span>Gửi mã xác nhận qua email</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <p className="pt-2 text-center text-xs text-slate-500">
                    Đã có tài khoản?{' '}
                    <button
                      type="button"
                      onClick={() => setMode('login')}
                      className="font-semibold text-[#EC4899] hover:underline"
                    >
                      Đăng nhập
                    </button>
                  </p>
                </form>
              </>
            ) : (
              /* Step 2: Email Verification OTP */
              <form onSubmit={handleVerifyOtpSubmit} className="mt-6 space-y-5">
                <button
                  type="button"
                  onClick={() => setRegStep('form')}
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

                {/* Demo helper banner (removable when connected to real backend SMTP) */}
                {generatedOtp && (
                  <div className="rounded-xl border border-pink-200 bg-[#FDF2F8] px-3.5 py-2.5 text-center text-xs text-slate-700">
                    Mã xác nhận thử nghiệm (Demo):{' '}
                    <span className="font-mono font-bold tracking-widest text-[#EC4899]">
                      {generatedOtp}
                    </span>
                  </div>
                )}

                {/* 6-digit OTP Boxes */}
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

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#DB2777]"
                >
                  <span>Xác nhận &amp; Tạo tài khoản</span>
                  <ArrowRight className="h-4 w-4" />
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
                      onClick={() => sendOtpToEmail(regEmail.trim(), true)}
                      className="inline-flex items-center gap-1 font-semibold text-[#EC4899] hover:underline"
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
