import { useState } from 'react';
import {
  Archive,
  Calendar,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import type { NavTab, Trip, TripStatus } from '../types/travel';
import { formatDateVN, formatVND } from '../utils/format';

interface SavedTripsPageProps {
  trips: Trip[];
  onOpenTrip: (tripId: string, targetTab: NavTab) => void;
  onCreateNew: () => void;
  onArchiveTrip: (tripId: string) => void;
  onDeleteTrip: (tripId: string) => void;
}

const FILTER_TABS: ('Tất cả' | TripStatus)[] = [
  'Tất cả',
  'Sắp diễn ra',
  'Đang lập kế hoạch',
  'Đã hoàn thành',
  'Đã lưu trữ',
];

export function SavedTripsPage({
  trips,
  onOpenTrip,
  onCreateNew,
  onArchiveTrip,
  onDeleteTrip,
}: SavedTripsPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Tất cả' | TripStatus>('Tất cả');

  const filtered = trips.filter((t) => {
    const matchStatus = statusFilter === 'Tất cả' || t.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.destination.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Chuyến đi của tôi</h1>
          <p className="mt-1 text-sm text-slate-600">
            Quản lý {trips.length} chuyến đi đã lưu, lịch trình, thành viên và ngân sách.
          </p>
        </div>
        <button
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#DB2777]"
        >
          <Plus className="h-4 w-4" />
          <span>Tạo chuyến đi mới</span>
        </button>
      </div>

      {/* Search + Status Tabs */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm chuyến đi theo tên hoặc điểm đến..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-[#EC4899] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                statusFilter === tab
                  ? 'bg-[#EC4899] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Trip Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-[#0F172A]">Không tìm thấy chuyến đi nào</p>
          <p className="mt-1 text-sm text-slate-500">
            Thử thay đổi bộ lọc hoặc tạo một chuyến đi mới với trợ lý AI.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((trip) => (
            <div
              key={trip.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="relative h-44 overflow-hidden">
                <img
                  src={trip.image}
                  alt={trip.title}
                  className="h-full w-full object-cover"
                />
                <span
                  className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${
                    trip.status === 'Sắp diễn ra'
                      ? 'bg-[#EC4899] text-white'
                      : trip.status === 'Đang lập kế hoạch'
                      ? 'bg-amber-500 text-white'
                      : trip.status === 'Đã hoàn thành'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-700 text-white'
                  }`}
                >
                  {trip.status}
                </span>
                <div className="absolute right-3 top-3 flex gap-1.5">
                  <button
                    onClick={() => onArchiveTrip(trip.id)}
                    title="Lưu trữ chuyến đi"
                    className="rounded-lg bg-white/90 p-1.5 text-slate-700 shadow-sm hover:bg-white"
                  >
                    <Archive className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onDeleteTrip(trip.id)}
                    title="Xóa chuyến đi"
                    className="rounded-lg bg-white/90 p-1.5 text-rose-600 shadow-sm hover:bg-white"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-base font-bold text-[#0F172A]">{trip.title}</h3>
                <p className="mt-0.5 text-xs font-medium text-[#EC4899]">{trip.destination}</p>

                <div className="mt-3 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <span>
                      {formatDateVN(trip.startDate)} – {formatDateVN(trip.endDate)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-slate-400" />
                    <span>{trip.members.length} thành viên</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-slate-400" />
                    <span className="font-semibold text-[#0F172A]">
                      {formatVND(trip.totalBudget)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                  <button
                    onClick={() => onOpenTrip(trip.id, 'itinerary')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#EC4899] px-3 py-2 text-xs font-semibold text-white hover:bg-[#DB2777]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Xem chuyến đi</span>
                  </button>
                  <button
                    onClick={() => onOpenTrip(trip.id, 'itinerary')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Sửa lịch trình</span>
                  </button>
                  <button
                    onClick={() => onOpenTrip(trip.id, 'members')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Thành viên</span>
                  </button>
                  <button
                    onClick={() => onOpenTrip(trip.id, 'expenses')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>Xem chi tiêu</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
