import React, { useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Compass,
  Heart,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Plus,
  Settings,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { NavTab, NotificationItem, Trip, UserProfile } from '../types/travel';
import { formatDateVN } from '../utils/format';

interface LayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  trips: Trip[];
  activeTrip: Trip | null;
  onSelectActiveTrip: (tripId: string) => void;
  user: UserProfile;
  isAuthenticated: boolean;
  notifications: NotificationItem[];
  onMarkAllNotificationsRead: () => void;
  onOpenInvitePreview: (notif: NotificationItem) => void;
  onGoToAuth: (mode?: 'login' | 'register') => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'trips', label: 'Chuyến đi của tôi', icon: Compass },
  { id: 'itinerary', label: 'Tạo lịch trình AI', icon: Sparkles },
  { id: 'members', label: 'Thành viên', icon: Users },
  { id: 'expenses', label: 'Chi tiêu & quyết toán', icon: Wallet },
  { id: 'favorites', label: 'Địa điểm yêu thích', icon: Heart },
  { id: 'settings', label: 'Cài đặt', icon: Settings },
];

export function Layout({
  activeTab,
  onSelectTab,
  trips,
  activeTrip,
  onSelectActiveTrip,
  user,
  isAuthenticated,
  notifications,
  onMarkAllNotificationsRead,
  onOpenInvitePreview,
  onGoToAuth,
  onLogout,
  children,
}: LayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleNavClick = (id: NavTab) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-slate-200/80 bg-white transition-all duration-200 sticky top-0 h-screen z-30 ${
          collapsed ? 'w-[76px]' : 'w-[260px]'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EC4899] text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight text-[#0F172A]">
                  Smart Travel
                </p>
                <p className="truncate text-[11px] font-medium text-slate-500">
                  Planner AI
                </p>
              </div>
            )}
          </div>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            title={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Prominent Create Trip CTA */}
        <div className="p-3">
          <button
            onClick={() => handleNavClick('create')}
            className={`flex w-full items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#DB2777] ${
              collapsed ? 'px-0' : ''
            }`}
            title="Tạo chuyến đi mới"
          >
            <Plus className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Tạo chuyến đi mới</span>}
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.id || (item.id === 'itinerary' && activeTab === 'create');
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                title={collapsed ? item.label : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#FDF2F8] text-[#EC4899]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${isActive ? 'text-[#EC4899]' : 'text-slate-400'}`} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* User Profile & Auth Switch Footer */}
        <div className="space-y-1.5 border-t border-slate-100 p-3">
          {isAuthenticated ? (
            <>
              <button
                onClick={() => handleNavClick('settings')}
                className={`flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-slate-50 ${
                  collapsed ? 'justify-center' : ''
                }`}
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-pink-50"
                  />
                ) : (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDF2F8] text-sm font-bold text-[#EC4899] ring-2 ring-pink-50">
                    {(user.name || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#0F172A]">{user.name}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                )}
              </button>
              <button
                onClick={onLogout}
                title="Đăng xuất"
                className={`flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 ${
                  collapsed ? 'justify-center px-0' : ''
                }`}
              >
                <LogOut className="h-4 w-4 shrink-0" />
                {!collapsed && <span>Đăng xuất</span>}
              </button>
            </>
          ) : (
            <button
              onClick={() => onGoToAuth('login')}
              title="Đăng nhập / Đăng ký"
              className={`flex w-full items-center gap-2.5 rounded-xl border border-pink-200/80 bg-[#FDF2F8] px-3 py-2.5 text-xs font-semibold text-[#EC4899] transition-colors hover:bg-pink-100/70 ${
                collapsed ? 'justify-center px-0' : ''
              }`}
            >
              <LogIn className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Đăng nhập / Đăng ký</span>}
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EC4899] text-white">
                  <Compass className="h-5 w-5" />
                </div>
                <span className="text-base font-bold text-[#0F172A]">Smart Travel Planner</span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-3">
              <button
                onClick={() => handleNavClick('create')}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-4 py-2.5 text-sm font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                <span>Tạo chuyến đi mới</span>
              </button>
            </div>
            <nav className="flex-1 space-y-1 px-3 py-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-[#FDF2F8] text-[#EC4899]'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-100 p-3">
              {isAuthenticated ? (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Đăng xuất ({user.name})</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onGoToAuth('login');
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-pink-200 bg-[#FDF2F8] px-4 py-2.5 text-sm font-semibold text-[#EC4899]"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Đăng nhập / Đăng ký</span>
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 md:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md md:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 md:hidden"
              aria-label="Mở menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Current Active Trip Indicator */}
            <div className="flex items-center gap-2 rounded-xl border border-pink-200/80 bg-[#FDF2F8] px-3 py-1.5">
              <MapPin className="h-4 w-4 shrink-0 text-[#EC4899]" />
              <span className="hidden text-xs font-medium text-slate-500 sm:inline">
                Chuyến đi hiện tại:
              </span>
              {activeTrip ? (
                <select
                  value={activeTrip.id}
                  onChange={(e) => onSelectActiveTrip(e.target.value)}
                  className="max-w-[180px] truncate bg-transparent text-xs font-semibold text-[#0F172A] focus:outline-none sm:max-w-[260px]"
                >
                  {trips
                    .filter((t) => t.status !== 'Đã lưu trữ')
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({formatDateVN(t.startDate)} – {formatDateVN(t.endDate)})
                      </option>
                    ))}
                </select>
              ) : (
                <span className="text-xs font-semibold text-slate-500">Chưa có chuyến đi</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50"
                aria-label="Thông báo"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl sm:w-96">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h4 className="text-sm font-semibold text-[#0F172A]">Thông báo</h4>
                    <button
                      onClick={onMarkAllNotificationsRead}
                      className="text-xs font-medium text-[#EC4899] hover:underline"
                    >
                      Đánh dấu đã đọc
                    </button>
                  </div>
                  <div className="mt-2 max-h-80 space-y-2 overflow-y-auto">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`rounded-xl p-2.5 transition-colors ${
                          n.unread ? 'bg-[#FDF2F8]' : 'bg-slate-50/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-[#0F172A]">{n.title}</p>
                          <span className="shrink-0 text-[11px] text-slate-400">{n.time}</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{n.description}</p>
                        {n.type === 'invite' && (
                          <button
                            onClick={() => {
                              setNotifOpen(false);
                              onOpenInvitePreview(n);
                            }}
                            className="mt-2 text-xs font-semibold text-[#EC4899] hover:underline"
                          >
                            Xem lời mời →
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Auth Switch Button */}
            <button
              onClick={() => onGoToAuth('login')}
              className="hidden items-center gap-1.5 rounded-xl border border-pink-200 bg-[#FDF2F8] px-3 py-1.5 text-xs font-semibold text-[#EC4899] transition-colors hover:bg-pink-100 sm:inline-flex"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Đăng nhập / Đăng ký</span>
            </button>

            {/* User Avatar */}
            <button
              onClick={() => handleNavClick('settings')}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1 pl-1.5 pr-3 hover:bg-slate-50"
            >
              <img
                src={user.avatar}
                alt={user.name}
                className="h-7 w-7 rounded-full object-cover"
              />
              <span className="hidden text-xs font-semibold text-[#0F172A] sm:inline">
                {user.name}
              </span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white px-2 py-1.5 md:hidden">
        {[
          { id: 'dashboard' as NavTab, label: 'Tổng quan', icon: LayoutDashboard },
          { id: 'trips' as NavTab, label: 'Chuyến đi', icon: Compass },
          { id: 'itinerary' as NavTab, label: 'Lịch trình', icon: Sparkles },
          { id: 'expenses' as NavTab, label: 'Chi tiêu', icon: Wallet },
          { id: 'members' as NavTab, label: 'Thành viên', icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-medium ${
                isActive ? 'text-[#EC4899]' : 'text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
