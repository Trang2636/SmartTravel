import type { Expense, ExpenseCategory } from '../types/travel';
import { apiFetch } from './api';

interface ExpenseResponseDto {
  id: number;
  tripId: number;
  title: string;
  amount: number;
  paidById: string;
  participantIds: string[];
  customShares?: Record<string, number> | null;
  date: string;
  category: ExpenseCategory;
  note?: string | null;
}

function mapDtoToExpense(dto: ExpenseResponseDto): Expense {
  return {
    id: String(dto.id),
    tripId: String(dto.tripId),
    title: dto.title,
    amount: dto.amount,
    paidById: dto.paidById,
    participantIds: dto.participantIds ?? [],
    customShares: dto.customShares ?? undefined,
    date: dto.date,
    category: dto.category,
    note: dto.note ?? undefined,
  };
}

export async function fetchExpensesApi(tripId: string): Promise<Expense[]> {
  if (!/^\d+$/.test(tripId)) return [];
  const list = await apiFetch<ExpenseResponseDto[]>(`/api/trips/${tripId}/expenses`);
  return list.map(mapDtoToExpense);
}

export async function createExpenseApi(tripId: string, expense: Expense): Promise<Expense | null> {
  if (!/^\d+$/.test(tripId)) return null;
  const created = await apiFetch<ExpenseResponseDto>(`/api/trips/${tripId}/expenses`, {
    method: 'POST',
    body: JSON.stringify({
      title: expense.title,
      amount: expense.amount,
      paidById: expense.paidById,
      participantIds: expense.participantIds,
      customShares: expense.customShares ?? null,
      date: expense.date,
      category: expense.category,
      note: expense.note ?? null,
    }),
  });
  return mapDtoToExpense(created);
}
