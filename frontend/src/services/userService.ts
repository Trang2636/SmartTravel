import type { UserProfile } from '../types/travel';
import { apiFetch } from './api';

export interface UserPreferencesPayload {
  email: string;
  name: string;
  phone: string;
  language: string;
  currency: string;
  emailInvites: boolean;
  itineraryReminders: boolean;
  expenseUpdates: boolean;
  defaultPreferences: string[];
  avatar?: string;
}

export async function fetchUserPreferencesApi(email: string): Promise<UserPreferencesPayload> {
  return apiFetch<UserPreferencesPayload>(
    `/api/users/preferences?email=${encodeURIComponent(email)}`
  );
}

export async function saveUserPreferencesApi(
  user: UserProfile,
  defaultPreferences: string[] = []
): Promise<UserPreferencesPayload> {
  return apiFetch<UserPreferencesPayload>('/api/users/preferences', {
    method: 'PUT',
    body: JSON.stringify({
      email: user.email,
      name: user.name,
      phone: user.phone,
      language: user.language,
      currency: user.currency,
      emailInvites: user.notifications.emailInvites,
      itineraryReminders: user.notifications.itineraryReminders,
      expenseUpdates: user.notifications.expenseUpdates,
      defaultPreferences,
      avatar: user.avatar ?? '',
    }),
  });
}
