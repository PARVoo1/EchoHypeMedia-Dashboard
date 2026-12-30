import { API_BASE } from '../config';
import type {
  AuthSession,
  CreateTemplateResponse,
  Lead,
  LeadStatus,
  MessageResponseDto,
  MetaStatusResponse,
  TemplateCategory,
  WhatsAppTemplate,
} from '../types';
import { getAuthHeaders } from './format';

export class UnauthorizedError extends Error {
  constructor(message = 'Session expired, please sign in again.') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export class VerificationRequiredError extends Error {
  email: string;
  constructor(message: string, email: string) {
    super(message);
    this.name = 'VerificationRequiredError';
    this.email = email;
  }
}

export class ApiError extends Error {
  status: number;
  code?: string | number;
  data?: Record<string, unknown>;

  constructor(
    message: string,
    status: number,
    code?: string | number,
    data?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

async function readJsonSafe(res: Response): Promise<Record<string, unknown> | null> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function extractErrorMessage(data: Record<string, unknown> | null, fallback: string): string {
  if (!data) return fallback;
  if (typeof data.error === 'string' && data.error.trim()) return data.error;
  if (typeof data.message === 'string' && data.message.trim()) return data.message;
  return fallback;
}

function extractAuthSession(
  data: Record<string, unknown> | null,
  fallbackUser = '',
  fallbackEmail = ''
): AuthSession {
  const token = typeof data?.token === 'string' ? data.token : '';
  if (!token) {
    throw new Error('Authentication succeeded without a token. Please try again.');
  }
  return {
    token,
    username: typeof data?.username === 'string' ? data.username : fallbackUser,
    email: typeof data?.email === 'string' ? data.email : fallbackEmail,
  };
}

// ─── AUTH ENDPOINTS ─────────────────────────────────────────────

export async function loginRequest(identifier: string, password: string): Promise<AuthSession> {
  const res = await fetch(`${API_BASE}/api/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password }),
  });

  const data = await readJsonSafe(res);

  if (res.status === 403 && data?.requiresVerification === true) {
    const email = typeof data.email === 'string' && data.email.trim()
      ? data.email.trim()
      : identifier.includes('@')
      ? identifier.trim()
      : '';
    throw new VerificationRequiredError(
      extractErrorMessage(data, 'Please verify your email address before signing in.'),
      email
    );
  }

  if (!res.ok) {
    throw new ApiError(
      extractErrorMessage(
        data,
        res.status === 401 ? 'Invalid email/username or password.' : 'Sign in failed.'
      ),
      res.status
    );
  }

  return extractAuthSession(data, identifier, identifier.includes('@') ? identifier : '');
}

export async function registerRequest(payload: {
  username: string;
  email: string;
  password: string;
}): Promise<{ message: string; email: string }> {
  const res = await fetch(`${API_BASE}/api/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await readJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(
      extractErrorMessage(data, 'Unable to create account right now.'),
      res.status
    );
  }

  return {
    message:
      typeof data?.message === 'string' && data.message.trim()
        ? data.message
        : 'Account created! Enter the 6-digit verification code sent to your email.',
    email: typeof data?.email === 'string' && data.email.trim() ? data.email : payload.email,
  };
}

export async function verifyOtpRequest(email: string, otp: string): Promise<AuthSession> {
  const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp }),
  });

  const data = await readJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(
      extractErrorMessage(data, 'Invalid or expired verification code.'),
      res.status
    );
  }

  return extractAuthSession(data, '', email);
}

export async function resendOtpRequest(email: string): Promise<string> {
  const res = await fetch(`${API_BASE}/api/auth/resend-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });

  const data = await readJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(
      extractErrorMessage(data, 'Unable to resend verification code right now.'),
      res.status
    );
  }

  return typeof data?.message === 'string' && data.message.trim()
    ? data.message
    : 'A fresh verification code has been sent to your email.';
}

export async function googleSignInRequest(idToken: string): Promise<AuthSession> {
  const res = await fetch(`${API_BASE}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });

  const data = await readJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(
      extractErrorMessage(data, 'Google sign-in failed. Please try again.'),
      res.status
    );
  }

  return extractAuthSession(data);
}

// ─── PROTECTED API HELPER ───────────────────────────────────────

async function protectedFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...getAuthHeaders(),
      ...(init.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new UnauthorizedError();
  }

  return res;
}

// ─── META INTEGRATIONS ENDPOINTS ────────────────────────────────

export async function fetchMetaStatusRequest(): Promise<MetaStatusResponse> {
  const res = await protectedFetch('/api/meta/status');
  const data = await readJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(extractErrorMessage(data, 'Could not load Meta status.'), res.status);
  }
  return {
    whatsappConnected: Boolean(data?.whatsappConnected),
    whatsappWabaId: typeof data?.whatsappWabaId === 'string' ? data.whatsappWabaId : null,
    whatsappNumberId: typeof data?.whatsappNumberId === 'string' ? data.whatsappNumberId : null,
    instagramConnected: Boolean(data?.instagramConnected),
    instagramId: typeof data?.instagramId === 'string' ? data.instagramId : null,
  };
}

export async function connectWhatsAppRequest(payload: {
  code: string;
  wabaId?: string | null;
  phoneNumberId?: string | null;
}): Promise<Record<string, unknown> | null> {
  const res = await protectedFetch('/api/meta/connect/whatsapp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await readJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(
      extractErrorMessage(data, 'Failed to connect WhatsApp Business account.'),
      res.status
    );
  }
  return data;
}

export async function connectInstagramRequest(payload: {
  code: string;
  redirectUri: string;
}): Promise<Record<string, unknown> | null> {
  const res = await protectedFetch('/api/meta/connect/instagram', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await readJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(
      extractErrorMessage(data, 'Failed to connect Instagram account.'),
      res.status
    );
  }
  return data;
}

// ─── LEADS & MESSAGES ENDPOINTS ─────────────────────────────────

export async function fetchLeadsRequest(filters: {
  status?: string;
  month?: string;
}): Promise<Lead[]> {
  const params: string[] = [];
  if (filters.status) params.push(`status=${encodeURIComponent(filters.status)}`);
  if (filters.month) params.push(`month=${encodeURIComponent(filters.month)}`);
  const query = params.length ? `?${params.join('&')}` : '';

  const res = await protectedFetch(`/api/leads${query}`);
  if (!res.ok) {
    const data = await readJsonSafe(res);
    throw new ApiError(extractErrorMessage(data, `HTTP ${res.status}`), res.status);
  }
  const body = await res.json();
  if (!Array.isArray(body)) return [];
  return (body as Lead[]).map((raw) => ({
    ...raw,
    contactId: raw.externalContactId || raw.contactId || raw.phoneNumber || null,
  }));
}

export async function updateLeadStatusRequest(
  id: number | string,
  status: LeadStatus
): Promise<void> {
  const res = await protectedFetch(`/api/leads/${encodeURIComponent(String(id))}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const data = await readJsonSafe(res);
    throw new ApiError(
      extractErrorMessage(data, 'Failed to update lead status.'),
      res.status
    );
  }
}

export async function fetchLeadMessagesRequest(
  id: number | string
): Promise<MessageResponseDto[]> {
  const res = await protectedFetch(`/api/leads/${encodeURIComponent(String(id))}/messages`);
  if (!res.ok) {
    const data = await readJsonSafe(res);
    throw new ApiError(
      extractErrorMessage(data, 'Failed to load conversation messages.'),
      res.status
    );
  }
  const body = await res.json();
  return Array.isArray(body) ? (body as MessageResponseDto[]) : [];
}

export async function sendLeadReplyRequest(
  id: number | string,
  payload: { text: string } | { templateName: string; languageCode: string }
): Promise<MessageResponseDto> {
  const res = await protectedFetch(`/api/leads/${encodeURIComponent(String(id))}/reply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await readJsonSafe(res);
  if (!res.ok) {
    const code =
      typeof data?.code === 'number' || typeof data?.code === 'string'
        ? data.code
        : typeof data?.errorCode === 'number' || typeof data?.errorCode === 'string'
        ? data.errorCode
        : undefined;
    throw new ApiError(
      extractErrorMessage(data, 'Failed to send reply.'),
      res.status,
      code,
      data || undefined
    );
  }
  return (data || {}) as unknown as MessageResponseDto;
}

// ─── WHATSAPP TEMPLATES ENDPOINTS ───────────────────────────────

export async function fetchWhatsAppTemplatesRequest(): Promise<WhatsAppTemplate[]> {
  const res = await protectedFetch('/api/whatsapp/templates');
  if (!res.ok) {
    const data = await readJsonSafe(res);
    throw new ApiError(
      extractErrorMessage(data, 'Failed to load WhatsApp templates.'),
      res.status
    );
  }
  const body = await res.json();
  if (Array.isArray(body)) return body as WhatsAppTemplate[];
  if (body && typeof body === 'object' && Array.isArray((body as { data?: unknown }).data)) {
    return (body as { data: WhatsAppTemplate[] }).data;
  }
  return [];
}

export async function createWhatsAppTemplateRequest(payload: {
  name: string;
  category: TemplateCategory;
  language: string;
  bodyText: string;
}): Promise<CreateTemplateResponse> {
  const res = await protectedFetch('/api/whatsapp/templates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await readJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(
      extractErrorMessage(data, 'Failed to create WhatsApp template.'),
      res.status
    );
  }
  return (data || {}) as CreateTemplateResponse;
}
