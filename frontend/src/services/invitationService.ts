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

export async function revokeInvitationApi(
  tripId: string,
  invitationId: number
): Promise<InvitationDto> {
  return apiFetch<InvitationDto>(`/api/trips/${tripId}/invitations/${invitationId}/revoke`, {
    method: 'POST',
  });
}
