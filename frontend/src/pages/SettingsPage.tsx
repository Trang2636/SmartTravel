import { useEffect, useRef, useState } from 'react';
import { Bell, Camera, Lock, LogIn, LogOut, Save, Shield, Trash2 } from 'lucide-react';
import type { UserProfile } from '../types/travel';

interface SettingsPageProps {
  user: UserProfile;
  isAuthenticated: boolean;
  onUpdateUser: (updated: UserProfile) => Promise<void> | void;
  onLogout: () => void;
  onGoToAuth: (mode?: 'login' | 'register') => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

function resizeAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp được chọn không phải hình ảnh hợp lệ.'));
      img.onload = () => {
        const maxSide = 200;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function SettingsPage({
  user,
  isAuthenticated,
  onUpdateUser,
  onLogout,
  onGoToAuth,
  onNotify,
}: SettingsPageProps) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [avatar, setAvatar] = useState(user.avatar);
  const [notifs, setNotifs] = useState(user.notifications);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone);
    setAvatar(user.avatar);
    setNotifs(user.notifications);
  }, [user]);

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Hồ sơ &amp; Cài đặt</h1>
          <p className="mt-1 text-sm text-slate-600">
            Đăng nhập hoặc tạo tài khoản để chỉnh sửa thông tin cá nhân và ảnh đại diện của bạn.
          </p>
        </div>

        <div className="rounded-2xl border border-pink-200/80 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDF2F8] text-[#EC4899]">
            <LogIn className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#0F172A]">
            Bạn đang xem ở chế độ dữ liệu mẫu
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            Hãy đăng nhập hoặc đăng ký tài khoản riêng để lưu chuyến đi, chỉnh sửa hồ sơ và tải ảnh đại diện của bạn.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onGoToAuth('login')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#EC4899] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#DB2777]"
            >
              <LogIn className="h-4 w-4" />
              <span>Đăng nhập / Đăng ký</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onNotify('error', 'Ảnh đại diện không được vượt quá 5 MB.');
      return;
    }
    try {
      const dataUrl = await resizeAvatarToDataUrl(file);
      if (dataUrl.length > 65000) {
        onNotify('error', 'Ảnh sau khi nén vẫn quá lớn, vui lòng chọn ảnh khác.');
        return;
      }
      setAvatar(dataUrl);
      onNotify('info', 'Đã chọn ảnh đại diện mới. Hãy bấm "Lưu thay đổi" để lưu.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Không thể xử lý ảnh.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const errors: Record<string, string> = {};
    const trimmedName = name.trim();
    if (!trimmedName) {
      errors.name = 'Họ và tên không được để trống.';
    } else if (trimmedName.length < 2 || trimmedName.length > 120) {
      errors.name = 'Họ và tên phải từ 2 đến 120 ký tự.';
    }

    const trimmedPhone = phone.trim();
    if (trimmedPhone && !/^[0-9+\-\s()]{6,20}$/.test(trimmedPhone)) {
      errors.phone = 'Số điện thoại không hợp lệ (6–20 ký tự số).';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSaving(true);
    try {
      await onUpdateUser({
        ...user,
        name: trimmedName,
        email: email.trim() || user.email,
        phone: trimmedPhone,
        avatar,
        notifications: notifs,
      });
      onNotify('success', 'Đã lưu thông tin hồ sơ và ảnh đại diện.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Không thể lưu thông tin hồ sơ.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Hồ sơ &amp; Cài đặt</h1>
        <p className="mt-1 text-sm text-slate-600">
          Quản lý thông tin cá nhân, ảnh đại diện, tùy chọn thông báo và thiết lập tài khoản.
        </p>
      </div>

      <form noValidate onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile Information */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#0F172A]">Thông tin cá nhân</h2>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            {avatar ? (
              <img
                src={avatar}
                alt={name || user.name}
                className="h-16 w-16 rounded-full object-cover ring-2 ring-pink-100"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FDF2F8] text-xl font-bold text-[#EC4899] ring-2 ring-pink-100">
                {(name || user.name || 'U').charAt(0).toUpperCase()}
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarSelected}
              className="hidden"
              data-testid="avatar-file-input"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Camera className="h-4 w-4 text-[#EC4899]" />
                <span>Đổi ảnh đại diện</span>
              </button>
              {avatar && (
                <button
                  type="button"
                  onClick={() => setAvatar('')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa ảnh</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 space-y-4 text-sm">
            <div>
              <label htmlFor="profile-name" className="mb-1 block text-xs font-medium text-slate-700">
                Họ và tên
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, name: '' }));
                }}
                className={`w-full rounded-xl border px-3.5 py-2.5 focus:outline-none ${
                  fieldErrors.name ? 'border-rose-400' : 'border-slate-200 focus:border-[#EC4899]'
                }`}
              />
              {fieldErrors.name && (
                <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.name}</p>
              )}
            </div>
            <div>
              <label htmlFor="profile-email" className="mb-1 block text-xs font-medium text-slate-700">
                Email
              </label>
              <input
                id="profile-email"
                type="email"
                value={email}
                disabled
                className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-500"
              />
            </div>
            <div>
              <label htmlFor="profile-phone" className="mb-1 block text-xs font-medium text-slate-700">
                Số điện thoại
              </label>
              <input
                id="profile-phone"
                type="text"
                value={phone}
                placeholder="VD: 0912 345 678"
                onChange={(e) => {
                  setPhone(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, phone: '' }));
                }}
                className={`w-full rounded-xl border px-3.5 py-2.5 focus:outline-none ${
                  fieldErrors.phone ? 'border-rose-400' : 'border-slate-200 focus:border-[#EC4899]'
                }`}
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.phone}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#EC4899] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#DB2777] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
            </button>
          </div>
        </div>

        {/* Notifications + Account Settings */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#EC4899]" />
              <h2 className="text-base font-bold text-[#0F172A]">Tùy chọn thông báo</h2>
            </div>

            <div className="mt-4 space-y-4">
              {[
                {
                  key: 'emailInvites' as const,
                  title: 'Thông báo lời mời chuyến đi qua email',
                  desc: 'Nhận email khi có bạn bè mời bạn tham gia chuyến đi mới.',
                },
                {
                  key: 'itineraryReminders' as const,
                  title: 'Nhắc nhở lịch trình sắp tới',
                  desc: 'Nhắc trước giờ khởi hành và các hoạt động trong ngày.',
                },
                {
                  key: 'expenseUpdates' as const,
                  title: 'Cập nhật chi tiêu & quyết toán công nợ',
                  desc: 'Thông báo khi thành viên thêm khoản chi hoặc xác nhận thanh toán.',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-100 p-3.5 hover:bg-slate-50/70"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{item.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifs[item.key]}
                    onChange={(e) =>
                      setNotifs((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="mt-1 h-4 w-4 shrink-0 accent-[#EC4899]"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#EC4899]" />
              <h2 className="text-base font-bold text-[#0F172A]">Cài đặt tài khoản</h2>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-slate-600">Ngôn ngữ</span>
                <span className="font-semibold text-[#0F172A]">{user.language}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-slate-600">Tiền tệ mặc định</span>
                <span className="font-semibold text-[#0F172A]">{user.currency}</span>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNotify('info', 'Đã gửi liên kết đổi mật khẩu tới email của bạn.')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Đổi mật khẩu</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
