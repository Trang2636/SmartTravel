import { useState } from 'react';
import {
  BedDouble,
  Calendar,
  Car,
  Check,
  Compass,
  Landmark,
  Loader2,
  MapPin,
  Palmtree,
  ShoppingBag,
  Sparkles,
  Ticket,
  Trees,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react';
import type { Activity, BudgetBreakdown, Trip } from '../types/travel';
import { formatDateVN, formatVND } from '../utils/format';

interface CreateTripPageProps {
  initialDestination?: string;
  initialBudget?: number;
  currentUser?: { name: string; email: string; avatar: string };
  onCreateTrip: (trip: Trip) => void;
}

const PREFERENCE_OPTIONS = [
  { id: 'Du lịch khám phá', label: 'Du lịch khám phá', icon: Compass, desc: 'Trải nghiệm mới mẻ, cung đường đẹp' },
  { id: 'Ẩm thực', label: 'Ẩm thực', icon: Utensils, desc: 'Đặc sản địa phương & quán ngon' },
  { id: 'Thiên nhiên', label: 'Thiên nhiên', icon: Trees, desc: 'Rừng thông, biển đảo, săn mây' },
  { id: 'Nghỉ dưỡng', label: 'Nghỉ dưỡng', icon: Palmtree, desc: 'Thư giãn, resort & spa' },
  { id: 'Mua sắm', label: 'Mua sắm', icon: ShoppingBag, desc: 'Chợ đêm, đặc sản & quà tặng' },
  { id: 'Văn hóa và lịch sử', label: 'Văn hóa và lịch sử', icon: Landmark, desc: 'Di tích, bảo tàng, phố cổ' },
];

const STEPS = [
  { num: 1, label: 'Thông tin cơ bản' },
  { num: 2, label: 'Ngân sách' },
  { num: 3, label: 'Sở thích du lịch' },
  { num: 4, label: 'Xem lại & Tạo lịch trình' },
];

function resolveDestinationCenter(destination: string): { lng: number; lat: number } {
  const d = destination.toLowerCase();
  if (d.includes('phú quốc') || d.includes('phu quoc')) return { lng: 103.984, lat: 10.2899 };
  if (d.includes('hội an') || d.includes('hoi an')) return { lng: 108.338, lat: 15.8801 };
  if (d.includes('đà nẵng') || d.includes('da nang')) return { lng: 108.2022, lat: 16.0544 };
  if (d.includes('ninh bình') || d.includes('ninh binh')) return { lng: 105.9745, lat: 20.2506 };
  if (d.includes('sa pa') || d.includes('sapa')) return { lng: 103.8438, lat: 22.3364 };
  if (d.includes('nha trang')) return { lng: 109.1967, lat: 12.2388 };
  if (d.includes('hà nội') || d.includes('ha noi')) return { lng: 105.8342, lat: 21.0278 };
  if (d.includes('hồ chí minh') || d.includes('ho chi minh') || d.includes('sài gòn') || d.includes('sai gon')) {
    return { lng: 106.6297, lat: 10.8231 };
  }
  if (d.includes('huế') || d.includes('hue')) return { lng: 107.5909, lat: 16.4637 };
  if (d.includes('vũng tàu') || d.includes('vung tau')) return { lng: 107.0843, lat: 10.346 };
  if (d.includes('hạ long') || d.includes('ha long') || d.includes('quảng ninh')) return { lng: 107.0734, lat: 20.9599 };
  if (d.includes('quy nhơn') || d.includes('quy nhon')) return { lng: 109.2197, lat: 13.783 };
  if (d.includes('cần thơ') || d.includes('can tho')) return { lng: 105.7469, lat: 10.0452 };
  if (d.includes('phan thiết') || d.includes('mũi né') || d.includes('mui ne')) return { lng: 108.2872, lat: 10.9333 };
  return { lng: 108.441, lat: 11.941 };
}

function getIsoDateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + daysFromToday);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function CreateTripPage({
  initialDestination = '',
  initialBudget,
  currentUser,
  onCreateTrip,
}: CreateTripPageProps) {
  const [step, setStep] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Step 1
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState(initialDestination);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [memberCountInput, setMemberCountInput] = useState('');

  // Step 2
  const [totalBudgetInput, setTotalBudgetInput] = useState(
    initialBudget && initialBudget > 0 ? String(initialBudget) : ''
  );
  const [breakdown, setBreakdown] = useState<BudgetBreakdown>(() => {
    const base = initialBudget && initialBudget > 0 ? initialBudget : 0;
    return {
      accommodation: Math.round(base * 0.35),
      food: Math.round(base * 0.28),
      transport: Math.round(base * 0.22),
      activities: Math.round(base * 0.15),
    };
  });

  // Step 3
  const [preferences, setPreferences] = useState<string[]>([]);

  const parsedMemberCount = memberCountInput.trim() === '' ? NaN : Number(memberCountInput);
  const memberCount = Number.isFinite(parsedMemberCount) ? parsedMemberCount : 0;
  const parsedTotalBudget = totalBudgetInput.trim() === '' ? NaN : Number(totalBudgetInput);
  const totalBudget = Number.isFinite(parsedTotalBudget) ? parsedTotalBudget : 0;

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const collectErrors = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    const trimmedTitle = title.trim();
    const trimmedDest = destination.trim();
    const today = getIsoDateOffset(0);

    if (!trimmedTitle) {
      errors.title = 'Tên chuyến đi không được để trống.';
    } else if (trimmedTitle.length < 2 || trimmedTitle.length > 180) {
      errors.title = 'Tên chuyến đi phải từ 2 đến 180 ký tự.';
    }

    if (!trimmedDest) {
      errors.destination = 'Điểm đến không được để trống.';
    } else if (trimmedDest.length < 2 || trimmedDest.length > 180) {
      errors.destination = 'Điểm đến phải từ 2 đến 180 ký tự.';
    }

    if (!startDate) {
      errors.startDate = 'Vui lòng chọn ngày khởi hành.';
    } else if (startDate < today) {
      errors.startDate = 'Ngày khởi hành phải từ hôm nay trở đi.';
    }

    if (!endDate) {
      errors.endDate = 'Vui lòng chọn ngày kết thúc.';
    } else if (startDate && endDate < startDate) {
      errors.endDate = 'Ngày kết thúc không được trước ngày khởi hành.';
    } else if (startDate && endDate >= startDate) {
      const startMs = new Date(`${startDate}T00:00:00`).getTime();
      const endMs = new Date(`${endDate}T00:00:00`).getTime();
      const days = Math.round((endMs - startMs) / 86400000) + 1;
      if (days > 60) {
        errors.endDate = 'Thời lượng chuyến đi tối đa là 60 ngày.';
      }
    }

    if (memberCountInput.trim() === '') {
      errors.memberCount = 'Vui lòng nhập số lượng thành viên.';
    } else if (!Number.isInteger(parsedMemberCount) || parsedMemberCount < 1 || parsedMemberCount > 50) {
      errors.memberCount = 'Số lượng thành viên phải từ 1 đến 50.';
    }

    if (totalBudgetInput.trim() === '') {
      errors.totalBudget = 'Vui lòng nhập tổng ngân sách.';
    } else if (!Number.isFinite(parsedTotalBudget) || parsedTotalBudget < 100000 || parsedTotalBudget > 100000000000) {
      errors.totalBudget = 'Tổng ngân sách phải từ 100.000 ₫ đến 100 tỷ VND.';
    }

    const allocatedTotal =
      breakdown.accommodation + breakdown.food + breakdown.transport + breakdown.activities;
    if (Number.isFinite(parsedTotalBudget) && parsedTotalBudget >= 100000 && allocatedTotal > parsedTotalBudget) {
      errors.breakdown = `Tổng phân bổ (${formatVND(allocatedTotal)}) không được vượt quá tổng ngân sách (${formatVND(parsedTotalBudget)}).`;
    }

    if (preferences.length === 0) {
      errors.preferences = 'Vui lòng chọn ít nhất một sở thích du lịch.';
    }

    return errors;
  };

  const validateStep = (targetStep: number): boolean => {
    const allErrors = collectErrors();
    const stepKeys: Record<number, string[]> = {
      1: ['title', 'destination', 'startDate', 'endDate', 'memberCount'],
      2: ['totalBudget', 'breakdown'],
      3: ['preferences'],
    };
    const keys = stepKeys[targetStep] ?? [];
    const scopedErrors: Record<string, string> = {};
    keys.forEach((k) => {
      if (allErrors[k]) scopedErrors[k] = allErrors[k];
    });
    setFieldErrors(scopedErrors);
    return Object.keys(scopedErrors).length === 0;
  };

  const validateTripInputs = (): boolean => {
    const errors = collectErrors();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      if (errors.title || errors.destination || errors.startDate || errors.endDate || errors.memberCount) {
        setStep(1);
      } else if (errors.totalBudget || errors.breakdown) {
        setStep(2);
      } else if (errors.preferences) {
        setStep(3);
      }
      return false;
    }
    return true;
  };

  const budgetPerPerson =
    memberCount > 0 ? Math.round(totalBudget / memberCount) : 0;

  const togglePreference = (pref: string) => {
    clearFieldError('preferences');
    setPreferences((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]
    );
  };

  const handleTotalBudgetChange = (raw: string) => {
    clearFieldError('totalBudget');
    clearFieldError('breakdown');
    setTotalBudgetInput(raw);
    const val = raw.trim() === '' ? 0 : Number(raw);
    if (Number.isFinite(val) && val > 0) {
      setBreakdown({
        accommodation: Math.round(val * 0.35),
        food: Math.round(val * 0.28),
        transport: Math.round(val * 0.22),
        activities: Math.round(val * 0.15),
      });
    } else {
      setBreakdown({
        accommodation: 0,
        food: 0,
        transport: 0,
        activities: 0,
      });
    }
  };

  const handleGenerateAI = () => {
    if (isGenerating) return;
    if (!validateTripInputs()) return;
    setIsGenerating(true);
    const center = resolveDestinationCenter(destination);
    setTimeout(() => {
      const sampleActivities: Activity[] = [
        {
          id: `act-${Date.now()}-1`,
          day: 1,
          time: '08:30 - 10:30',
          title: `Check-in trung tâm ${destination.split(',')[0]}`,
          description: `Khởi hành khám phá điểm nhấn đầu tiên phù hợp sở thích ${preferences.slice(0, 2).join(', ')}.`,
          cost: Math.round(budgetPerPerson * 0.08),
          travelDuration: '15 phút di chuyển',
          category: 'Tham quan',
          lng: center.lng + 0.006,
          lat: center.lat + 0.004,
          address: destination,
        },
        {
          id: `act-${Date.now()}-2`,
          day: 1,
          time: '12:00 - 13:30',
          title: `Thưởng thức đặc sản địa phương tại ${destination.split(',')[0]}`,
          description: 'Quán ăn được đánh giá cao, phù hợp nhóm bạn và ngân sách.',
          cost: Math.round(budgetPerPerson * 0.12),
          travelDuration: '10 phút di chuyển',
          category: 'Ẩm thực',
          lng: center.lng - 0.005,
          lat: center.lat - 0.003,
          address: `Trung tâm ${destination}`,
        },
        {
          id: `act-${Date.now()}-3`,
          day: 2,
          time: '09:00 - 11:30',
          title: 'Trải nghiệm thiên nhiên & cảnh đẹp nổi bật',
          description: 'Hoạt động ngoài trời thư giãn, chụp ảnh lưu niệm cùng cả nhóm.',
          cost: Math.round(budgetPerPerson * 0.15),
          travelDuration: '25 phút di chuyển',
          category: 'Tham quan',
          lng: center.lng + 0.009,
          lat: center.lat + 0.006,
          address: destination,
        },
      ];

      const newTrip: Trip = {
        id: `trip-${Date.now()}`,
        title: title.trim() || `Chuyến đi ${destination}`,
        destination,
        startDate,
        endDate,
        image: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=900&q=80',
        status: 'Đang lập kế hoạch',
        totalBudget,
        preferences: preferences,
        budgetBreakdown: breakdown,
        members: currentUser?.email
          ? [
              {
                id: 'owner',
                name: currentUser.name || currentUser.email,
                email: currentUser.email,
                avatar: currentUser.avatar || '',
                role: 'Chủ chuyến đi',
                status: 'Đã tham gia',
              },
            ]
          : [],
        activities: sampleActivities,
        centerLng: center.lng,
        centerLat: center.lat,
      };

      setIsGenerating(false);
      onCreateTrip(newTrip);
    }, 900);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Tạo chuyến đi mới</h1>
        <p className="mt-1 text-sm text-slate-600">
          Điền thông tin cơ bản, ngân sách và sở thích để AI xây dựng lịch trình cá nhân hóa.
        </p>
      </div>

      {/* 4-Step Horizontal Stepper */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STEPS.map((s) => {
            const isCurrent = step === s.num;
            const isDone = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  if (s.num <= step || validateStep(step)) {
                    setStep(s.num);
                  }
                }}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                  isCurrent
                    ? 'border-[#EC4899] bg-[#FDF2F8]'
                    : isDone
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isCurrent
                      ? 'bg-[#EC4899] text-white'
                      : isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {isDone ? <Check className="h-4 w-4" /> : s.num}
                </span>
                <span
                  className={`text-xs font-semibold sm:text-sm ${
                    isCurrent ? 'text-[#EC4899]' : 'text-[#0F172A]'
                  }`}
                >
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Form Area */}
        <div className="space-y-6 lg:col-span-2">
          {step === 1 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#0F172A]">Bước 1: Thông tin cơ bản</h2>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="trip-title" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Tên chuyến đi
                  </label>
                  <input
                    id="trip-title"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      clearFieldError('title');
                    }}
                    placeholder="VD: Khám phá Đà Lạt mùa hè"
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                      fieldErrors.title
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-200 focus:border-[#EC4899] focus:ring-pink-500/20'
                    }`}
                  />
                  {fieldErrors.title && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.title}</p>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="trip-destination" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Điểm đến
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="trip-destination"
                      type="text"
                      value={destination}
                      onChange={(e) => {
                        setDestination(e.target.value);
                        clearFieldError('destination');
                      }}
                      placeholder="VD: Đà Lạt, Lâm Đồng"
                      className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 ${
                        fieldErrors.destination
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                          : 'border-slate-200 focus:border-[#EC4899] focus:ring-pink-500/20'
                      }`}
                    />
                  </div>
                  {fieldErrors.destination && (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      {fieldErrors.destination}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="trip-start-date" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Ngày khởi hành
                  </label>
                  <input
                    id="trip-start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      clearFieldError('startDate');
                      clearFieldError('endDate');
                    }}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#EC4899] focus:outline-none"
                  />
                  {fieldErrors.startDate && (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      {fieldErrors.startDate}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="trip-end-date" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Ngày kết thúc
                  </label>
                  <input
                    id="trip-end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      clearFieldError('endDate');
                    }}
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm focus:outline-none ${
                      fieldErrors.endDate ? 'border-rose-400' : 'border-slate-200 focus:border-[#EC4899]'
                    }`}
                  />
                  {fieldErrors.endDate && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.endDate}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="trip-member-count" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Số lượng thành viên
                  </label>
                  <div className="relative">
                    <Users className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="trip-member-count"
                      type="number"
                      min={1}
                      max={50}
                      placeholder="VD: 3"
                      value={memberCountInput}
                      onChange={(e) => {
                        setMemberCountInput(e.target.value);
                        clearFieldError('memberCount');
                      }}
                      className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm focus:outline-none ${
                        fieldErrors.memberCount
                          ? 'border-rose-400'
                          : 'border-slate-200 focus:border-[#EC4899]'
                      }`}
                    />
                  </div>
                  {fieldErrors.memberCount && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.memberCount}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#0F172A]">Bước 2: Ngân sách dự kiến</h2>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="trip-total-budget" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Tổng ngân sách
                  </label>
                  <input
                    id="trip-total-budget"
                    type="number"
                    min={100000}
                    step={500000}
                    placeholder="VD: 15000000"
                    value={totalBudgetInput}
                    onChange={(e) => handleTotalBudgetChange(e.target.value)}
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm font-semibold focus:outline-none ${
                      fieldErrors.totalBudget
                        ? 'border-rose-400'
                        : 'border-slate-200 focus:border-[#EC4899]'
                    }`}
                  />
                  {fieldErrors.totalBudget && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.totalBudget}</p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Tiền tệ
                  </label>
                  <input
                    type="text"
                    value="VND (₫)"
                    disabled
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-600"
                  />
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-[#FDF2F8] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">
                    Ngân sách trung bình mỗi người ({memberCount} thành viên)
                  </span>
                  <span className="text-lg font-bold text-[#EC4899]">
                    {formatVND(budgetPerPerson)}
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <h3 className="text-sm font-semibold text-[#0F172A]">Phân bổ ngân sách</h3>
                {[
                  { key: 'accommodation' as const, label: 'Lưu trú (Khách sạn / Homestay)', icon: BedDouble },
                  { key: 'food' as const, label: 'Ẩm thực & Nhà hàng', icon: Utensils },
                  { key: 'transport' as const, label: 'Di chuyển & Vé xe/máy bay', icon: Car },
                  { key: 'activities' as const, label: 'Vé tham quan & Hoạt động', icon: Ticket },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.key} className="rounded-xl border border-slate-200/80 p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                          <Icon className="h-4 w-4 text-[#EC4899]" />
                          {item.label}
                        </span>
                        <span className="text-sm font-bold text-[#0F172A]">
                          {formatVND(breakdown[item.key])}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, totalBudget)}
                        step={100000}
                        value={breakdown[item.key]}
                        onChange={(e) => {
                          clearFieldError('breakdown');
                          setBreakdown((prev) => ({
                            ...prev,
                            [item.key]: Number(e.target.value),
                          }));
                        }}
                        className="mt-2 w-full accent-[#EC4899]"
                      />
                    </div>
                  );
                })}
                {fieldErrors.breakdown && (
                  <p className="text-xs font-medium text-rose-600">{fieldErrors.breakdown}</p>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#0F172A]">Bước 3: Sở thích du lịch</h2>
              <p className="mt-1 text-sm text-slate-500">
                Chọn một hoặc nhiều phong cách bạn muốn ưu tiên trong lịch trình.
              </p>
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {PREFERENCE_OPTIONS.map((pref) => {
                  const Icon = pref.icon;
                  const selected = preferences.includes(pref.id);
                  return (
                    <button
                      key={pref.id}
                      type="button"
                      onClick={() => togglePreference(pref.id)}
                      className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                        selected
                          ? 'border-[#EC4899] bg-[#FDF2F8] shadow-sm'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          selected ? 'bg-[#EC4899] text-white' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-[#0F172A]">{pref.label}</span>
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                              selected
                                ? 'border-[#EC4899] bg-[#EC4899] text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {selected && <Check className="h-3.5 w-3.5" />}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">{pref.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
              {fieldErrors.preferences && (
                <p className="mt-3 text-xs font-medium text-rose-600">{fieldErrors.preferences}</p>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Bước 4: Xem lại thông tin &amp; Tạo lịch trình
              </h2>
              <div className="mt-4 space-y-4 text-sm">
                <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                  <div>
                    <span className="text-xs text-slate-500">Tên chuyến đi</span>
                    <p className="font-semibold text-[#0F172A]">{title}</p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Điểm đến</span>
                    <p className="font-semibold text-[#0F172A]">{destination}</p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Thời gian</span>
                    <p className="font-semibold text-[#0F172A]">
                      {formatDateVN(startDate)} – {formatDateVN(endDate)}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Thành viên &amp; Ngân sách</span>
                    <p className="font-semibold text-[#EC4899]">
                      {memberCount} người • {formatVND(totalBudget)}
                    </p>
                  </div>
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500">Sở thích đã chọn</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {preferences.map((p) => (
                      <span
                        key={p}
                        className="rounded-full bg-[#FDF2F8] px-3 py-1 text-xs font-semibold text-[#EC4899]"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Stepper Navigation Buttons */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Quay lại
            </button>
            {step < 4 ? (
              <button
                type="button"
                onClick={() => {
                  if (validateStep(step)) {
                    setStep((s) => Math.min(4, s + 1));
                  }
                }}
                className="rounded-xl bg-[#EC4899] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#DB2777]"
              >
                Tiếp tục
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGenerateAI}
                disabled={isGenerating}
                className="inline-flex items-center gap-2 rounded-xl bg-[#EC4899] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#DB2777] disabled:opacity-60"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang tạo lịch trình AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Tạo lịch trình bằng AI</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Right Sticky Summary */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-[#0F172A]">Tóm tắt chuyến đi</h3>
            <div className="mt-4 space-y-3 border-b border-slate-100 pb-4 text-sm">
              <div className="flex items-start justify-between gap-2">
                <span className="text-slate-500">Chuyến đi</span>
                <span className="text-right font-semibold text-[#0F172A]">{title || '—'}</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <MapPin className="h-3.5 w-3.5" /> Điểm đến
                </span>
                <span className="text-right font-semibold text-[#0F172A]">{destination}</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> Thời gian
                </span>
                <span className="text-right font-medium text-slate-700">
                  {formatDateVN(startDate)} – {formatDateVN(endDate)}
                </span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Users className="h-3.5 w-3.5" /> Thành viên
                </span>
                <span className="font-semibold text-[#0F172A]">{memberCount} người</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Wallet className="h-3.5 w-3.5" /> Tổng ngân sách
                </span>
                <span className="font-bold text-[#EC4899]">{formatVND(totalBudget)}</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-slate-500">Mỗi người</span>
                <span className="font-semibold text-[#0F172A]">{formatVND(budgetPerPerson)}</span>
              </div>
            </div>

            <div className="mt-4">
              <p className="text-xs font-medium text-slate-500">Sở thích ưu tiên</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {preferences.map((p) => (
                  <span
                    key={p}
                    className="rounded-lg bg-[#FDF2F8] px-2.5 py-1 text-xs font-medium text-[#EC4899]"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerateAI}
              disabled={isGenerating}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#DB2777] disabled:opacity-60"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang tạo lịch trình AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Tạo lịch trình bằng AI</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
