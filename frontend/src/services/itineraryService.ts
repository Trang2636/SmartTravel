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

export interface AiEditProposal {
  explanation: string;
  previewTitle: string;
  budgetDelta: number;
  proposedTotalBudget: number;
  proposedActivities: Activity[];
  source: string;
}

interface AiEditProposalDto {
  explanation: string;
  previewTitle: string;
  budgetDelta: number;
  proposedTotalBudget: number;
  proposedActivities: ActivityDto[];
  source: string;
}

export async function proposeAiEditApi(
  tripId: string,
  instruction: string
): Promise<AiEditProposal | null> {
  if (!/^\d+$/.test(tripId)) return null;
  const res = await apiFetch<AiEditProposalDto>(`/api/trips/${tripId}/itinerary/ai-edit`, {
    method: 'POST',
    body: JSON.stringify({ instruction }),
  });
  return {
    explanation: res.explanation,
    previewTitle: res.previewTitle,
    budgetDelta: res.budgetDelta,
    proposedTotalBudget: res.proposedTotalBudget,
    proposedActivities: res.proposedActivities.map(mapDtoToActivity),
    source: res.source,
  };
}

export async function saveItineraryApi(
  tripId: string,
  totalBudget: number,
  activities: Activity[]
): Promise<Activity[] | null> {
  if (!/^\d+$/.test(tripId)) return null;
  const payload = {
    totalBudget,
    activities: activities.map((a, idx) => ({
      id: /^\d+$/.test(a.id) ? Number(a.id) : null,
      tripId: Number(tripId),
      day: a.day,
      time: a.time,
      title: a.title,
      description: a.description,
      cost: a.cost,
      travelDuration: a.travelDuration ?? null,
      category: a.category,
      lng: a.lng,
      lat: a.lat,
      address: a.address,
      sortOrder: idx + 1,
    })),
  };
  const saved = await apiFetch<ActivityDto[]>(`/api/trips/${tripId}/itinerary`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return saved.map(mapDtoToActivity);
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
