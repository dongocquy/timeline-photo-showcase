import type { PublicUser } from '../../shared/validation';
import type { AddPhotosPayload, TimelineEvent } from '../types/timeline';

export type { PublicUser };

export interface AuthStatusResponse {
  configured: boolean;
  authenticated: boolean;
  user: PublicUser | null;
  hasMultipleUsers: boolean;
  storageMode: 'local-json' | 'cloudflare-d1';
}

export interface SetupInitResponse {
  secret: string;
  otpauthUri: string;
  username: string;
  setupToken: string;
}

export interface AuthSuccessResponse {
  token: string;
  user: PublicUser;
}

export interface CreateEditorResponse {
  user: PublicUser;
  users: PublicUser[];
  secret: string;
  otpauthUri: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const requestJson = async <T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : `Yêu cầu thất bại (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return data as T;
};

export const api = {
  getEvents: () =>
    requestJson<{ events: TimelineEvent[] }>('/api/events', { method: 'GET' }),

  getAuthStatus: (token?: string | null) =>
    requestJson<AuthStatusResponse>(
      '/api/auth/status',
      { method: 'GET' },
      token
    ),

  initAuthenticatorSetup: (username = 'admin') =>
    requestJson<SetupInitResponse>('/api/auth/setup/init', {
      method: 'POST',
      body: JSON.stringify({ username }),
    }),

  verifyAuthenticatorSetup: (setupToken: string, code: string) =>
    requestJson<AuthSuccessResponse>('/api/auth/setup/verify', {
      method: 'POST',
      body: JSON.stringify({ setupToken, code }),
    }),

  loginWithOtp: (code: string, username?: string) =>
    requestJson<AuthSuccessResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ code, username: username?.trim() || undefined }),
    }),

  logout: (token: string) =>
    requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, token),

  listUsers: (token: string) =>
    requestJson<{ users: PublicUser[] }>('/api/users', { method: 'GET' }, token),

  createEditor: (username: string, token: string) =>
    requestJson<CreateEditorResponse>(
      '/api/users',
      {
        method: 'POST',
        body: JSON.stringify({ username }),
      },
      token
    ),

  deleteEditor: (userId: string, token: string) =>
    requestJson<{ users: PublicUser[] }>(
      `/api/users/${encodeURIComponent(userId)}`,
      { method: 'DELETE' },
      token
    ),

  uploadMedia: async (
    blob: Blob,
    token: string
  ): Promise<{ url: string; key: string | null }> => {
    const res = await fetch('/api/media/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': blob.type || 'image/jpeg',
      },
      body: blob,
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const message =
        typeof data.error === 'string'
          ? data.error
          : `Tải ảnh lên thất bại (${res.status})`;
      throw new ApiError(message, res.status);
    }

    return data as { url: string; key: string | null };
  },

  addPhotosToEvent: (payload: AddPhotosPayload, token: string) =>
    requestJson<{ events: TimelineEvent[]; targetEventId: string }>(
      '/api/events/photos',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    ),

  updatePhotoUrl: (
    eventId: string,
    photoId: string,
    url: string,
    token: string
  ) =>
    requestJson<{ events: TimelineEvent[] }>(
      `/api/events/${encodeURIComponent(eventId)}/photos/${encodeURIComponent(photoId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ url }),
      },
      token
    ),

  deletePhoto: (eventId: string, photoId: string, token: string) =>
    requestJson<{ events: TimelineEvent[] }>(
      `/api/events/${encodeURIComponent(eventId)}/photos/${encodeURIComponent(photoId)}`,
      { method: 'DELETE' },
      token
    ),

  deleteEvent: (eventId: string, token: string) =>
    requestJson<{ events: TimelineEvent[] }>(
      `/api/events/${encodeURIComponent(eventId)}`,
      { method: 'DELETE' },
      token
    ),

  resetEvents: (token: string) =>
    requestJson<{ events: TimelineEvent[] }>(
      '/api/events/reset',
      { method: 'POST' },
      token
    ),
};
