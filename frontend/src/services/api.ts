const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

let currentActorEmail = '';
let currentAccessToken = '';

export function setApiActorEmail(email: string) {
  currentActorEmail = email;
}

export function setApiAccessToken(token: string) {
  currentAccessToken = token;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (currentAccessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${currentAccessToken}`);
  }
  if (currentActorEmail && !headers.has('X-Actor-Email')) {
    headers.set('X-Actor-Email', currentActorEmail);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Yêu cầu thất bại (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.message) message = errBody.message;
    } catch {
      // ignore parse error
    }
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export async function checkBackendHealth(): Promise<{ status: string; service: string }> {
  return apiFetch('/api/health');
}
