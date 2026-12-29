import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, X } from 'lucide-react';
import type { AuthTab } from '../types';
import { loginRequest, registerRequest } from '../utils/api';
import { VedrioBrand } from './VedrioLogo';

interface AuthModalProps {
  open: boolean;
  initialTab: AuthTab;
  onClose: () => void;
  onLoginSuccess: (token: string) => void;
  onRegisterWithToken: (token: string) => void;
  onNotify: (msg: string, type: 'success' | 'error' | 'info' | 'warning') => void;
}

export function AuthModal({
  open,
  initialTab,
  onClose,
  onLoginSuccess,
  onRegisterWithToken,
  onNotify,
}: AuthModalProps) {
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [alert, setAlert] = useState<{ msg: string; type: 'error' | 'success' } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Login form state
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');

  // Register form state
  const [regBusiness, setRegBusiness] = useState('');
  const [regUser, setRegUser] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setAlert(null);
      document.body.style.overflow = 'hidden';
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', onKey);
      return () => {
        window.removeEventListener('keydown', onKey);
        document.body.style.overflow = '';
      };
    }
  }, [open, initialTab, onClose]);

  const switchTab = (next: AuthTab, preserveAlert = false) => {
    setTab(next);
    if (!preserveAlert) setAlert(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const username = loginUser.trim();
    const password = loginPass.trim();
    if (!username || !password) {
      setAlert({ msg: 'Please enter both username and password.', type: 'error' });
      return;
    }

    setAlert(null);
    setSubmitting(true);
    try {
      const token = await loginRequest(username, password);
      onLoginSuccess(token || 'validated');
    } catch (err) {
      setAlert({
        msg: err instanceof Error ? err.message : 'Authentication failed.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const businessName = regBusiness.trim();
    const username = regUser.trim();
    const email = regEmail.trim();

    if (!username || !email || !regPass || !regConfirm) {
      setAlert({
        msg: 'Please fill in username, email, password, and confirm password.',
        type: 'error',
      });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAlert({ msg: 'Please enter a valid email address.', type: 'error' });
      return;
    }
    if (regPass.length < 6) {
      setAlert({ msg: 'Password must be at least 6 characters long.', type: 'error' });
      return;
    }
    if (regPass !== regConfirm) {
      setAlert({ msg: 'Passwords do not match. Please re-enter them.', type: 'error' });
      return;
    }

    setAlert(null);
    setSubmitting(true);
    try {
      const payload = {
        username,
        email,
        password: regPass,
        ...(businessName ? { businessName } : {}),
      };
      const token = await registerRequest(payload);
      if (token) {
        onRegisterWithToken(token);
      } else {
        setLoginUser(username);
        setLoginPass('');
        setRegBusiness('');
        setRegUser('');
        setRegEmail('');
        setRegPass('');
        setRegConfirm('');
        switchTab('login', true);
        setAlert({
          msg: 'Account created successfully! Please sign in with your new credentials.',
          type: 'success',
        });
        onNotify('Account created! Sign in to open your workspace.', 'success');
      }
    } catch (err) {
      setAlert({
        msg: err instanceof Error ? err.message : 'Unable to create account right now.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          {/* Blurred editorial backdrop matching vedrio.com #cats modal */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink/45 backdrop-blur-[7px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            className="vedrio-sheet relative z-10 w-full max-w-[470px] rounded-[24px] border border-ink/15 p-6 sm:p-8 shadow-[0_28px_80px_rgba(27,16,38,0.28)] my-auto"
          >
            <button
              type="button"
              aria-label="Close authentication modal"
              onClick={onClose}
              className="absolute top-5 right-5 h-9 w-9 inline-flex items-center justify-center rounded-full border border-ink/20 bg-white/80 text-ink hover:bg-lime hover:border-ink transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="text-center mb-5">
              <div className="inline-flex justify-center mb-3">
                <VedrioBrand subtitle="CRM" />
              </div>
              <h2
                id="auth-modal-title"
                className="font-display text-[26px] font-semibold uppercase tracking-[-0.025em] leading-tight text-ink"
              >
                {tab === 'login' ? 'Welcome back' : 'Create workspace'}
              </h2>
              <p className="text-[14px] text-soft mt-1">
                {tab === 'login'
                  ? 'Sign in to access your real-time leads dashboard.'
                  : 'Open your isolated Vedrio CRM portal in seconds.'}
              </p>
            </div>

            {/* Sliding lime pill tab switcher matching vedrio.com #pill */}
            <div
              className="vedrio-modal-pane relative grid grid-cols-2 p-1 rounded-full mb-5"
              role="tablist"
            >
              {(['login', 'register'] as const).map((key) => {
                const active = tab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchTab(key)}
                    className={`relative z-10 py-2.5 text-[13px] font-semibold uppercase tracking-[0.04em] rounded-full transition-colors cursor-pointer ${
                      active ? 'text-ink' : 'text-soft hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-tab-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 -z-10 rounded-full border border-ink/15 shadow-[0_4px_12px_rgba(27,16,38,0.12)]"
                        style={{
                          background: 'linear-gradient(#dcff6b, #c9f53b)',
                        }}
                      />
                    )}
                    {key === 'login' ? 'Sign In' : 'Create Account'}
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {alert && (
                <motion.div
                  key={alert.msg}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  role="alert"
                  className={`mb-4 px-3.5 py-2.5 border text-[13.5px] font-medium leading-snug ${
                    alert.type === 'success'
                      ? 'bg-lime/65 border-ink text-ink'
                      : 'bg-red-100 border-[#b3121a] text-[#7f1d1d]'
                  }`}
                >
                  {alert.msg}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {tab === 'login' ? (
                <motion.form
                  key="pane-login"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleLogin}
                  noValidate
                  className="space-y-3.5"
                >
                  <div>
                    <label
                      htmlFor="usr-input"
                      className="block font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1.5"
                    >
                      Username
                    </label>
                    <input
                      id="usr-input"
                      type="text"
                      autoComplete="username"
                      value={loginUser}
                      onChange={(e) => setLoginUser(e.target.value)}
                      placeholder="Enter your username"
                      className="vedrio-input"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pwd-input"
                      className="block font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1.5"
                    >
                      Password
                    </label>
                    <input
                      id="pwd-input"
                      type="password"
                      autoComplete="current-password"
                      value={loginPass}
                      onChange={(e) => setLoginPass(e.target.value)}
                      placeholder="Enter your password"
                      className="vedrio-input"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-vedrio btn-ink w-full mt-2"
                  >
                    {submitting ? 'Signing in...' : 'Sign In'}
                  </button>
                </motion.form>
              ) : (
                <motion.form
                  key="pane-register"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleRegister}
                  noValidate
                  className="space-y-3"
                >
                  <div>
                    <label
                      htmlFor="reg-business"
                      className="flex justify-between font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1"
                    >
                      <span>Business Name</span>
                      <span className="text-soft">optional</span>
                    </label>
                    <input
                      id="reg-business"
                      type="text"
                      autoComplete="organization"
                      value={regBusiness}
                      onChange={(e) => setRegBusiness(e.target.value)}
                      placeholder="e.g. Studio North"
                      className="vedrio-input"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-username"
                        className="block font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1"
                      >
                        Username
                      </label>
                      <input
                        id="reg-username"
                        type="text"
                        autoComplete="username"
                        value={regUser}
                        onChange={(e) => setRegUser(e.target.value)}
                        placeholder="Choose username"
                        className="vedrio-input"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1"
                      >
                        Email
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        autoComplete="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="vedrio-input"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1"
                      >
                        Password
                      </label>
                      <input
                        id="reg-password"
                        type="password"
                        autoComplete="new-password"
                        value={regPass}
                        onChange={(e) => setRegPass(e.target.value)}
                        placeholder="Min 6 chars"
                        className="vedrio-input"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-confirm"
                        className="block font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1"
                      >
                        Confirm
                      </label>
                      <input
                        id="reg-confirm"
                        type="password"
                        autoComplete="new-password"
                        value={regConfirm}
                        onChange={(e) => setRegConfirm(e.target.value)}
                        placeholder="Repeat password"
                        className="vedrio-input"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-vedrio btn-ink w-full mt-2"
                  >
                    {submitting ? 'Creating account...' : 'Create Account'}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full inline-flex items-center justify-center gap-1.5 font-mono text-[11.5px] uppercase tracking-[0.06em] text-soft hover:text-ink transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Vedrio CRM guide
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
