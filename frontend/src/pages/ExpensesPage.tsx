import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Info,
  Plus,
  Receipt,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  fetchExpenseSummaryApi,
  markSettlementPaidApi,
  type ExpenseSummaryDto,
} from '../services/expenseService';
import type { Expense, ExpenseCategory, SettlementRecord, Trip } from '../types/travel';
import { calculateBalancesAndSettlements, formatDateVN, formatVND } from '../utils/format';

interface ExpensesPageProps {
  trip: Trip;
  expenses: Expense[];
  onAddExpense: (exp: Expense) => Promise<void> | void;
  onRequireAuth?: (actionLabel: string) => boolean;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const CATEGORIES: ExpenseCategory[] = [
  'Ăn uống',
  'Di chuyển',
  'Khách sạn',
  'Vé tham quan',
  'Mua sắm',
  'Khác',
];

export function ExpensesPage({
  trip,
  expenses,
  onAddExpense,
  onRequireAuth,
  onNotify,
}: ExpensesPageProps) {
  const [subTab, setSubTab] = useState<'expenses' | 'settlement'>('expenses');
  const [categoryFilter, setCategoryFilter] = useState<'Tất cả' | ExpenseCategory>('Tất cả');
  const [paidSettlementKeys, setPaidSettlementKeys] = useState<Set<string>>(new Set());
  const [confirmSettlement, setConfirmSettlement] = useState<SettlementRecord | null>(null);

  // Add Expense Modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState(300000);
  const [expPaidBy, setExpPaidBy] = useState(trip.members[0]?.id || 'm1');
  const [expDate, setExpDate] = useState(trip.startDate);
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Ăn uống');
  const [expParticipants, setExpParticipants] = useState<string[]>(
    trip.members.filter((m) => m.status === 'Đã tham gia').map((m) => m.id)
  );
  const [splitEqually, setSplitEqually] = useState(true);
  const [customShares, setCustomShares] = useState<Record<string, number>>({});
  const [expNote, setExpNote] = useState('');
  const [expErrors, setExpErrors] = useState<Record<string, string>>({});
  const [isSubmittingExpense, setIsSubmittingExpense] = useState(false);

  const [remoteSummary, setRemoteSummary] = useState<ExpenseSummaryDto | null>(null);

  const joinedMembers = useMemo(
    () => trip.members.filter((m) => m.status === 'Đã tham gia'),
    [trip.members]
  );

  const tripExpenses = useMemo(
    () => expenses.filter((e) => e.tripId === trip.id),
    [expenses, trip.id]
  );

  useEffect(() => {
    if (!/^\d+$/.test(trip.id)) {
      setRemoteSummary(null);
      return;
    }
    let active = true;
    fetchExpenseSummaryApi(trip.id)
      .then((summary) => {
        if (active) setRemoteSummary(summary);
      })
      .catch(() => {
        if (active) setRemoteSummary(null);
      });
    return () => {
      active = false;
    };
  }, [trip.id, tripExpenses.length]);

  const localComputed = useMemo(
    () => calculateBalancesAndSettlements(trip.members, tripExpenses, paidSettlementKeys),
    [trip.members, tripExpenses, paidSettlementKeys]
  );

  const totalExpense = remoteSummary ? remoteSummary.totalExpense : localComputed.totalExpense;
  const balances = remoteSummary ? remoteSummary.balances : localComputed.balances;
  const settlements = useMemo(() => {
    const base = remoteSummary ? remoteSummary.settlements : localComputed.settlements;
    return base.map((s) => ({
      ...s,
      paid: s.paid || paidSettlementKeys.has(s.id),
    }));
  }, [remoteSummary, localComputed.settlements, paidSettlementKeys]);

  const unsettledTotal = settlements
    .filter((s) => !s.paid)
    .reduce((sum, s) => sum + s.amount, 0);

  const perPersonAvg =
    joinedMembers.length > 0 ? Math.round(totalExpense / joinedMembers.length) : 0;

  const filteredExpenses = tripExpenses.filter(
    (e) => categoryFilter === 'Tất cả' || e.category === categoryFilter
  );

  const getMember = (id: string) => trip.members.find((m) => m.id === id);

  const toggleParticipant = (id: string) => {
    setExpParticipants((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingExpense) return;

    const errors: Record<string, string> = {};
    const trimmedTitle = expTitle.trim();
    if (!trimmedTitle) {
      errors.title = 'Tên khoản chi không được để trống.';
    } else if (trimmedTitle.length < 2 || trimmedTitle.length > 180) {
      errors.title = 'Tên khoản chi phải từ 2 đến 180 ký tự.';
    }

    if (!Number.isFinite(expAmount) || expAmount <= 0) {
      errors.amount = 'Số tiền phải lớn hơn 0.';
    } else if (expAmount > 10000000000) {
      errors.amount = 'Số tiền vượt quá giới hạn cho phép.';
    }

    if (!expDate) {
      errors.date = 'Vui lòng chọn ngày chi.';
    }

    if (expParticipants.length === 0) {
      errors.participants = 'Phải chọn ít nhất một thành viên cùng chia.';
    }

    let finalCustomShares: Record<string, number> | undefined;
    if (!splitEqually && expParticipants.length > 0) {
      const sumCustom = expParticipants.reduce(
        (s, id) => s + (Number(customShares[id]) || 0),
        0
      );
      if (Math.abs(sumCustom - expAmount) > 100) {
        errors.customShares = `Tổng chia tùy chỉnh (${formatVND(sumCustom)}) phải bằng số tiền (${formatVND(expAmount)}).`;
      } else {
        finalCustomShares = {};
        expParticipants.forEach((id) => {
          finalCustomShares![id] = Number(customShares[id]) || 0;
        });
      }
    }

    setExpErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmittingExpense(true);
    const newExp: Expense = {
      id: `exp-${Date.now()}`,
      tripId: trip.id,
      title: trimmedTitle,
      amount: Number(expAmount),
      paidById: expPaidBy,
      participantIds: expParticipants,
      customShares: finalCustomShares,
      date: expDate,
      category: expCategory,
      note: expNote.trim() || undefined,
    };

    try {
      await onAddExpense(newExp);
      setAddModalOpen(false);
      setExpTitle('');
      setExpNote('');
      setExpErrors({});
      onNotify('success', 'Đã thêm khoản chi mới và cập nhật công nợ tự động.');
    } catch {
      // Error toast is handled by the caller
    } finally {
      setIsSubmittingExpense(false);
    }
  };

  const handleConfirmMarkPaid = async () => {
    if (!confirmSettlement) return;
    const target = confirmSettlement;
    if (/^\d+$/.test(trip.id)) {
      try {
        const updated = await markSettlementPaidApi(trip.id, target);
        if (updated) {
          setRemoteSummary(updated);
        }
        setConfirmSettlement(null);
        onNotify('success', 'Đã xác nhận trạng thái đã thanh toán.');
      } catch (err) {
        onNotify(
          'error',
          err instanceof Error ? err.message : 'Không thể cập nhật trạng thái thanh toán.'
        );
      }
      return;
    }

    setPaidSettlementKeys((prev) => {
      const next = new Set(prev);
      next.add(target.id);
      return next;
    });
    setConfirmSettlement(null);
    onNotify('success', 'Đã xác nhận trạng thái đã thanh toán.');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header + Subtabs */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Chi tiêu &amp; Quyết toán công nợ</h1>
          <p className="mt-1 text-sm text-slate-600">{trip.title}</p>
        </div>

        <button
          onClick={() => {
            if (onRequireAuth && !onRequireAuth('thêm khoản chi')) return;
            setAddModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#DB2777]"
        >
          <Plus className="h-4 w-4" />
          <span>Thêm khoản chi</span>
        </button>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setSubTab('expenses')}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            subTab === 'expenses'
              ? 'border-[#EC4899] text-[#EC4899]'
              : 'border-transparent text-slate-500 hover:text-[#0F172A]'
          }`}
        >
          Danh sách chi tiêu ({tripExpenses.length})
        </button>
        <button
          onClick={() => setSubTab('settlement')}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            subTab === 'settlement'
              ? 'border-[#EC4899] text-[#EC4899]'
              : 'border-transparent text-slate-500 hover:text-[#0F172A]'
          }`}
        >
          Quyết toán công nợ ({settlements.filter((s) => !s.paid).length} khoản chờ)
        </button>
      </div>

      {subTab === 'expenses' ? (
        <div className="space-y-6">
          {/* 4 Summary KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Tổng chi phí chuyến đi</span>
                <Wallet className="h-4 w-4 text-[#EC4899]" />
              </div>
              <p className="mt-2.5 text-xl font-bold text-[#0F172A]">{formatVND(totalExpense)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Tổng số tiền đã thanh toán</span>
                <Receipt className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2.5 text-xl font-bold text-emerald-600">{formatVND(totalExpense)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Tổng số tiền mỗi người cần chịu
                </span>
                <Users className="h-4 w-4 text-slate-500" />
              </div>
              <p className="mt-2.5 text-xl font-bold text-[#0F172A]">{formatVND(perPersonAvg)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Tổng công nợ chưa quyết toán
                </span>
                <Info className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2.5 text-xl font-bold text-amber-600">{formatVND(unsettledTotal)}</p>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {(['Tất cả', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[#EC4899] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Expense Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Tên khoản chi</th>
                    <th className="px-5 py-3.5">Số tiền</th>
                    <th className="px-5 py-3.5">Người thanh toán</th>
                    <th className="px-5 py-3.5">Thành viên cùng chia</th>
                    <th className="px-5 py-3.5">Ngày chi</th>
                    <th className="px-5 py-3.5">Danh mục</th>
                    <th className="px-5 py-3.5">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {filteredExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                        Chưa có khoản chi nào trong danh mục này.
                      </td>
                    </tr>
                  ) : (
                    filteredExpenses.map((exp) => {
                      const payer = getMember(exp.paidById);
                      return (
                        <tr key={exp.id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-[#0F172A]">{exp.title}</p>
                            {exp.note && <p className="mt-0.5 text-xs text-slate-400">{exp.note}</p>}
                          </td>
                          <td className="px-5 py-4 font-bold text-[#0F172A]">
                            {formatVND(exp.amount)}
                          </td>
                          <td className="px-5 py-4">
                            {payer && (
                              <div className="flex items-center gap-2">
                                <img
                                  src={payer.avatar}
                                  alt={payer.name}
                                  className="h-6 w-6 rounded-full object-cover"
                                />
                                <span className="font-medium text-slate-700">{payer.name}</span>
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex -space-x-2">
                              {exp.participantIds.map((pid) => {
                                const m = getMember(pid);
                                if (!m) return null;
                                return (
                                  <img
                                    key={pid}
                                    src={m.avatar}
                                    alt={m.name}
                                    title={m.name}
                                    className="h-7 w-7 rounded-full border-2 border-white object-cover"
                                  />
                                );
                              })}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-slate-600">{formatDateVN(exp.date)}</td>
                          <td className="px-5 py-4">
                            <span className="rounded-lg bg-[#FDF2F8] px-2.5 py-1 text-xs font-semibold text-[#EC4899]">
                              {exp.category}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                              Đã ghi nhận
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Manual Settlement Disclaimer */}
          <div className="flex items-start gap-3 rounded-2xl border border-pink-200 bg-[#FDF2F8] p-4 text-sm text-slate-700">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#EC4899]" />
            <div>
              <p className="font-semibold text-[#0F172A]">
                Lưu ý về quyết toán thủ công
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Ứng dụng chỉ tự động tính toán công nợ và theo dõi trạng thái quyết toán thủ công.
                Ứng dụng <strong>không</strong> xử lý chuyển khoản ngân hàng hay thanh toán trực tuyến;
                các thành viên tự chuyển khoản bên ngoài và bấm xác nhận tại đây.
              </p>
            </div>
          </div>

          {/* Individual Contributions & Net Balances */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">
                Tổng hợp đóng góp từng thành viên
              </h2>
              <span className="text-sm font-bold text-[#EC4899]">
                Tổng chi phí nhóm: {formatVND(totalExpense)}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {balances.map((b) => {
                const m = getMember(b.memberId);
                if (!m) return null;
                return (
                  <div
                    key={b.memberId}
                    className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={m.avatar}
                        alt={m.name}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">{m.name}</p>
                        <p className="text-xs text-slate-500">{m.role}</p>
                      </div>
                    </div>

                    <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Đã đóng góp:</span>
                        <span className="font-semibold text-[#0F172A]">{formatVND(b.paid)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Phần cần chịu:</span>
                        <span className="font-semibold text-[#0F172A]">{formatVND(b.share)}</span>
                      </div>
                      <div className="flex justify-between pt-1 text-sm">
                        <span className="font-medium text-slate-600">Số dư ròng:</span>
                        <span
                          className={`font-bold ${
                            b.net > 0
                              ? 'text-emerald-600'
                              : b.net < 0
                              ? 'text-rose-600'
                              : 'text-slate-700'
                          }`}
                        >
                          {b.net > 0 ? `+${formatVND(b.net)}` : formatVND(b.net)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Settlement Suggestions */}
          <div className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">Đề xuất quyết toán công nợ</h2>
            {settlements.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500">
                Tất cả thành viên đã cân bằng chi phí, không có công nợ cần quyết toán.
              </div>
            ) : (
              <div className="space-y-3">
                {settlements.map((s) => {
                  const from = getMember(s.fromMemberId);
                  const to = getMember(s.toMemberId);
                  if (!from || !to) return null;

                  return (
                    <div
                      key={s.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2">
                          <img
                            src={from.avatar}
                            alt={from.name}
                            className="h-9 w-9 rounded-full object-cover"
                          />
                          <span className="text-sm font-bold text-[#0F172A]">{from.name}</span>
                        </div>

                        <div className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                          <span>cần trả</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#EC4899]" />
                        </div>

                        <div className="flex items-center gap-2">
                          <img
                            src={to.avatar}
                            alt={to.name}
                            className="h-9 w-9 rounded-full object-cover"
                          />
                          <span className="text-sm font-bold text-[#0F172A]">{to.name}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-lg font-bold text-[#EC4899]">
                          {formatVND(s.amount)}
                        </span>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            s.paid
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {s.paid ? 'Đã thanh toán' : 'Chưa thanh toán'}
                        </span>

                        {s.paid ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                            <CheckCircle2 className="h-4 w-4" />
                            Hoàn tất
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              if (onRequireAuth && !onRequireAuth('xác nhận thanh toán')) return;
                              setConfirmSettlement(s);
                            }}
                            className="rounded-xl bg-[#EC4899] px-4 py-2 text-xs font-semibold text-white hover:bg-[#DB2777]"
                          >
                            Xác nhận đã thanh toán
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
          <form
            noValidate
            onSubmit={handleSaveExpense}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#0F172A]">Thêm khoản chi mới</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div>
                <label htmlFor="exp-title" className="mb-1 block text-xs font-medium text-slate-700">
                  Tên khoản chi
                </label>
                <input
                  id="exp-title"
                  type="text"
                  value={expTitle}
                  onChange={(e) => {
                    setExpTitle(e.target.value);
                    setExpErrors((prev) => ({ ...prev, title: '' }));
                  }}
                  placeholder="VD: Ăn tối lẩu gà lá é"
                  className={`w-full rounded-xl border px-3.5 py-2 focus:outline-none ${
                    expErrors.title ? 'border-rose-400' : 'border-slate-200 focus:border-[#EC4899]'
                  }`}
                />
                {expErrors.title && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{expErrors.title}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="exp-amount" className="mb-1 block text-xs font-medium text-slate-700">
                    Số tiền (VND)
                  </label>
                  <input
                    id="exp-amount"
                    type="number"
                    min={1}
                    step={1000}
                    value={expAmount}
                    onChange={(e) => {
                      setExpAmount(Number(e.target.value));
                      setExpErrors((prev) => ({ ...prev, amount: '' }));
                    }}
                    className={`w-full rounded-xl border px-3.5 py-2 font-semibold focus:outline-none ${
                      expErrors.amount ? 'border-rose-400' : 'border-slate-200 focus:border-[#EC4899]'
                    }`}
                  />
                  {expErrors.amount && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{expErrors.amount}</p>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Ngày chi</label>
                  <input
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#EC4899] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Người thanh toán
                  </label>
                  <select
                    value={expPaidBy}
                    onChange={(e) => setExpPaidBy(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#EC4899] focus:outline-none"
                  >
                    {joinedMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Danh mục</label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#EC4899] focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Chọn thành viên cùng chia
                </label>
                <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                  {joinedMembers.map((m) => {
                    const checked = expParticipants.includes(m.id);
                    return (
                      <div key={m.id} className="flex items-center justify-between gap-2">
                        <label className="flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleParticipant(m.id)}
                            className="h-4 w-4 rounded accent-[#EC4899]"
                          />
                          <span className="text-xs font-medium text-[#0F172A]">{m.name}</span>
                        </label>
                        {!splitEqually && checked && (
                          <input
                            type="number"
                            min={0}
                            step={1000}
                            placeholder="Số tiền"
                            value={customShares[m.id] ?? ''}
                            onChange={(e) =>
                              setCustomShares((prev) => ({
                                ...prev,
                                [m.id]: Number(e.target.value),
                              }))
                            }
                            className="w-28 rounded-lg border border-slate-200 px-2 py-1 text-right text-xs"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
                {expErrors.participants && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{expErrors.participants}</p>
                )}
                {expErrors.customShares && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{expErrors.customShares}</p>
                )}
              </div>

              <div className="flex gap-2 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setSplitEqually(true)}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                    splitEqually ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Chia đều
                </button>
                <button
                  type="button"
                  onClick={() => setSplitEqually(false)}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                    !splitEqually ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Tùy chỉnh từng người
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Mô tả (không bắt buộc)
                </label>
                <textarea
                  rows={2}
                  value={expNote}
                  onChange={(e) => setExpNote(e.target.value)}
                  placeholder="Ghi chú thêm về khoản chi..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#EC4899] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmittingExpense}
                className="rounded-xl bg-[#EC4899] px-5 py-2 text-sm font-semibold text-white hover:bg-[#DB2777] disabled:opacity-60"
              >
                {isSubmittingExpense ? 'Đang lưu...' : 'Lưu khoản chi'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Settlement Confirmation Dialog */}
      <ConfirmModal
        open={Boolean(confirmSettlement)}
        title="Xác nhận đã thanh toán?"
        description={
          confirmSettlement
            ? `Xác nhận rằng ${getMember(confirmSettlement.fromMemberId)?.name} đã chuyển khoản thủ công ${formatVND(confirmSettlement.amount)} cho ${getMember(confirmSettlement.toMemberId)?.name} bên ngoài ứng dụng.`
            : ''
        }
        confirmLabel="Xác nhận đã thanh toán"
        onConfirm={handleConfirmMarkPaid}
        onCancel={() => setConfirmSettlement(null)}
      />
    </div>
  );
}
