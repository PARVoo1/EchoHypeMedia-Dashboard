// ─── CORE ENGINE CONFIGURATION ─────────────────────────────────
// Keep API contracts and Meta OAuth parameters cleanly grouped here
// so updating environments or scopes never requires hunting through UI code.

export const API_BASE = 'https://lead-management-fysh.onrender.com/api';
export const API_URL = `${API_BASE}/leads`;
export const AUTH_URL = `${API_BASE}/auth`;
export const REGISTER_URL = `${API_BASE}/auth/register`;
export const META_AUTH_URL = `${API_BASE}/meta/connect`;

// Meta OAuth configuration
export const META_APP_ID = '28608669255412912';
export const META_REDIRECT_URI = 'https://app.vedrio.com/';
export const META_OAUTH_VER = 'v19.0';
export const META_SCOPES = [
  'instagram_basic',
  'instagram_manage_messages',
  'whatsapp_business_management',
  'whatsapp_business_messaging',
].join(',');

// Storage keys & refresh cadence
export const SESSION_TOKEN_KEY = 'dashboardToken';
export const META_CONNECTED_KEY = 'vedrioMetaConnected';
export const BANNER_DISMISSED_KEY = 'vedrioMetaBannerDismissed';
export const REFRESH_INTERVAL = 30;

export function buildMetaOAuthUrl(): string {
  return (
    `https://www.facebook.com/${META_OAUTH_VER}/dialog/oauth` +
    `?client_id=${encodeURIComponent(META_APP_ID)}` +
    `&redirect_uri=${encodeURIComponent(META_REDIRECT_URI)}` +
    `&response_type=code` +
    `&scope=${encodeURIComponent(META_SCOPES)}`
  );
}
