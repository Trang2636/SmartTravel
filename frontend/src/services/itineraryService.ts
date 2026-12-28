import type { Activity } from '../types/travel';
import { apiFetch } from './api';

interface ActivityDto {
  id: number;
  tripId: number;
  day: number;
  time: string;
  title: string;
  description: string;
  cost: number;
  travelDuration?: string | null;
  category: Activity['category'];
  lng: number;
  lat: number;
  address: string;
}

interface GenerateItineraryResponseDto {
  tripId: number;
  source: string;
  activities: ActivityDto[];
}

function mapDtoToActivity(dto: ActivityDto): Activity {
  return {
    id: String(dto.id),
    day: dto.day,
    time: dto.time,
    title: dto.title,
    description: dto.description || '',
    cost: dto.cost || 0,
    travelDuration: dto.travelDuration ?? undefined,
    category: dto.category || 'Tham quan',
    lng: dto.lng,
    lat: dto.lat,
    address: dto.address || '',
  };
}

export async function fetchItineraryApi(tripId: string): Promise<Activity[]> {
  if (!/^\d+$/.test(tripId)) return [];
  const list = await apiFetch<ActivityDto[]>(`/api/trips/${tripId}/itinerary`);
  return list.map(mapDtoToActivity);
}

export async function generateItineraryApi(
  tripId: string,
  params: {
    destination: string;
    startDate: string;
    endDate: string;
    totalBudget: number;
    memberCount: number;
    preferences: string[];
  }
): Promise<{ source: string; activities: Activity[] } | null> {
  if (!/^\d+$/.test(tripId)) return null;
  const res = await apiFetch<GenerateItineraryResponseDto>(
    `/api/trips/${tripId}/itinerary/generate`,
    {
      method: 'POST',
      body: JSON.stringify(params),
    }
  );
  return {
    source: res.source,
    activities: res.activities.map(mapDtoToActivity),
  };
}
