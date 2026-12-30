import type { Expense, Member, SettlementRecord } from '../types/travel';

export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(amount)) + ' ₫';
}

export function formatDateVN(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function resolveEffectiveTripStatus<T extends string>(
  status: T,
  endDate: string,
  todayIso?: string
): T {
  if (status === 'Đã lưu trữ' || status === 'Đã hoàn thành' || !endDate) {
    return status;
  }
  const now = new Date();
  const currentIso =
    todayIso ??
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  return endDate < currentIso ? ('Đã hoàn thành' as T) : status;
}

export interface MemberBalance {
  memberId: string;
  paid: number;
  share: number;
  net: number;
}

/**
 * Calculates each member's paid total, share total, net balance,
 * and minimal greedy debt settlements.
 */
export function calculateBalancesAndSettlements(
  members: Member[],
  expenses: Expense[],
  paidSettlementKeys: Set<string>
): {
  totalExpense: number;
  balances: MemberBalance[];
  settlements: SettlementRecord[];
} {
  const joinedMembers = members.filter((m) => m.status === 'Đã tham gia');
  const targetMembers = joinedMembers.length > 0 ? joinedMembers : members;

  const paidMap: Record<string, number> = {};
  const shareMap: Record<string, number> = {};
  targetMembers.forEach((m) => {
    paidMap[m.id] = 0;
    shareMap[m.id] = 0;
  });

  let totalExpense = 0;
  for (const exp of expenses) {
    totalExpense += exp.amount;
    if (paidMap[exp.paidById] !== undefined) {
      paidMap[exp.paidById] += exp.amount;
    }

    if (exp.customShares) {
      for (const [uid, val] of Object.entries(exp.customShares)) {
        if (shareMap[uid] !== undefined) {
          shareMap[uid] += val;
        }
      }
    } else if (exp.participantIds.length > 0) {
      const validParticipants = exp.participantIds.filter((uid) => shareMap[uid] !== undefined);
      if (validParticipants.length > 0) {
        const baseShare = Math.floor(exp.amount / validParticipants.length);
        const remainder = exp.amount % validParticipants.length;
        validParticipants.forEach((uid, idx) => {
          shareMap[uid] += baseShare + (idx < remainder ? 1 : 0);
        });
      }
    }
  }

  const balances: MemberBalance[] = targetMembers.map((m) => ({
    memberId: m.id,
    paid: Math.round(paidMap[m.id] || 0),
    share: Math.round(shareMap[m.id] || 0),
    net: Math.round((paidMap[m.id] || 0) - (shareMap[m.id] || 0)),
  }));

  const debtors = balances
    .filter((b) => b.net < -1)
    .map((b) => ({ memberId: b.memberId, amount: -b.net }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = balances
    .filter((b) => b.net > 1)
    .map((b) => ({ memberId: b.memberId, amount: b.net }))
    .sort((a, b) => b.amount - a.amount);

  const settlements: SettlementRecord[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const settleAmount = Math.round(Math.min(debtor.amount, creditor.amount));

    if (settleAmount > 0) {
      const key = `${debtor.memberId}->${creditor.memberId}`;
      settlements.push({
        id: key,
        fromMemberId: debtor.memberId,
        toMemberId: creditor.memberId,
        amount: settleAmount,
        paid: paidSettlementKeys.has(key),
      });
    }

    debtor.amount -= settleAmount;
    creditor.amount -= settleAmount;
    if (debtor.amount <= 1) i++;
    if (creditor.amount <= 1) j++;
  }

  return { totalExpense, balances, settlements };
}
