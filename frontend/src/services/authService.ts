import { apiFetch } from './api';

export interface RegisterApiResponse {
  message: string;
  email: string;
  expiresInMinutes: number;
  debugOtpCode: string | null;
}

export interface AuthUserDto {
  id: number;
  name: string;
  email: string;
  emailVerified: boolean;
  accessToken?: string;
}

export async function registerApi(
  name: string,
  email: string,
  password: string
): Promise<RegisterApiResponse> {
  return apiFetch<RegisterApiResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

export async function verifyEmailApi(email: string, code: string): Promise<AuthUserDto> {
  return apiFetch<AuthUserDto>('/api/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({ email, code }),
  });
}

export async function resendVerificationApi(email: string): Promise<RegisterApiResponse> {
  return apiFetch<RegisterApiResponse>('/api/auth/resend-verification', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export interface ForgotPasswordApiResponse {
  message: string;
  expiresInMinutes: number;
  debugResetCode: string | null;
}

export async function loginApi(email: string, password: string): Promise<AuthUserDto> {
  return apiFetch<AuthUserDto>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function forgotPasswordApi(email: string): Promise<ForgotPasswordApiResponse> {
  return apiFetch<ForgotPasswordApiResponse>('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPasswordApi(
  email: string,
  code: string,
  newPassword: string
): Promise<{ message: string }> {
  return apiFetch<{ message: string }>('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email, code, newPassword }),
  });
}
