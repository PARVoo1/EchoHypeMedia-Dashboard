import { API_URL, AUTH_URL, META_AUTH_URL, REGISTER_URL } from '../config';
import type { AuthResponse, Lead, LeadStatus } from '../types';
import { getAuthHeaders } from './format';

export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized');
    this.name = 'UnauthorizedError';
  }
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as AuthResponse;
    if (data?.error) return data.error;
    if (data?.message) return data.message;
  } catch {
    // Non-JSON response; keep fallback
  }
  return fallback;
}

export async function loginRequest(username: string, password: string): Promise<string> {
  const res = await fetch(AUTH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  if (!res.ok) {
    const fallback = res.status === 401 ? 'Invalid username or password.' : 'Authentication failed.';
    const msg = res.status === 401 ? fallback : await parseErrorMessage(res, fallback);
    throw new Error(msg);
  }

  try {
    const data = (await res.json()) as AuthResponse;
    return data?.token || '';
  } catch {
    return '';
  }
}

export async function registerRequest(payload: {
  username: string;
  email: string;
  password: string;
  businessName?: string;
}): Promise<string> {
  const res = await fetch(REGISTER_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Unable to create account right now.'));
  }

  try {
    const data = (await res.json()) as AuthResponse;
    return data?.token || '';
  } catch {
    return '';
  }
}

export async function fetchLeadsRequest(filters: {
  status?: string;
  month?: string;
}): Promise<Lead[]> {
  const params: string[] = [];
  if (filters.status) params.push(`status=${encodeURIComponent(filters.status)}`);
  if (filters.month) params.push(`month=${encodeURIComponent(filters.month)}`);
  const url = params.length ? `${API_URL}?${params.join('&')}` : API_URL;

  const res = await fetch(url, { headers: getAuthHeaders() });
  if (res.status === 401 || res.status === 403) throw new UnauthorizedError();
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const data = await res.json();
  return Array.isArray(data) ? (data as Lead[]) : [];
}

export async function updateLeadStatusRequest(
  id: number | string,
  status: LeadStatus
): Promise<void> {
  const res = await fetch(`${API_URL}/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ status }),
  });

  if (res.status === 401 || res.status === 403) throw new UnauthorizedError();
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export async function connectMetaCodeRequest(code: string): Promise<void> {
  const res = await fetch(META_AUTH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ code }),
  });

  if (res.status === 401 || res.status === 403) throw new UnauthorizedError();
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to link Meta accounts.'));
  }
}
