export type NavTab =
  | 'dashboard'
  | 'trips'
  | 'create'
  | 'itinerary'
  | 'members'
  | 'expenses'
  | 'favorites'
  | 'settings';

export type TripStatus = 'Sắp diễn ra' | 'Đang lập kế hoạch' | 'Đã hoàn thành' | 'Đã lưu trữ';

export type MemberRole = 'Chủ chuyến đi' | 'Thành viên';
export type InvitationStatus = 'Đã tham gia' | 'Đang chờ xác nhận' | 'Lời mời đã hết hạn';

export interface Member {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: MemberRole;
  status: InvitationStatus;
}

export interface Activity {
  id: string;
  day: number;
  time: string;
  title: string;
  description: string;
  cost: number;
  travelDuration?: string;
  category: 'Tham quan' | 'Ẩm thực' | 'Lưu trú' | 'Di chuyển' | 'Mua sắm';
  lng: number;
  lat: number;
  address: string;
}

export interface BudgetBreakdown {
  accommodation: number;
  food: number;
  transport: number;
  activities: number;
}

export interface Trip {
  id: string;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  image: string;
  status: TripStatus;
  totalBudget: number;
  preferences: string[];
  budgetBreakdown: BudgetBreakdown;
  members: Member[];
  activities: Activity[];
  centerLng: number;
  centerLat: number;
}

export type ExpenseCategory =
  | 'Ăn uống'
  | 'Di chuyển'
  | 'Khách sạn'
  | 'Vé tham quan'
  | 'Mua sắm'
  | 'Khác';

export interface Expense {
  id: string;
  tripId: string;
  title: string;
  amount: number;
  paidById: string;
  participantIds: string[];
  customShares?: Record<string, number>;
  date: string;
  category: ExpenseCategory;
  note?: string;
}

export interface SettlementRecord {
  id: string;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  paid: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  unread: boolean;
  type: 'invite' | 'member' | 'expense' | 'ai';
  tripName?: string;
  senderName?: string;
  destination?: string;
}

export interface FavoritePlace {
  id: string;
  name: string;
  location: string;
  category: string;
  estimatedCost: number;
  image: string;
  description: string;
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  avatar: string;
  notifications: {
    emailInvites: boolean;
    itineraryReminders: boolean;
    expenseUpdates: boolean;
  };
  language: string;
  currency: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
