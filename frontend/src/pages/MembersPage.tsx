import { useEffect, useState } from 'react';
import {
  Check,
  Mail,
  MapPin,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  fetchInvitationsApi,
  fetchTripMembersApi,
  resendInvitationApi,
  revokeInvitationApi,
  sendInvitationsApi,
  type InvitationDto,
} from '../services/invitationService';
import type { Member, Trip } from '../types/travel';

interface MembersPageProps {
  trip: Trip;
  onUpdateTrip: (updated: Trip) => void;
  onRequireAuth?: (actionLabel: string) => boolean;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function MembersPage({ trip, onUpdateTrip, onRequireAuth, onNotify }: MembersPageProps) {
  const [emailInput, setEmailInput] = useState('');
  const [pendingEmails, setPendingEmails] = useState<string[]>([]);
  const [inviteError, setInviteError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [confirmInviteOpen, setConfirmInviteOpen] = useState(false);
  const [invitations, setInvitations] = useState<InvitationDto[]>([]);

  // Invitation acceptance preview state
  const [invitePreviewStatus, setInvitePreviewStatus] = useState<'pending' | 'accepted' | 'declined'>('pending');

  useEffect(() => {
    if (!/^\d+$/.test(trip.id)) {
      setInvitations([]);
      return;
    }
    let active = true;
    Promise.all([
      fetchTripMembersApi(trip.id).catch(() => []),
      fetchInvitationsApi(trip.id).catch(() => []),
    ]).then(([remoteMembers, remoteInvites]) => {
      if (!active) return;
      setInvitations(remoteInvites);
      if (remoteMembers.length > 0) {
        const mapped: Member[] = remoteMembers.map((m) => ({
          id: String(m.id),
          name: m.name,
          email: m.email,
          avatar: m.avatar || '',
          role: m.role,
          status: m.status,
        }));
        const currentIds = trip.members.map((m) => `${m.email}:${m.status}`).join('|');
        const nextIds = mapped.map((m) => `${m.email}:${m.status}`).join('|');
        if (currentIds !== nextIds) {
          onUpdateTrip({ ...trip, members: mapped });
        }
      }
    });
    return () => {
      active = false;
    };
  }, [trip.id]);

  const addEmailChip = (raw: string) => {
    const cleaned = raw.trim().toLowerCase();
    if (!cleaned) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setInviteError(`Email "${cleaned}" không hợp lệ.`);
      return;
    }
    if (
      pendingEmails.includes(cleaned) ||
      trip.members.some((m) => m.email.toLowerCase() === cleaned)
    ) {
      setInviteError(`Email "${cleaned}" đã có trong danh sách.`);
      return;
    }
    setInviteError('');
    setPendingEmails((prev) => [...prev, cleaned]);
    setEmailInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addEmailChip(emailInput);
    }
  };

  const handleRequestSend = () => {
    if (onRequireAuth && !onRequireAuth('mời thành viên')) {
      return;
    }
    let emailsToSend = [...pendingEmails];
    if (emailInput.trim()) {
      const cleaned = emailInput.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
        setInviteError(`Email "${cleaned}" không hợp lệ.`);
        return;
      }
      if (!emailsToSend.includes(cleaned)) {
        emailsToSend.push(cleaned);
      }
      setPendingEmails(emailsToSend);
      setEmailInput('');
    }
    if (emailsToSend.length === 0) {
      setInviteError('Vui lòng nhập ít nhất một địa chỉ email hợp lệ.');
      return;
    }
    setInviteError('');
    setConfirmInviteOpen(true);
  };

  const handleConfirmSendInvites = async () => {
    if (isSending) return;
    const ownerEmail =
      trip.members.find((m) => m.role === 'Chủ chuyến đi')?.email || 'nguyen.an@example.com';

    setIsSending(true);
    try {
      const createdInvites = await sendInvitationsApi(trip.id, ownerEmail, pendingEmails);
      if (createdInvites.length > 0) {
        setInvitations((prev) => [...createdInvites, ...prev]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg && !msg.includes('Failed to fetch')) {
        setConfirmInviteOpen(false);
        setIsSending(false);
        onNotify('error', msg);
        return;
      }
    }

    const newMembers: Member[] = pendingEmails.map((email, idx) => {
      const namePart = email.split('@')[0].replace(/[._]/g, ' ');
      const displayName = namePart
        .split(' ')
        .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
        .join(' ');
      return {
        id: `m-${Date.now()}-${idx}`,
        name: displayName || email,
        email,
        avatar: '',
        role: 'Thành viên',
        status: 'Đang chờ xác nhận',
      };
    });

    onUpdateTrip({
      ...trip,
      members: [...trip.members, ...newMembers],
    });
    setConfirmInviteOpen(false);
    setPendingEmails([]);
    setIsSending(false);
    onNotify('success', `Đã gửi lời mời thành công tới ${newMembers.length} email.`);
  };

  const handleResendInvite = async (inv: InvitationDto) => {
    if (onRequireAuth && !onRequireAuth('gửi lại lời mời')) return;
    try {
      const updated = await resendInvitationApi(trip.id, inv.id, inv.inviterEmail);
      setInvitations((prev) => prev.map((item) => (item.id === inv.id ? updated : item)));
      onNotify('success', `Đã gửi lại lời mời tới ${inv.inviteeEmail}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Không thể gửi lại lời mời.');
    }
  };

  const handleRevokeInvite = async (inv: InvitationDto) => {
    if (onRequireAuth && !onRequireAuth('thu hồi lời mời')) return;
    try {
      const updated = await revokeInvitationApi(trip.id, inv.id);
      setInvitations((prev) => prev.map((item) => (item.id === inv.id ? updated : item)));
      onNotify('info', `Đã thu hồi lời mời của ${inv.inviteeEmail}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Không thể thu hồi lời mời.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Quản lý thành viên</h1>
        <p className="mt-1 text-sm text-slate-600">
          Mời bạn bè tham gia chuyến đi <strong>{trip.title}</strong> để cùng chỉnh sửa lịch trình và chia sẻ chi phí.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left/Main Column: Invite + Member List */}
        <div className="space-y-6 lg:col-span-2">
          {/* Invite Box */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-[#EC4899]" />
              <h2 className="text-base font-bold text-[#0F172A]">Mời thành viên mới qua Email</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Nhập một hoặc nhiều địa chỉ email (nhấn Enter hoặc dấu phẩy để thêm nhiều người).
            </p>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <div className="flex flex-1 flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-[#EC4899] focus-within:ring-2 focus-within:ring-pink-500/20">
                {pendingEmails.map((em) => (
                  <span
                    key={em}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#FDF2F8] px-2.5 py-1 text-xs font-semibold text-[#EC4899]"
                  >
                    {em}
                    <button
                      type="button"
                      onClick={() =>
                        setPendingEmails((prev) => prev.filter((item) => item !== em))
                      }
                      className="rounded hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    setInviteError('');
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="linh.tran@example.com, minh.hoang@example.com..."
                  className="min-w-[200px] flex-1 text-sm focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleRequestSend}
                disabled={isSending}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#DB2777] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                <span>{isSending ? 'Đang gửi...' : 'Gửi lời mời'}</span>
              </button>
            </div>
            {inviteError && (
              <p className="mt-2 text-xs font-medium text-rose-600">{inviteError}</p>
            )}
          </div>

          {invitations.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-6 py-4">
                <h2 className="text-base font-bold text-[#0F172A]">
                  Lời mời đã gửi ({invitations.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {invitations.map((inv) => {
                  const canManage = inv.status === 'PENDING' || inv.status === 'EXPIRED';
                  const statusLabel =
                    inv.status === 'ACCEPTED'
                      ? 'Đã tham gia'
                      : inv.status === 'REVOKED'
                      ? 'Đã thu hồi'
                      : inv.status === 'DECLINED'
                      ? 'Đã từ chối'
                      : inv.status === 'EXPIRED'
                      ? 'Lời mời đã hết hạn'
                      : 'Đang chờ xác nhận';
                  return (
                    <div
                      key={inv.id}
                      className="flex flex-col justify-between gap-3 px-6 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">{inv.inviteeEmail}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{statusLabel}</p>
                      </div>
                      {canManage && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleResendInvite(inv)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <RefreshCw className="h-3.5 w-3.5 text-[#EC4899]" />
                            <span>Gửi lại</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRevokeInvite(inv)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Thu hồi</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Members List */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="text-base font-bold text-[#0F172A]">
                Danh sách thành viên ({trip.members.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {trip.members.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3.5">
                    {member.avatar ? (
                      <img
                        src={member.avatar}
                        alt={member.name}
                        className="h-11 w-11 rounded-full object-cover ring-2 ring-slate-100"
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FDF2F8] text-sm font-bold text-[#EC4899] ring-2 ring-pink-100">
                        {(member.name || member.email || 'U').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[#0F172A]">{member.name}</p>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            member.role === 'Chủ chuyến đi'
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {member.role === 'Chủ chuyến đi' && (
                            <ShieldCheck className="h-3 w-3 text-pink-400" />
                          )}
                          {member.role}
                        </span>
                      </div>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
                        <Mail className="h-3.5 w-3.5" />
                        {member.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        member.status === 'Đã tham gia'
                          ? 'bg-emerald-50 text-emerald-700'
                          : member.status === 'Đang chờ xác nhận'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {member.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Invitation Acceptance Screen Preview */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <span className="inline-block rounded-full bg-[#FDF2F8] px-3 py-1 text-[11px] font-semibold text-[#EC4899]">
              Màn hình chấp nhận lời mời
            </span>
            <h3 className="mt-3 text-lg font-bold text-[#0F172A]">
              Lời mời tham gia chuyến đi
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Giao diện người được mời sẽ thấy khi mở liên kết trong email.
            </p>

            <div className="mt-4 space-y-3 rounded-2xl border border-slate-100 bg-[#FAF9F6] p-4 text-sm">
              <div>
                <span className="text-xs text-slate-500">Tên chuyến đi</span>
                <p className="font-bold text-[#0F172A]">{trip.title}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Điểm đến</span>
                <p className="inline-flex items-center gap-1 font-semibold text-[#EC4899]">
                  <MapPin className="h-3.5 w-3.5" />
                  {trip.destination}
                </p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Người gửi lời mời</span>
                <p className="font-semibold text-[#0F172A]">
                  {trip.members.find((m) => m.role === 'Chủ chuyến đi')?.name || 'Nguyễn An'}
                </p>
              </div>
            </div>

            {invitePreviewStatus === 'pending' ? (
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setInvitePreviewStatus('accepted');
                    onNotify('success', 'Bạn đã chấp nhận lời mời tham gia chuyến đi!');
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EC4899] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#DB2777]"
                >
                  <Check className="h-4 w-4" />
                  <span>Chấp nhận lời mời</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInvitePreviewStatus('declined');
                    onNotify('info', 'Bạn đã từ chối lời mời.');
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Từ chối lời mời
                </button>
              </div>
            ) : (
              <div className="mt-5 rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-xs font-semibold text-[#0F172A]">
                  {invitePreviewStatus === 'accepted'
                    ? '✓ Đã chấp nhận lời mời tham gia'
                    : '✕ Đã từ chối lời mời'}
                </p>
                <button
                  type="button"
                  onClick={() => setInvitePreviewStatus('pending')}
                  className="mt-2 text-xs font-medium text-[#EC4899] hover:underline"
                >
                  Đặt lại xem trước
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmModal
        open={confirmInviteOpen}
        title="Xác nhận gửi lời mời"
        description={`Bạn sắp gửi lời mời tham gia "${trip.title}" tới ${pendingEmails.length} email: ${pendingEmails.join(', ')}.`}
        confirmLabel="Xác nhận gửi"
        onConfirm={handleConfirmSendInvites}
        onCancel={() => setConfirmInviteOpen(false)}
      />
    </div>
  );
}
