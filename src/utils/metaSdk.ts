import {
  isPlaceholder,
  META_API_VERSION,
  META_APP_ID,
  META_WA_CONFIG_ID,
  META_WA_SIGNUP_EXTRAS,
} from '../config';

interface FBLoginResponse {
  authResponse?: {
    code?: string;
    accessToken?: string;
  };
  status?: string;
}

interface FacebookSDK {
  init: (config: {
    appId: string;
    cookie: boolean;
    xfbml: boolean;
    version: string;
  }) => void;
  login: (
    callback: (response: FBLoginResponse) => void,
    options: {
      config_id: string;
      response_type: 'code';
      override_default_response_type: true;
      extras: Record<string, string>;
    }
  ) => void;
}

declare global {
  interface Window {
    FB?: FacebookSDK;
    fbAsyncInit?: () => void;
  }
}

let sdkLoadPromise: Promise<FacebookSDK> | null = null;

function isFacebookOrigin(origin: string): boolean {
  try {
    const hostname = new URL(origin).hostname.toLowerCase();
    return hostname === 'facebook.com' || hostname.endsWith('.facebook.com');
  } catch {
    return false;
  }
}

export function loadFacebookSdk(): Promise<FacebookSDK> {
  if (isPlaceholder(META_APP_ID)) {
    return Promise.reject(
      new Error('Set META_APP_ID in src/config.ts before connecting WhatsApp.')
    );
  }

  if (window.FB) {
    window.FB.init({
      appId: META_APP_ID,
      cookie: true,
      xfbml: true,
      version: META_API_VERSION,
    });
    return Promise.resolve(window.FB);
  }

  if (sdkLoadPromise) return sdkLoadPromise;

  sdkLoadPromise = new Promise<FacebookSDK>((resolve, reject) => {
    window.fbAsyncInit = () => {
      if (!window.FB) {
        reject(new Error('Meta JS SDK failed to initialize.'));
        return;
      }
      window.FB.init({
        appId: META_APP_ID,
        cookie: true,
        xfbml: true,
        version: META_API_VERSION,
      });
      resolve(window.FB);
    };

    const existing = document.getElementById('facebook-jssdk');
    if (existing) return;

    const script = document.createElement('script');
    script.id = 'facebook-jssdk';
    script.src = 'https://connect.facebook.net/en_US/sdk.js';
    script.async = true;
    script.defer = true;
    script.crossOrigin = 'anonymous';
    script.onerror = () => {
      sdkLoadPromise = null;
      reject(new Error('Failed to load Meta JS SDK (connect.facebook.net).'));
    };
    document.body.appendChild(script);
  });

  return sdkLoadPromise;
}

export interface WhatsAppSignupResult {
  code: string;
  wabaId: string | null;
  phoneNumberId: string | null;
}

/**
 * Launches WhatsApp Coexistence / Embedded Signup v4/v5.
 * Waits for BOTH the OAuth `code` from FB.login and `{ wabaId, phoneNumberId }`
 * from the verified facebook.com WA_EMBEDDED_SIGNUP postMessage event
 * (with a short fallback timeout if the message event does not arrive).
 */
export async function launchWhatsAppEmbeddedSignup(): Promise<WhatsAppSignupResult> {
  if (isPlaceholder(META_APP_ID) || isPlaceholder(META_WA_CONFIG_ID)) {
    throw new Error(
      'Set META_APP_ID and META_WA_CONFIG_ID in src/config.ts to enable WhatsApp signup.'
    );
  }

  const FB = await loadFacebookSdk();

  return new Promise<WhatsAppSignupResult>((resolve, reject) => {
    let settled = false;
    let code: string | null = null;
    let wabaId: string | null = null;
    let phoneNumberId: string | null = null;
    let sessionEventReceived = false;
    let fallbackTimer: number | null = null;

    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
    };

    const tryFinish = () => {
      if (settled) return;
      if (code && sessionEventReceived) {
        settled = true;
        cleanup();
        resolve({ code, wabaId, phoneNumberId });
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (!isFacebookOrigin(event.origin)) return;

      let payload: Record<string, unknown> | null = null;
      if (typeof event.data === 'string') {
        try {
          payload = JSON.parse(event.data) as Record<string, unknown>;
        } catch {
          return;
        }
      } else if (event.data && typeof event.data === 'object') {
        payload = event.data as Record<string, unknown>;
      }

      if (!payload || payload.type !== 'WA_EMBEDDED_SIGNUP') return;

      const evtName = payload.event;
      if (
        evtName === 'FINISH' ||
        evtName === 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING'
      ) {
        const data = (payload.data || {}) as Record<string, unknown>;
        const rawWabaId =
          data?.waba_id ||
          (Array.isArray(data?.messaging_account_ids)
            ? data.messaging_account_ids[0]
            : undefined);
        if (typeof rawWabaId === 'string' || typeof rawWabaId === 'number') {
          wabaId = String(rawWabaId);
        }
        const rawPhoneNumberId = data?.phone_number_id;
        if (
          typeof rawPhoneNumberId === 'string' ||
          typeof rawPhoneNumberId === 'number'
        ) {
          phoneNumberId = String(rawPhoneNumberId);
        }
        sessionEventReceived = true;
        tryFinish();
      } else if (evtName === 'CANCEL' || evtName === 'ERROR') {
        if (!settled) {
          settled = true;
          cleanup();
          reject(
            new Error(
              evtName === 'CANCEL'
                ? 'WhatsApp signup was cancelled.'
                : 'Meta reported an error during WhatsApp signup.'
            )
          );
        }
      }
    };

    window.addEventListener('message', onMessage);

    try {
      FB.login(
        (response) => {
          const authCode = response?.authResponse?.code;
          if (!authCode) {
            if (!settled) {
              settled = true;
              cleanup();
              reject(new Error('WhatsApp authorization was cancelled or returned no code.'));
            }
            return;
          }

          code = authCode;
          tryFinish();

          // Short fallback in case the WA_EMBEDDED_SIGNUP message arrives slightly after or not at all
          if (!settled && !sessionEventReceived) {
            fallbackTimer = window.setTimeout(() => {
              if (!settled && code) {
                settled = true;
                cleanup();
                resolve({ code, wabaId, phoneNumberId });
              }
            }, 2500);
          }
        },
        {
          config_id: META_WA_CONFIG_ID,
          response_type: 'code',
          override_default_response_type: true,
          extras: { ...META_WA_SIGNUP_EXTRAS },
        }
      );
    } catch (err) {
      if (!settled) {
        settled = true;
        cleanup();
        reject(
          err instanceof Error ? err : new Error('Failed to launch Meta Embedded Signup.')
        );
      }
    }
  });
}
