export type LeadStatus = 'NEW' | 'CONTACTED' | 'DONE';
export type LeadChannel = 'WHATSAPP' | 'INSTAGRAM' | 'WEBSITE';

export interface AuthSession {
  token: string;
  username: string;
  email: string;
}

export interface Lead {
  id: number | string;
  name?: string | null;
  phoneNumber?: string | null;
  contactId?: string | null;
  externalContactId?: string | null;
  email?: string | null;
  businessName?: string | null;
  biggestChallenge?: string | null;
  channel?: LeadChannel | string | null;
  status: LeadStatus;
  aiPaused?: boolean;
  lastMessageAt?: string | null;
  createdAt: string;
}

export type MessageDirection = 'INBOUND' | 'OUTBOUND';
export type MessageSender = 'CUSTOMER' | 'DASHBOARD_HUMAN' | 'PHONE_APP_ECHO' | 'AI_BOT';

export interface MessageResponseDto {
  id: number | string;
  leadId?: number | string;
  direction: MessageDirection;
  sender?: MessageSender | string | null;
  senderType?: MessageSender | string | null;
  text?: string | null;
  content?: string | null;
  body?: string | null;
  templateName?: string | null;
  createdAt?: string | null;
  timestamp?: string | null;
}

export interface MetaStatusResponse {
  whatsappConnected: boolean;
  whatsappWabaId?: string | null;
  whatsappNumberId?: string | null;
  instagramConnected: boolean;
  instagramId?: string | null;
}

export type TemplateStatus = 'APPROVED' | 'PENDING' | 'REJECTED';
export type TemplateCategory = 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';

export interface WhatsAppTemplate {
  id?: string;
  name: string;
  category: TemplateCategory | string;
  language: string;
  status: TemplateStatus | string;
  bodyText?: string | null;
}

export interface CreateTemplateResponse {
  id?: string;
  name?: string;
  status?: string;
  category?: string;
  message?: string;
  [key: string]: unknown;
}

export type AuthTab = 'login' | 'register';
export type AuthView = 'login' | 'register' | 'verify-otp';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}
