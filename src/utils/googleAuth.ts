interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdentityAccounts {
  id: {
    initialize: (config: {
      client_id: string;
      callback: (response: GoogleCredentialResponse) => void;
    }) => void;
    renderButton: (
      parent: HTMLElement,
      options: {
        type?: 'standard' | 'icon';
        theme?: 'outline' | 'filled_blue' | 'filled_black';
        size?: 'large' | 'medium' | 'small';
        text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
        shape?: 'rectangular' | 'pill';
        width?: number;
      }
    ) => void;
  };
}

declare global {
  interface Window {
    google?: {
      accounts?: GoogleIdentityAccounts;
    };
  }
}

let gsiPromise: Promise<GoogleIdentityAccounts> | null = null;

export function loadGoogleIdentityScript(): Promise<GoogleIdentityAccounts> {
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts);
  }
  if (gsiPromise) return gsiPromise;

  gsiPromise = new Promise<GoogleIdentityAccounts>((resolve, reject) => {
    const existing = document.getElementById('google-gsi-client');
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.google?.accounts?.id) resolve(window.google.accounts);
        else reject(new Error('Google Identity Services failed to load.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-gsi-client';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google.accounts);
      } else {
        gsiPromise = null;
        reject(new Error('Google Identity Services failed to initialize.'));
      }
    };
    script.onerror = () => {
      gsiPromise = null;
      reject(new Error('Could not load Google Sign-In script.'));
    };
    document.body.appendChild(script);
  });

  return gsiPromise;
}
