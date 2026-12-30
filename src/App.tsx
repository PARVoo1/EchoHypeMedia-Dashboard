import { useCallback, useEffect, useRef, useState } from 'react';
import { META_IG_REDIRECT_URI } from './config';
import type { AuthSession, AuthTab, AuthView, ToastItem, ToastType } from './types';
import { connectInstagramRequest, UnauthorizedError } from './utils/api';
import {
  clearStoredSession,
  getStoredSession,
  saveStoredSession,
} from './utils/format';
import { AuthModal } from './components/AuthModal';
import { Dashboard } from './components/Dashboard';
import { LandingPage } from './components/LandingPage';
import { ToastContainer } from './components/ToastContainer';

export default function App() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalView, setAuthModalView] = useState<AuthView>('login');
  const [authInitialAlert, setAuthInitialAlert] = useState<{
    msg: string;
    type: 'error' | 'success';
  } | null>(null);

  const [connectingIg, setConnectingIg] = useState(false);
  const [metaRefreshKey, setMetaRefreshKey] = useState(0);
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
    clearStoredSession();
    setSession(null);
    setAuthInitialAlert(null);
  }, []);

  const handleUnauthorized = useCallback(() => {
    clearStoredSession();
    setSession(null);
    setAuthModalView('login');
    setAuthInitialAlert({
      msg: 'Session expired, please sign in again.',
      type: 'error',
    });
    setAuthModalOpen(true);
    notify('Session expired, please sign in again.', 'warning', 5000);
  }, [notify]);

  const processInstagramCode = useCallback(
    async (rawCode: string) => {
      // Clean URL immediately so refreshing does not resend the OAuth code
      window.history.replaceState({}, document.title, window.location.pathname);

      const cleanCode = rawCode.replace(/#_$/, '').trim();
      if (!cleanCode) return;

      setConnectingIg(true);
      notify('Linking your Instagram account...', 'info', 3500);

      try {
        await connectInstagramRequest({
          code: cleanCode,
          redirectUri: META_IG_REDIRECT_URI,
        });
        notify('Instagram account connected successfully!', 'success', 5500);
        setMetaRefreshKey((k) => k + 1);
      } catch (err) {
        if (err instanceof UnauthorizedError) {
          handleUnauthorized();
          return;
        }
        notify(
          err instanceof Error ? err.message : 'Failed to connect Instagram account.',
          'error',
          5500
        );
      } finally {
        setConnectingIg(false);
      }
    },
    [handleUnauthorized, notify]
  );

  // Initial load: restore { token, username, email } from localStorage & handle Instagram ?code=
  useEffect(() => {
    const stored = getStoredSession();
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');

    if (stored) {
      setSession(stored);
      if (code && !processedCodeRef.current) {
        processedCodeRef.current = true;
        processInstagramCode(code);
      }
    } else {
      if (code) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      setSession(null);
    }

    setReady(true);
  }, [processInstagramCode]);

  const handleOpenAuth = (tab: AuthTab) => {
    setAuthInitialAlert(null);
    setAuthModalView(tab);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (
    nextSession: AuthSession,
    options?: { isNewSignup?: boolean }
  ) => {
    saveStoredSession(nextSession);
    setSession(nextSession);
    setAuthModalOpen(false);
    setAuthInitialAlert(null);
    notify(
      options?.isNewSignup
        ? 'Email verified! Welcome to Vedrio CRM.'
        : 'Signed in successfully. Welcome back!',
      'success',
      4000
    );

    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    if (code && !processedCodeRef.current) {
      processedCodeRef.current = true;
      processInstagramCode(code);
    }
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
      {session ? (
        <Dashboard
          session={session}
          metaRefreshKey={metaRefreshKey}
          connectingIg={connectingIg}
          onUnauthorized={handleUnauthorized}
          onLogout={handleLogout}
          onNotify={notify}
        />
      ) : (
        <LandingPage onOpenAuth={handleOpenAuth} />
      )}

      <AuthModal
        open={authModalOpen}
        initialView={authModalView}
        initialAlert={authInitialAlert}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        onNotify={notify}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
