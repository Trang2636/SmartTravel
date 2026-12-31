import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bot,
  Calendar,
  Check,
  Clock,
  Loader2,
  Map as MapIcon,
  MapPin,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ItineraryMap } from '../components/ItineraryMap';
import { proposeAiEditApi, saveItineraryApi } from '../services/itineraryService';
import type { Activity, Trip } from '../types/travel';
import { formatDateVN, formatVND } from '../utils/format';

interface ItineraryPageProps {
  trip: Trip;
  onUpdateTrip: (updated: Trip) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  proposal?: {
    summary: string;
    budgetDelta: number;
    previewTitle: string;
    apply: (current: Trip) => Trip;
    status: 'pending' | 'accepted' | 'rejected';
  };
}

const SUGGESTED_PROMPTS = [
  'Thay nhà hàng buổi trưa ngày thứ hai bằng một nhà hàng địa phương.',
  'Giảm ngân sách chuyến đi xuống còn 5 triệu đồng.',
  'Thêm một địa điểm tham quan vào ngày cuối.',
  'Sắp xếp lại lịch trình để tránh di chuyển quá nhiều.',
  'Tôi muốn dành nhiều thời gian hơn cho hoạt động ngoài trời.',
];

export function ItineraryPage({ trip, onUpdateTrip, onNotify }: ItineraryPageProps) {
  const days = useMemo(() => {
    const maxDay = Math.max(4, ...trip.activities.map((a) => a.day));
    return Array.from({ length: maxDay }, (_, i) => i + 1);
  }, [trip.activities]);

  const [selectedDay, setSelectedDay] = useState(1);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(
    trip.activities[0]?.id ?? null
  );
  const [rightPanel, setRightPanel] = useState<'map' | 'ai'>('map');

  // Activity Modal state
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formTime, setFormTime] = useState('09:00 - 11:00');
  const [formDesc, setFormDesc] = useState('');
  const [formCost, setFormCost] = useState(0);
  const [formDuration, setFormDuration] = useState('15 phút di chuyển');
  const [formAddress, setFormAddress] = useState('');

  // AI Assistant state
  const [chatInput, setChatInput] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-ai',
      sender: 'ai',
      text: `Xin chào! Tôi là Trợ lý AI Lịch trình. Hãy nhập yêu cầu bằng tiếng Việt để tôi điều chỉnh lịch trình "${trip.title}" hoặc ngân sách giúp bạn.`,
    },
  ]);

  const dayActivities = trip.activities.filter((a) => a.day === selectedDay);
  const totalEstimatedCost = trip.activities.reduce((sum, a) => sum + a.cost, 0);
  const remainingBudget = trip.totalBudget - totalEstimatedCost;
  const budgetPct = Math.min(
    100,
    Math.round((totalEstimatedCost / Math.max(1, trip.totalBudget)) * 100)
  );

  const openAddModal = () => {
    setEditingActivity(null);
    setFormTitle('');
    setFormTime('14:00 - 16:00');
    setFormDesc('');
    setFormCost(150000);
    setFormDuration('15 phút di chuyển');
    setFormAddress(trip.destination);
    setIsModalOpen(true);
  };

  const openEditModal = (act: Activity) => {
    setEditingActivity(act);
    setFormTitle(act.title);
    setFormTime(act.time);
    setFormDesc(act.description);
    setFormCost(act.cost);
    setFormDuration(act.travelDuration || '');
    setFormAddress(act.address);
    setIsModalOpen(true);
  };

  const persistActivities = async (nextActivities: Activity[]) => {
    const updated = { ...trip, activities: nextActivities };
    onUpdateTrip(updated);
    try {
      await saveItineraryApi(trip.id, trip.totalBudget, nextActivities);
    } catch {
      // Keep local update if backend is offline
    }
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    if (editingActivity) {
      const updatedActivities = trip.activities.map((a) =>
        a.id === editingActivity.id
          ? {
              ...a,
              title: formTitle.trim(),
              time: formTime,
              description: formDesc,
              cost: Number(formCost) || 0,
              travelDuration: formDuration,
              address: formAddress || trip.destination,
            }
          : a
      );
      await persistActivities(updatedActivities);
      onNotify('success', 'Đã cập nhật và lưu hoạt động trong lịch trình.');
    } else {
      const newAct: Activity = {
        id: `act-${Date.now()}`,
        day: selectedDay,
        time: formTime,
        title: formTitle.trim(),
        description: formDesc || 'Hoạt động mới được thêm vào lịch trình.',
        cost: Number(formCost) || 0,
        travelDuration: formDuration,
        category: 'Tham quan',
        lng: trip.centerLng + (Math.random() - 0.5) * 0.02,
        lat: trip.centerLat + (Math.random() - 0.5) * 0.02,
        address: formAddress || trip.destination,
      };
      await persistActivities([...trip.activities, newAct]);
      setSelectedActivityId(newAct.id);
      onNotify('success', 'Đã thêm và lưu hoạt động mới.');
    }
    setIsModalOpen(false);
  };

  const handleDeleteActivity = async (id: string) => {
    await persistActivities(trip.activities.filter((a) => a.id !== id));
    onNotify('info', 'Đã xóa hoạt động khỏi lịch trình.');
  };

  const handleMoveActivity = async (id: string, direction: -1 | 1) => {
    const dayIds = dayActivities.map((a) => a.id);
    const idx = dayIds.indexOf(id);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= dayIds.length) return;

    const copy = [...trip.activities];
    const fullIdxA = copy.findIndex((a) => a.id === dayIds[idx]);
    const fullIdxB = copy.findIndex((a) => a.id === dayIds[targetIdx]);
    [copy[fullIdxA], copy[fullIdxB]] = [copy[fullIdxB], copy[fullIdxA]];
    await persistActivities(copy);
  };

  const buildAiProposal = (promptText: string): ChatMessage => {
    const lower = promptText.toLowerCase();

    if (lower.includes('nhà hàng') || lower.includes('bữa trưa')) {
      return {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: 'Tôi đã tìm thấy một quán ăn địa phương nổi tiếng với chi phí tiết kiệm hơn cho buổi trưa Ngày 2:',
        proposal: {
          summary: 'Thay "Nhà hàng Phố Núi" bằng "Quán Cơm Niêu Hương Việt" (12:00 - 13:30, Ngày 2).',
          budgetDelta: -350000,
          previewTitle: 'Quán Cơm Niêu Hương Việt — 500.000 ₫ (giảm 350.000 ₫)',
          status: 'pending',
          apply: (cur) => ({
            ...cur,
            activities: cur.activities.map((a) =>
              a.day === 2 && a.category === 'Ẩm thực'
                ? {
                    ...a,
                    title: 'Quán Cơm Niêu Hương Việt (Đặc sản địa phương)',
                    description: 'Cơm niêu nóng hổi kèm các món kho tộ, canh atiso chuẩn vị địa phương.',
                    cost: Math.max(200000, a.cost - 350000),
                  }
                : a
            ),
          }),
        },
      };
    }

    if (lower.includes('5 triệu') || lower.includes('giảm ngân sách')) {
      return {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: 'Tôi đề xuất điều chỉnh tổng ngân sách chuyến đi xuống còn 5.000.000 ₫ và tối ưu chi phí các hoạt động:',
        proposal: {
          summary: 'Cập nhật tổng ngân sách từ ' + formatVND(trip.totalBudget) + ' xuống 5.000.000 ₫.',
          budgetDelta: 5000000 - trip.totalBudget,
          previewTitle: 'Ngân sách mới: 5.000.000 ₫ • Ưu tiên điểm tham quan miễn phí',
          status: 'pending',
          apply: (cur) => ({
            ...cur,
            totalBudget: 5000000,
            activities: cur.activities.map((a) => ({
              ...a,
              cost: Math.round(a.cost * 0.45),
            })),
          }),
        },
      };
    }

    if (lower.includes('ngày cuối') || lower.includes('thêm một địa điểm')) {
      const lastDay = days[days.length - 1] || 4;
      return {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: `Tôi gợi ý thêm một điểm tham quan nhẹ nhàng vào Ngày ${lastDay} trước khi kết thúc chuyến đi:`,
        proposal: {
          summary: `Thêm "Cà phê Tùng & Ga Đà Lạt" vào Ngày ${lastDay} (13:30 - 15:00).`,
          budgetDelta: 180000,
          previewTitle: `Ngày ${lastDay}: Ga Đà Lạt cổ kính — 180.000 ₫`,
          status: 'pending',
          apply: (cur) => ({
            ...cur,
            activities: [
              ...cur.activities,
              {
                id: `act-ai-${Date.now()}`,
                day: lastDay,
                time: '13:30 - 15:00',
                title: 'Tham quan Ga Đà Lạt cổ kính',
                description: 'Nhà ga cổ nhất Đông Dương với kiến trúc độc đáo và đầu tàu hơi nước.',
                cost: 180000,
                travelDuration: '12 phút di chuyển',
                category: 'Tham quan',
                lng: cur.centerLng + 0.011,
                lat: cur.centerLat + 0.002,
                address: '01 Quang Trung, Phường 9, Đà Lạt',
              },
            ],
          }),
        },
      };
    }

    return {
      id: `ai-${Date.now()}`,
      sender: 'ai',
      text: 'Tôi đã phân tích lịch trình hiện tại và tối ưu hóa lại khung giờ di chuyển cũng như bổ sung hoạt động ngoài trời phù hợp:',
      proposal: {
        summary: 'Sắp xếp lại thứ tự các điểm gần nhau trong Ngày 1 để giảm 25 phút di chuyển.',
        budgetDelta: 0,
        previewTitle: 'Lịch trình tối ưu cung đường • Giữ nguyên ngân sách',
        status: 'pending',
        apply: (cur) => cur,
      },
    };
  };

  const handleSendPrompt = async (promptOverride?: string) => {
    const text = (promptOverride ?? chatInput).trim();
    if (!text || isAiTyping) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!promptOverride) setChatInput('');
    setRightPanel('ai');
    setIsAiTyping(true);

    try {
      const apiProposal = await proposeAiEditApi(trip.id, text);
      if (apiProposal) {
        const aiMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: apiProposal.explanation,
          proposal: {
            summary: apiProposal.explanation,
            budgetDelta: apiProposal.budgetDelta,
            previewTitle: apiProposal.previewTitle,
            status: 'pending',
            apply: (cur) => ({
              ...cur,
              totalBudget: apiProposal.proposedTotalBudget,
              activities: apiProposal.proposedActivities,
            }),
          },
        };
        setMessages((prev) => [...prev, aiMsg]);
        setIsAiTyping(false);
        return;
      }
    } catch {
      // Fallback to local assistant if backend unavailable
    }

    setTimeout(() => {
      const aiMsg = buildAiProposal(text);
      setMessages((prev) => [...prev, aiMsg]);
      setIsAiTyping(false);
    }, 600);
  };

  const handleProposalDecision = async (msgId: string, decision: 'accepted' | 'rejected') => {
    const target = messages.find((m) => m.id === msgId);
    if (!target?.proposal || target.proposal.status !== 'pending') return;

    if (decision === 'accepted') {
      const updated = target.proposal.apply(trip);
      onUpdateTrip(updated);
      try {
        await saveItineraryApi(updated.id, updated.totalBudget, updated.activities);
      } catch {
        // Ignore offline save error
      }
      onNotify('success', 'Đã áp dụng thay đổi từ Trợ lý AI vào lịch trình.');
    } else {
      onNotify('info', 'Đã từ chối đề xuất thay đổi.');
    }

    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.proposal
          ? { ...m, proposal: { ...m.proposal, status: decision } }
          : m
      )
    );
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Top Workspace Header */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-[#0F172A]">{trip.title}</h1>
            <span className="rounded-full bg-[#FDF2F8] px-2.5 py-0.5 text-xs font-semibold text-[#EC4899]">
              {trip.status}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#EC4899]" />
              {trip.destination}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatDateVN(trip.startDate)} – {formatDateVN(trip.endDate)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {trip.members.length} thành viên
            </span>
          </div>
        </div>

        {/* Toggle Right Panel between Map & AI Assistant */}
        <div className="flex items-center gap-2 rounded-xl bg-slate-100 p-1">
          <button
            onClick={() => setRightPanel('map')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              rightPanel === 'map'
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            <MapIcon className="h-4 w-4 text-[#EC4899]" />
            <span>Bản đồ</span>
          </button>
          <button
            onClick={() => setRightPanel('ai')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              rightPanel === 'ai'
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            <Sparkles className="h-4 w-4 text-[#EC4899]" />
            <span>Trợ lý AI</span>
          </button>
        </div>
      </div>

      {/* 3-Panel Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Panel: Day Navigation + Budget */}
        <div className="space-y-4 lg:col-span-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-bold text-[#0F172A]">Lịch trình theo ngày</h2>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
              {days.map((d) => {
                const count = trip.activities.filter((a) => a.day === d).length;
                const active = selectedDay === d;
                return (
                  <button
                    key={d}
                    onClick={() => {
                      setSelectedDay(d);
                      const firstInDay = trip.activities.find((a) => a.day === d);
                      setSelectedActivityId(firstInDay?.id ?? null);
                    }}
                    className={`flex shrink-0 items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-[#EC4899] text-white shadow-sm'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>Ngày {d}</span>
                    <span
                      className={`ml-2 rounded-full px-2 py-0.5 text-xs ${
                        active ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                      }`}
                    >
                      {count} điểm
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Budget Summary Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-bold text-[#0F172A]">Tổng quan ngân sách</h2>
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Tổng ngân sách</span>
                <span className="font-semibold text-[#0F172A]">{formatVND(trip.totalBudget)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tổng chi phí dự kiến</span>
                <span className="font-bold text-[#EC4899]">{formatVND(totalEstimatedCost)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ngân sách còn lại</span>
                <span
                  className={`font-bold ${
                    remainingBudget >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {formatVND(remainingBudget)}
                </span>
              </div>
            </div>
            <div className="mt-3">
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Đã sử dụng</span>
                <span>{budgetPct}%</span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    remainingBudget >= 0 ? 'bg-[#EC4899]' : 'bg-rose-500'
                  }`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Center Panel: Daily Timeline */}
        <div className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                Ngày {selectedDay} — Chi tiết lịch trình
              </h2>
              <p className="text-xs text-slate-500">
                {dayActivities.length} hoạt động • Nhấn để định vị trên bản đồ
              </p>
            </div>
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EC4899] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#DB2777]"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm hoạt động</span>
            </button>
          </div>

          {dayActivities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-[#0F172A]">
                Chưa có hoạt động nào trong Ngày {selectedDay}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Nhấn "Thêm hoạt động" hoặc nhờ Trợ lý AI gợi ý thêm địa điểm.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {dayActivities.map((act, index) => {
                const isSelected = act.id === selectedActivityId;
                return (
                  <div
                    key={act.id}
                    onClick={() => setSelectedActivityId(act.id)}
                    className={`cursor-pointer rounded-2xl border bg-white p-4 shadow-sm transition-all ${
                      isSelected
                        ? 'border-[#EC4899] ring-2 ring-[#EC4899]/15'
                        : 'border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            isSelected
                              ? 'bg-[#0F172A] text-white'
                              : 'bg-[#FDF2F8] text-[#EC4899]'
                          }`}
                        >
                          {index + 1}
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#EC4899]">
                              <Clock className="h-3.5 w-3.5" />
                              {act.time}
                            </span>
                            {act.travelDuration && (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                {act.travelDuration}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1 text-sm font-bold text-[#0F172A]">{act.title}</h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {act.description}
                          </p>
                          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                            <span className="inline-flex items-center gap-1 text-slate-500">
                              <MapPin className="h-3.5 w-3.5 text-slate-400" />
                              {act.address}
                            </span>
                            <span className="font-bold text-[#0F172A]">
                              {act.cost === 0 ? 'Miễn phí' : formatVND(act.cost)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Reorder / Edit / Delete */}
                      <div
                        className="flex shrink-0 flex-col gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => handleMoveActivity(act.id, -1)}
                          disabled={index === 0}
                          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                          title="Di chuyển lên"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleMoveActivity(act.id, 1)}
                          disabled={index === dayActivities.length - 1}
                          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                          title="Di chuyển xuống"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => openEditModal(act)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-[#EC4899]"
                          title="Chỉnh sửa"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteActivity(act.id)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Xóa"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Panel: Interactive Map OR AI Natural Language Assistant */}
        <div className="lg:col-span-4">
          {rightPanel === 'map' ? (
            <div className="sticky top-24 h-[520px]">
              <ItineraryMap
                activities={dayActivities}
                selectedActivityId={selectedActivityId}
                onSelectActivity={setSelectedActivityId}
                centerLng={trip.centerLng}
                centerLat={trip.centerLat}
              />
            </div>
          ) : (
            <div className="sticky top-24 flex h-[600px] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              {/* AI Header */}
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FDF2F8] text-[#EC4899]">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">Trợ lý AI Lịch trình</h3>
                    <p className="text-[11px] text-slate-500">
                      Chỉnh sửa lịch trình bằng ngôn ngữ tự nhiên
                    </p>
                  </div>
                </div>
                {isAiTyping && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF2F8] px-2.5 py-1 text-[11px] font-semibold text-[#EC4899]">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Đang tạo phản hồi...
                  </span>
                )}
              </div>

              {/* Chat Messages */}
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      m.sender === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        m.sender === 'user'
                          ? 'bg-[#EC4899] text-white'
                          : 'border border-slate-200 bg-slate-50 text-[#0F172A]'
                      }`}
                    >
                      {m.text}
                    </div>

                    {m.proposal && (
                      <div className="mt-2 w-full rounded-2xl border border-pink-200 bg-[#FDF2F8]/70 p-3.5">
                        <p className="text-xs font-semibold text-[#0F172A]">
                          {m.proposal.summary}
                        </p>
                        <div className="mt-2 rounded-xl bg-white p-2.5 text-xs text-slate-700 shadow-xs">
                          {m.proposal.previewTitle}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="text-slate-500">Tác động ngân sách:</span>
                          <span
                            className={`font-bold ${
                              m.proposal.budgetDelta <= 0 ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          >
                            {m.proposal.budgetDelta === 0
                              ? 'Không đổi'
                              : m.proposal.budgetDelta < 0
                              ? `Tiết kiệm ${formatVND(Math.abs(m.proposal.budgetDelta))}`
                              : `+${formatVND(m.proposal.budgetDelta)}`}
                          </span>
                        </div>

                        {m.proposal.status === 'pending' ? (
                          <div className="mt-3 flex gap-2">
                            <button
                              onClick={() => handleProposalDecision(m.id, 'accepted')}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#EC4899] px-3 py-2 text-xs font-semibold text-white hover:bg-[#DB2777]"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Xác nhận thay đổi</span>
                            </button>
                            <button
                              onClick={() => handleProposalDecision(m.id, 'rejected')}
                              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              Từ chối
                            </button>
                          </div>
                        ) : (
                          <p className="mt-2.5 text-xs font-semibold text-[#EC4899]">
                            {m.proposal.status === 'accepted'
                              ? '✓ Đã áp dụng vào lịch trình'
                              : '✕ Đã từ chối đề xuất'}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Suggested Prompts */}
              <div className="border-t border-slate-100 bg-slate-50/60 px-3 py-2">
                <p className="mb-1.5 text-[11px] font-medium text-slate-500">Gợi ý câu lệnh:</p>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {SUGGESTED_PROMPTS.map((p) => (
                    <button
                      key={p}
                      onClick={() => handleSendPrompt(p)}
                      className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#EC4899] hover:text-[#EC4899]"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendPrompt();
                }}
                className="flex items-center gap-2 border-t border-slate-100 p-3"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Nhập yêu cầu chỉnh sửa lịch trình..."
                  className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#EC4899] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || isAiTyping}
                  className="rounded-xl bg-[#EC4899] p-2.5 text-white hover:bg-[#DB2777] disabled:opacity-40"
                  aria-label="Gửi"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Activity Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={handleSaveActivity}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#0F172A]">
                {editingActivity ? 'Chỉnh sửa hoạt động' : `Thêm hoạt động — Ngày ${selectedDay}`}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-sm">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tên địa điểm / Hoạt động
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#EC4899] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Thời gian</label>
                  <input
                    type="text"
                    value={formTime}
                    onChange={(e) => setFormTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#EC4899] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Chi phí dự kiến (VND)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={formCost}
                    onChange={(e) => setFormCost(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#EC4899] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Địa chỉ</label>
                  <input
                    type="text"
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#EC4899] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Thời gian di chuyển
                  </label>
                  <input
                    type="text"
                    value={formDuration}
                    onChange={(e) => setFormDuration(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#EC4899] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Mô tả</label>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#EC4899] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#EC4899] px-5 py-2 text-sm font-semibold text-white hover:bg-[#DB2777]"
              >
                Lưu hoạt động
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
