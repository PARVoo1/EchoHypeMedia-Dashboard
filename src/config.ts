// ─── CENTRALIZED RUNTIME CONFIGURATION ─────────────────────────
// Paste your real Meta & Google client IDs below before deploying.
// NEVER put app secrets, access tokens, or client secrets in this file.

export const API_BASE = 'https://lead-management-fysh.onrender.com';

// Meta App & Embedded Signup configuration (WhatsApp Coexistence v4/v5)
export const META_APP_ID = '28608669255412912';
export const META_WA_CONFIG_ID = '1564160896777123';
export const META_API_VERSION = 'v27.0';

// Embedded Signup v5 enables Coexistence by default and ignores sessionInfoVersion & featureType
export const META_WA_SIGNUP_EXTRAS = {
  version: 'v5',
} as const;

// Instagram Unified Login (separate flow from WhatsApp Embedded Signup)
export const META_IG_REDIRECT_URI = 'https://app.vedrio.com/';
export const META_IG_CONFIG_ID = '3656680411170585';
export const META_IG_LOGIN_URL =
  `https://www.facebook.com/dialog/oauth?client_id=${encodeURIComponent(META_APP_ID)}&config_id=${encodeURIComponent(META_IG_CONFIG_ID)}&redirect_uri=${encodeURIComponent(META_IG_REDIRECT_URI)}&response_type=code&override_default_response_type=true&display=page&prompt=login`;
// Google Identity Services Client ID
export const GOOGLE_CLIENT_ID = '240152168334-ug19vmn1o4mistm3ruk6vlr1ua2uh07r.apps.googleusercontent.com';

// Storage keys & refresh cadence
export const AUTH_STORAGE_KEY = 'vedrioAuth';
export const REFRESH_INTERVAL = 30;

export function isPlaceholder(value: string): boolean {
  const trimmed = value.trim();
  return !trimmed || trimmed.startsWith('<YOUR_');
}
