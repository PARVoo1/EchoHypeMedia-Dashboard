import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BANNER_DISMISSED_KEY,
  buildMetaOAuthUrl,
  META_CONNECTED_KEY,
  SESSION_TOKEN_KEY,
} from './config';
import type { AuthTab, MetaConnectionState, ToastItem, ToastType } from './types';
import { connectMetaCodeRequest, UnauthorizedError } from './utils/api';
import { AuthModal } from './components/AuthModal';
import { Dashboard } from './components/Dashboard';
import { LandingPage } from './components/LandingPage';
import { ToastContainer } from './components/ToastContainer';

export default function App() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AuthTab>('login');
  const [highlightMetaGuide, setHighlightMetaGuide] = useState(false);
  const [metaState, setMetaState] = useState<MetaConnectionState>(() =>
    sessionStorage.getItem(META_CONNECTED_KEY) === 'true' ? 'connected' : 'idle'
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const processedCodeRef = useRef(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, type: ToastType = 'info', duration = 4500) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
      }
    },
    []
  );

  const handleLogout = useCallback(() => {
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
    sessionStorage.removeItem(META_CONNECTED_KEY);
    sessionStorage.removeItem(BANNER_DISMISSED_KEY);
    setMetaState('idle');
    setHighlightMetaGuide(false);
    setAuthed(false);
  }, []);

  const processMetaCode = useCallback(
    async (code: string) => {
      // Immediately clean ?code= from the URL so refreshing never resends it
      window.history.replaceState({}, document.title, window.location.pathname);

      setMetaState('connecting');
      notify('Linking your WhatsApp & Instagram accounts...', 'info', 3500);

      try {
        await connectMetaCodeRequest(code);
        sessionStorage.setItem(META_CONNECTED_KEY, 'true');
        sessionStorage.removeItem(BANNER_DISMISSED_KEY);
        setMetaState('connected');
        notify('Success! WhatsApp and Instagram are now connected to your profile.', 'success', 5500);
      } catch (err) {
        if (err instanceof UnauthorizedError) {
          handleLogout();
          return;
        }
        console.error('Meta connect error:', err);
        setMetaState('idle');
        notify(
          err instanceof Error ? err.message : 'Error connecting Meta. Please try again.',
          'error',
          5500
        );
      }
    },
    [handleLogout, notify]
  );

  const handleConnectMeta = useCallback(() => {
    window.location.href = buildMetaOAuthUrl();
  }, []);

  // Initial load routing & Meta OAuth ?code= check
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const hasToken = Boolean(sessionStorage.getItem(SESSION_TOKEN_KEY));

    if (hasToken) {
      setAuthed(true);
      if (code && !processedCodeRef.current) {
        processedCodeRef.current = true;
        processMetaCode(code);
      }
    } else {
      if (code) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      setAuthed(false);
    }

    setReady(true);
  }, [processMetaCode]);

  const handleOpenAuth = (tab: AuthTab) => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const handleLoginSuccess = (token: string) => {
    sessionStorage.setItem(SESSION_TOKEN_KEY, token || 'validated');
    setAuthModalOpen(false);
    setHighlightMetaGuide(false);
    setAuthed(true);
    notify('Signed in successfully. Welcome to Vedrio CRM!', 'success', 3500);

    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    if (code && !processedCodeRef.current) {
      processedCodeRef.current = true;
      processMetaCode(code);
    }
  };

  const handleRegisterWithToken = (token: string) => {
    sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    sessionStorage.removeItem(BANNER_DISMISSED_KEY);
    setAuthModalOpen(false);
    setHighlightMetaGuide(true);
    setAuthed(true);
    notify(
      'Account created! Next, connect your Meta accounts to start syncing leads.',
      'success',
      5500
    );
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-paper text-ink">
        <span className="h-3 w-3 bg-lime border border-ink animate-ping" aria-hidden="true" />
        <span className="font-mono text-xs uppercase tracking-[0.1em] text-soft">
          Loading Vedrio CRM...
        </span>
      </div>
    );
  }

  return (
    <>
      {authed ? (
        <Dashboard
          metaState={metaState}
          highlightMetaGuide={highlightMetaGuide}
          onClearMetaHighlight={() => setHighlightMetaGuide(false)}
          onConnectMeta={handleConnectMeta}
          onLogout={handleLogout}
          onNotify={notify}
        />
      ) : (
        <LandingPage onOpenAuth={handleOpenAuth} />
      )}

      <AuthModal
        open={authModalOpen}
        initialTab={authModalTab}
        onClose={() => setAuthModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        onRegisterWithToken={handleRegisterWithToken}
        onNotify={notify}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
