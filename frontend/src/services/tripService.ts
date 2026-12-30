import type { Member, Trip, TripStatus } from '../types/travel';
import { resolveEffectiveTripStatus } from '../utils/format';
import { apiFetch } from './api';

export interface OwnerProfileHint {
  name: string;
  email: string;
  avatar: string;
}

interface TripResponseDto {
  id: number;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  memberCount: number;
  totalBudget: number;
  status: TripStatus;
  image: string;
  centerLng: number;
  centerLat: number;
  budgetBreakdown: {
    accommodation: number;
    food: number;
    transport: number;
    activities: number;
  };
  preferences: string[];
}

function buildOwnerFallbackMembers(owner?: OwnerProfileHint): Member[] {
  if (!owner?.email) return [];
  return [
    {
      id: 'owner',
      name: owner.name || owner.email,
      email: owner.email,
      avatar: owner.avatar || '',
      role: 'Chủ chuyến đi',
      status: 'Đã tham gia',
    },
  ];
}

function mapDtoToTrip(dto: TripResponseDto, owner?: OwnerProfileHint): Trip {
  return {
    id: String(dto.id),
    title: dto.title,
    destination: dto.destination,
    startDate: dto.startDate,
    endDate: dto.endDate,
    image:
      dto.image ||
      'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=900&q=80',
    status: resolveEffectiveTripStatus(dto.status, dto.endDate),
    totalBudget: dto.totalBudget,
    preferences: dto.preferences ?? [],
    budgetBreakdown: dto.budgetBreakdown,
    members: buildOwnerFallbackMembers(owner),
    activities: [],
    centerLng: dto.centerLng ?? 108.441,
    centerLat: dto.centerLat ?? 11.941,
  };
}

export async function fetchTripsApi(
  ownerEmail?: string,
  owner?: OwnerProfileHint
): Promise<Trip[]> {
  const query = ownerEmail ? `?ownerEmail=${encodeURIComponent(ownerEmail)}` : '';
  const list = await apiFetch<TripResponseDto[]>(`/api/trips${query}`);
  return list.map((dto) => mapDtoToTrip(dto, owner));
}

export async function createTripApi(trip: Trip, ownerEmail?: string): Promise<Trip> {
  const payload = {
    title: trip.title,
    destination: trip.destination,
    startDate: trip.startDate,
    endDate: trip.endDate,
    memberCount: trip.members.length || 1,
    totalBudget: trip.totalBudget,
    status: trip.status,
    image: trip.image,
    centerLng: trip.centerLng,
    centerLat: trip.centerLat,
    accommodationBudget: trip.budgetBreakdown.accommodation,
    foodBudget: trip.budgetBreakdown.food,
    transportBudget: trip.budgetBreakdown.transport,
    activitiesBudget: trip.budgetBreakdown.activities,
    preferences: trip.preferences,
    ownerEmail: ownerEmail ?? null,
  };

  const created = await apiFetch<TripResponseDto>('/api/trips', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  const mapped = mapDtoToTrip(created);
  return {
    ...mapped,
    activities: trip.activities,
    members: trip.members,
  };
}

export async function updateTripApi(id: string, trip: Trip): Promise<Trip | null> {
  if (!/^\d+$/.test(id)) return null;
  const payload = {
    title: trip.title,
    destination: trip.destination,
    startDate: trip.startDate,
    endDate: trip.endDate,
    memberCount: trip.members.length || 1,
    totalBudget: trip.totalBudget,
    status: trip.status,
    image: trip.image,
    centerLng: trip.centerLng,
    centerLat: trip.centerLat,
    accommodationBudget: trip.budgetBreakdown.accommodation,
    foodBudget: trip.budgetBreakdown.food,
    transportBudget: trip.budgetBreakdown.transport,
    activitiesBudget: trip.budgetBreakdown.activities,
    preferences: trip.preferences,
  };

  const updated = await apiFetch<TripResponseDto>(`/api/trips/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return {
    ...mapDtoToTrip(updated),
    activities: trip.activities,
    members: trip.members,
  };
}

export async function updateTripStatusApi(id: string, status: TripStatus): Promise<void> {
  if (!/^\d+$/.test(id)) return;
  await apiFetch(`/api/trips/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function updateTripBudgetApi(
  id: string,
  totalBudget: number,
  breakdown: Trip['budgetBreakdown']
): Promise<Trip | null> {
  if (!/^\d+$/.test(id)) return null;
  const updated = await apiFetch<TripResponseDto>(`/api/trips/${id}/budget`, {
    method: 'PATCH',
    body: JSON.stringify({
      totalBudget,
      accommodation: breakdown.accommodation,
      food: breakdown.food,
      transport: breakdown.transport,
      activities: breakdown.activities,
    }),
  });
  return mapDtoToTrip(updated);
}

export async function updateTripPreferencesApi(
  id: string,
  preferences: string[]
): Promise<Trip | null> {
  if (!/^\d+$/.test(id)) return null;
  const updated = await apiFetch<TripResponseDto>(`/api/trips/${id}/preferences`, {
    method: 'PUT',
    body: JSON.stringify({ preferences }),
  });
  return mapDtoToTrip(updated);
}

export async function deleteTripApi(id: string): Promise<void> {
  if (!/^\d+$/.test(id)) return;
  await apiFetch(`/api/trips/${id}`, {
    method: 'DELETE',
  });
}
