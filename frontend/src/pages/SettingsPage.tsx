import { useState } from 'react';
import { Bell, Camera, Lock, LogOut, Save, Shield } from 'lucide-react';
import type { UserProfile } from '../types/travel';

interface SettingsPageProps {
  user: UserProfile;
  onUpdateUser: (updated: UserProfile) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function SettingsPage({ user, onUpdateUser, onLogout, onNotify }: SettingsPageProps) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [notifs, setNotifs] = useState(user.notifications);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser({
      ...user,
      name: name.trim() || user.name,
      email: email.trim() || user.email,
      phone: phone.trim(),
      notifications: notifs,
    });
    onNotify('success', 'Đã lưu thông tin hồ sơ và tùy chọn thông báo.');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Hồ sơ &amp; Cài đặt</h1>
        <p className="mt-1 text-sm text-slate-600">
          Quản lý thông tin cá nhân, tùy chọn thông báo và thiết lập tài khoản.
        </p>
      </div>

      <form onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile Information */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#0F172A]">Thông tin cá nhân</h2>

          <div className="mt-4 flex items-center gap-4">
            <img
              src={user.avatar}
              alt={user.name}
              className="h-16 w-16 rounded-full object-cover ring-2 ring-pink-100"
            />
            <button
              type="button"
              onClick={() => onNotify('info', 'Tính năng tải ảnh đại diện mới sẵn sàng khi kết nối API.')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Camera className="h-4 w-4 text-[#EC4899]" />
              <span>Đổi ảnh đại diện</span>
            </button>
          </div>

          <div className="mt-5 space-y-4 text-sm">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Họ và tên</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 focus:border-[#EC4899] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 focus:border-[#EC4899] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Số điện thoại</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 focus:border-[#EC4899] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#EC4899] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#DB2777]"
            >
              <Save className="h-4 w-4" />
              <span>Lưu thay đổi</span>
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
