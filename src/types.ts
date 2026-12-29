export type LeadStatus = 'NEW' | 'CONTACTED' | 'DONE';

export interface Lead {
  id: number | string;
  name?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  businessName?: string | null;
  biggestChallenge?: string | null;
  status: LeadStatus;
  createdAt: string;
}

export type MetaConnectionState = 'idle' | 'connecting' | 'connected';

export type AuthTab = 'login' | 'register';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

export interface AuthResponse {
  token?: string;
  error?: string;
  message?: string;
}
