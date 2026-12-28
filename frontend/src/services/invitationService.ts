import { apiFetch } from './api';

export interface InvitationDto {
  id: number;
  tripId: number;
  inviterEmail: string;
  inviteeEmail: string;
  token: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'REVOKED' | 'EXPIRED';
  expiresAt: string;
  createdAt: string;
}

export async function fetchInvitationsApi(tripId: string): Promise<InvitationDto[]> {
  if (!/^\d+$/.test(tripId)) return [];
  return apiFetch<InvitationDto[]>(`/api/trips/${tripId}/invitations`);
}

export async function sendInvitationsApi(
  tripId: string,
  inviterEmail: string,
  emails: string[]
): Promise<InvitationDto[]> {
  if (!/^\d+$/.test(tripId)) return [];
  return apiFetch<InvitationDto[]>(`/api/trips/${tripId}/invitations`, {
    method: 'POST',
    body: JSON.stringify({ inviterEmail, emails }),
  });
}

export async function resendInvitationApi(
  tripId: string,
  invitationId: number,
  actorEmail: string
): Promise<InvitationDto> {
  return apiFetch<InvitationDto>(`/api/trips/${tripId}/invitations/${invitationId}/resend`, {
    method: 'POST',
    body: JSON.stringify({ actorEmail }),
  });
}

export interface InvitationDetailsDto {
  token: string;
  tripId: number;
  tripTitle: string;
  destination: string;
  inviterEmail: string;
  inviteeEmail: string;
  status: string;
  expiresAt: string;
}

export interface TripMemberDto {
  id: number;
  tripId: number;
  name: string;
  email: string;
  avatar: string | null;
  role: 'Chủ chuyến đi' | 'Thành viên';
  status: 'Đã tham gia' | 'Đang chờ xác nhận';
}

export async function getInvitationDetailsApi(token: string): Promise<InvitationDetailsDto> {
  return apiFetch<InvitationDetailsDto>(`/api/invitations/${encodeURIComponent(token)}`);
}

export async function acceptInvitationApi(
  token: string,
  actorEmail: string
): Promise<TripMemberDto> {
  return apiFetch<TripMemberDto>(`/api/invitations/${encodeURIComponent(token)}/accept`, {
    method: 'POST',
    body: JSON.stringify({ actorEmail }),
  });
}

export async function declineInvitationApi(
  token: string,
  actorEmail: string
): Promise<InvitationDto> {
  return apiFetch<InvitationDto>(`/api/invitations/${encodeURIComponent(token)}/decline`, {
    method: 'POST',
    body: JSON.stringify({ actorEmail }),
  });
}

export async function fetchTripMembersApi(tripId: string): Promise<TripMemberDto[]> {
  if (!/^\d+$/.test(tripId)) return [];
  return apiFetch<TripMemberDto[]>(`/api/trips/${tripId}/members`);
}

export async function revokeInvitationApi(
  tripId: string,
  invitationId: number
): Promise<InvitationDto> {
  return apiFetch<InvitationDto>(`/api/trips/${tripId}/invitations/${invitationId}/revoke`, {
    method: 'POST',
  });
}
