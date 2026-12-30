import {
  ArrowRight,
  Bell,
  Calendar,
  Clock,
  Compass,
  MapPin,
  Plus,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { RECOMMENDED_DESTINATIONS } from '../data/mockData';
import type { NavTab, NotificationItem, Trip, UserProfile } from '../types/travel';
import { formatDateVN, formatVND } from '../utils/format';

interface DashboardPageProps {
  user: UserProfile;
  isAuthenticated: boolean;
  trips: Trip[];
  notifications: NotificationItem[];
  onNavigate: (tab: NavTab) => void;
  onOpenTrip: (tripId: string, targetTab?: NavTab) => void;
  onOpenInvitePreview: (notif: NotificationItem) => void;
  onStartQuickTrip: (destination: string, budget: number) => void;
}

export function DashboardPage({
  user,
  isAuthenticated,
  trips,
  notifications,
  onNavigate,
  onOpenTrip,
  onOpenInvitePreview,
  onStartQuickTrip,
}: DashboardPageProps) {
  const activeTrips = trips.filter((t) => t.status !== 'Đã lưu trữ');
  const upcomingTrips = activeTrips.filter(
    (t) => t.status === 'Sắp diễn ra' || t.status === 'Đang lập kế hoạch'
  );
  const totalBudget = activeTrips.reduce((sum, t) => sum + t.totalBudget, 0);
  const nextTrip = upcomingTrips[0] || activeTrips[0];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF2F8] px-3 py-1 text-xs font-semibold text-[#EC4899]">
            <Sparkles className="h-3.5 w-3.5" />
            Smart Travel Planner
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            {isAuthenticated && user.name
              ? `Chào mừng bạn trở lại, ${user.name}!`
              : 'Chào mừng bạn trở lại!'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Lập kế hoạch thông minh, đi cùng nhau và kiểm soát chi tiêu minh bạch.
          </p>
        </div>
        <button
          onClick={() => onNavigate('create')}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#DB2777]"
        >
          <Plus className="h-4 w-4" />
          <span>Tạo lịch trình mới</span>
        </button>
      </div>

      {/* 3 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Tổng số chuyến đi</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF2F8] text-[#EC4899]">
              <Compass className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#0F172A]">{trips.length} chuyến đi</p>
          <p className="mt-1 text-xs text-slate-500">
            {upcomingTrips.length} chuyến đi sắp tới &amp; đang lập kế hoạch
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Tổng ngân sách dự kiến</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#0F172A]">{formatVND(totalBudget)}</p>
          <p className="mt-1 text-xs text-slate-500">Tính trên các chuyến đi đang hoạt động</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Đếm ngược chuyến đi sắp tới</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#0F172A]">Còn 14 ngày</p>
          <p className="mt-1 truncate text-xs font-medium text-[#EC4899]">
            {nextTrip ? `${nextTrip.destination} • ${formatDateVN(nextTrip.startDate)}` : 'Chưa có chuyến đi'}
          </p>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Upcoming & Recently Viewed Trips */}
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0F172A]">
              Chuyến đi sắp tới &amp; Đã xem gần đây
            </h2>
            <button
              onClick={() => onNavigate('trips')}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#EC4899] hover:underline"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {activeTrips.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <p className="text-base font-semibold text-[#0F172A]">
                  Bạn chưa có chuyến đi nào
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Hãy nhấn &quot;Tạo lịch trình mới&quot; hoặc chọn một điểm đến gợi ý bên dưới để bắt đầu.
                </p>
              </div>
            ) : (
              activeTrips.slice(0, 4).map((trip) => {
              const spent = trip.activities.reduce((s, a) => s + a.cost, 0);
              const pct = Math.min(100, Math.round((spent / Math.max(1, trip.totalBudget)) * 100));
              return (
                <div
                  key={trip.id}
                  onClick={() => onOpenTrip(trip.id, 'itinerary')}
                  className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="relative h-40 overflow-hidden">
                    <img
                      src={trip.image}
                      alt={trip.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span
                      className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${
                        trip.status === 'Sắp diễn ra'
                          ? 'bg-[#EC4899] text-white'
                          : trip.status === 'Đang lập kế hoạch'
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-800/80 text-white'
                      }`}
                    >
                      {trip.status}
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="truncate text-base font-bold text-[#0F172A]">{trip.title}</h3>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDateVN(trip.startDate)} – {formatDateVN(trip.endDate)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {trip.members.length} thành viên
                      </span>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">Ngân sách dự kiến</span>
                        <span className="font-semibold text-[#0F172A]">
                          {formatVND(trip.totalBudget)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#EC4899]"
                          style={{ width: `${Math.max(12, pct)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
            )}
          </div>
        </div>

        {/* Notifications & Invitations */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0F172A]">Thông báo &amp; Lời mời</h2>
            <Bell className="h-4 w-4 text-slate-400" />
          </div>
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            {notifications.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                Chưa có thông báo hoặc lời mời mới.
              </p>
            ) : (
              notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-3.5 ${
                  n.unread ? 'border-pink-200 bg-[#FDF2F8]/70' : 'border-slate-100 bg-slate-50/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-[#0F172A]">{n.title}</p>
                  <span className="shrink-0 text-[11px] text-slate-400">{n.time}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{n.description}</p>
                {n.type === 'invite' && (
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => onOpenInvitePreview(n)}
                      className="rounded-lg bg-[#EC4899] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#DB2777]"
                    >
                      Xem &amp; phản hồi
                    </button>
                  </div>
                )}
              </div>
            ))
            )}
          </div>
        </div>
      </div>

      {/* Destination Recommendations */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">Gợi ý điểm đến dành cho bạn</h2>
            <p className="text-xs text-slate-500">
              Chọn nhanh điểm đến để AI gợi ý lịch trình tối ưu theo ngân sách
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {RECOMMENDED_DESTINATIONS.map((dest) => (
            <div
              key={dest.id}
              onClick={() => onStartQuickTrip(`${dest.name}, ${dest.region}`, dest.estimatedCost)}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-36 overflow-hidden">
                <img
                  src={dest.image}
                  alt={dest.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute bottom-2.5 left-2.5 rounded-lg bg-slate-900/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                  {dest.tag}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-[#0F172A]">{dest.name}</h3>
                  <span className="text-xs font-medium text-slate-500">{dest.duration}</span>
                </div>
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-[#EC4899]" />
                  {dest.region}
                </p>
                <p className="mt-3 text-sm font-bold text-[#EC4899]">
                  Từ {formatVND(dest.estimatedCost)}
                  <span className="text-xs font-normal text-slate-500">/người</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
