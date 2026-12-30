import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, MailCheck, RefreshCw, X } from 'lucide-react';
import { GOOGLE_CLIENT_ID, isPlaceholder } from '../config';
import type { AuthSession, AuthTab, AuthView, ToastType } from '../types';
import {
  googleSignInRequest,
  loginRequest,
  registerRequest,
  resendOtpRequest,
  VerificationRequiredError,
  verifyOtpRequest,
} from '../utils/api';
import { loadGoogleIdentityScript } from '../utils/googleAuth';
import { VedrioBrand } from './VedrioLogo';

interface AuthModalProps {
  open: boolean;
  initialView: AuthView;
  initialAlert?: { msg: string; type: 'error' | 'success' } | null;
  onClose: () => void;
  onAuthSuccess: (session: AuthSession, options?: { isNewSignup?: boolean }) => void;
  onNotify: (msg: string, type: ToastType) => void;
}

const USERNAME_REGEX = /^[a-z0-9._-]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthModal({
  open,
  initialView,
  initialAlert = null,
  onClose,
  onAuthSuccess,
  onNotify,
}: AuthModalProps) {
  const [view, setView] = useState<AuthView>(initialView);
  const [alert, setAlert] = useState<{ msg: string; type: 'error' | 'success' } | null>(
    initialAlert
  );
  const [submitting, setSubmitting] = useState(false);

  // Login form state
  const [identifier, setIdentifier] = useState('');
  const [loginPass, setLoginPass] = useState('');

  // Register form state
  const [regUser, setRegUser] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');

  // OTP Verification state
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  // Google Sign-In ref
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const googleConfigured = !isPlaceholder(GOOGLE_CLIENT_ID);

  useEffect(() => {
    if (!open) return;
    setView(initialView);
    setAlert(initialAlert);
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, initialView, initialAlert, onClose]);

  // 60-second Resend OTP countdown
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  // Mount Google Identity Services button when configured and on login/register view
  useEffect(() => {
    if (!open || view === 'verify-otp' || !googleConfigured) return;
    let cancelled = false;

    loadGoogleIdentityScript()
      .then((accounts) => {
        if (cancelled || !googleBtnRef.current) return;
        accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (response) => {
            if (!response.credential) {
              setAlert({ msg: 'Google did not return a sign-in credential.', type: 'error' });
              return;
            }
            setAlert(null);
            setSubmitting(true);
            try {
              const session = await googleSignInRequest(response.credential);
              onAuthSuccess(session);
            } catch (err) {
              setAlert({
                msg: err instanceof Error ? err.message : 'Google sign-in failed.',
                type: 'error',
              });
            } finally {
              setSubmitting(false);
            }
          },
        });
        googleBtnRef.current.innerHTML = '';
        accounts.id.renderButton(googleBtnRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: 360,
        });
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Google GSI error:', err);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, view, googleConfigured, onAuthSuccess]);

  const switchTab = (next: AuthTab) => {
    setView(next);
    setAlert(null);
  };

  const enterOtpScreen = (email: string, message: string) => {
    setOtpEmail(email);
    setOtpCode('');
    setView('verify-otp');
    setAlert({ msg: message, type: 'success' });
    setResendCooldown(60);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const idVal = identifier.trim();
    const pwdVal = loginPass;
    if (!idVal || !pwdVal) {
      setAlert({ msg: 'Please enter your email or username and password.', type: 'error' });
      return;
    }

    setAlert(null);
    setSubmitting(true);
    try {
      const session = await loginRequest(idVal, pwdVal);
      onAuthSuccess(session);
    } catch (err) {
      if (err instanceof VerificationRequiredError) {
        enterOtpScreen(err.email, err.message);
        onNotify('Email verification required. Enter the 6-digit OTP code.', 'warning');
        return;
      }
      setAlert({
        msg: err instanceof Error ? err.message : 'Sign in failed.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const username = regUser.trim().toLowerCase();
    const email = regEmail.trim().toLowerCase();
    const password = regPass;

    if (!username || !email || !password) {
      setAlert({ msg: 'Please fill in username, email, and password.', type: 'error' });
      return;
    }
    if (username.length < 3 || !USERNAME_REGEX.test(username)) {
      setAlert({
        msg: 'Username must be at least 3 characters and use only lowercase letters, numbers, dots, underscores, or hyphens.',
        type: 'error',
      });
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      setAlert({ msg: 'Please enter a valid email address.', type: 'error' });
      return;
    }
    if (password.length < 8) {
      setAlert({ msg: 'Password must be at least 8 characters long.', type: 'error' });
      return;
    }

    setAlert(null);
    setSubmitting(true);
    try {
      const result = await registerRequest({ username, email, password });
      setRegPass('');
      enterOtpScreen(result.email, result.message);
      onNotify('Account created! Check your email for the 6-digit OTP code.', 'success');
    } catch (err) {
      setAlert({
        msg: err instanceof Error ? err.message : 'Unable to create account right now.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = otpEmail.trim().toLowerCase();
    const otp = otpCode.replace(/\D/g, '').trim();

    if (!email || !EMAIL_REGEX.test(email)) {
      setAlert({ msg: 'Please enter the email address associated with your account.', type: 'error' });
      return;
    }
    if (otp.length !== 6) {
      setAlert({ msg: 'Please enter the 6-digit verification code.', type: 'error' });
      return;
    }

    setAlert(null);
    setSubmitting(true);
    try {
      const session = await verifyOtpRequest(email, otp);
      onAuthSuccess(session, { isNewSignup: true });
    } catch (err) {
      setAlert({
        msg: err instanceof Error ? err.message : 'Invalid or expired OTP code.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    const email = otpEmail.trim().toLowerCase();
    if (!email || !EMAIL_REGEX.test(email)) {
      setAlert({ msg: 'Enter a valid email address to resend the OTP.', type: 'error' });
      return;
    }
    if (resendCooldown > 0 || resending) return;

    setAlert(null);
    setResending(true);
    try {
      const msg = await resendOtpRequest(email);
      setResendCooldown(60);
      setAlert({ msg, type: 'success' });
      onNotify('New OTP code sent to your email.', 'info');
    } catch (err) {
      setAlert({
        msg: err instanceof Error ? err.message : 'Could not resend OTP.',
        type: 'error',
      });
    } finally {
      setResending(false);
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
                className="font-display text-[25px] font-semibold uppercase tracking-[-0.025em] leading-tight text-ink"
              >
                {view === 'login'
                  ? 'Welcome back'
                  : view === 'register'
                  ? 'Create workspace'
                  : 'Verify email'}
              </h2>
              <p className="text-[13.5px] text-soft mt-1">
                {view === 'login'
                  ? 'Sign in with your email, username, or Google.'
                  : view === 'register'
                  ? 'Create your tenant account. We will send a 6-digit OTP to verify.'
                  : 'Enter the 6-digit verification code sent to your inbox.'}
              </p>
            </div>

            {view !== 'verify-otp' && (
              <div
                className="vedrio-modal-pane relative grid grid-cols-2 p-1 rounded-full mb-5"
                role="tablist"
              >
                {(['login', 'register'] as const).map((key) => {
                  const active = view === key;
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
                      {key === 'login' ? 'Sign In' : 'Sign Up'}
                    </button>
                  );
                })}
              </div>
            )}

            <AnimatePresence mode="wait">
              {alert && (
                <motion.div
                  key={alert.msg}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  role="alert"
                  className={`mb-4 px-3.5 py-2.5 border text-[13px] font-medium leading-snug ${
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
              {view === 'login' ? (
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
                      htmlFor="login-identifier"
                      className="block font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1.5"
                    >
                      Email or Username
                    </label>
                    <input
                      id="login-identifier"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="you@company.com or username"
                      className="vedrio-input"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1.5"
                    >
                      Password
                    </label>
                    <input
                      id="login-password"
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
              ) : view === 'register' ? (
                <motion.form
                  key="pane-register"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleRegister}
                  noValidate
                  className="space-y-3.5"
                >
                  <div>
                    <label
                      htmlFor="reg-username"
                      className="flex justify-between font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1"
                    >
                      <span>Username</span>
                      <span className="text-soft">a-z, 0-9, . _ -</span>
                    </label>
                    <input
                      id="reg-username"
                      type="text"
                      autoComplete="username"
                      value={regUser}
                      onChange={(e) => setRegUser(e.target.value)}
                      placeholder="e.g. studio_north"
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

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="flex justify-between font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1"
                    >
                      <span>Password</span>
                      <span className="text-soft">min 8 chars</span>
                    </label>
                    <input
                      id="reg-password"
                      type="password"
                      autoComplete="new-password"
                      value={regPass}
                      onChange={(e) => setRegPass(e.target.value)}
                      placeholder="Create a strong password"
                      className="vedrio-input"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-vedrio btn-ink w-full mt-2"
                  >
                    {submitting ? 'Creating account...' : 'Create Account'}
                  </button>
                </motion.form>
              ) : (
                <motion.form
                  key="pane-otp"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleVerifyOtp}
                  noValidate
                  className="space-y-4"
                >
                  <div className="flex items-center gap-3 bg-white/80 border border-ink/20 px-3.5 py-2.5 text-[13px]">
                    <MailCheck className="h-5 w-5 text-plum shrink-0" />
                    <span className="text-soft">
                      Code sent to{' '}
                      <strong className="text-ink font-semibold break-all">
                        {otpEmail || 'your email'}
                      </strong>
                    </span>
                  </div>

                  <div>
                    <label
                      htmlFor="otp-email"
                      className="block font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1"
                    >
                      Email
                    </label>
                    <input
                      id="otp-email"
                      type="email"
                      autoComplete="email"
                      value={otpEmail}
                      onChange={(e) => setOtpEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="vedrio-input"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="otp-code"
                      className="block font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1"
                    >
                      6-Digit OTP Code
                    </label>
                    <input
                      id="otp-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="vedrio-input font-dot text-[28px] tracking-[0.35em] text-center font-bold py-2.5"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-vedrio btn-ink w-full"
                  >
                    {submitting ? 'Verifying...' : 'Verify & Enter Dashboard'}
                  </button>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => switchTab('login')}
                      className="font-mono text-[11px] uppercase tracking-[0.06em] text-soft hover:text-ink cursor-pointer"
                    >
                      &larr; Back to Sign In
                    </button>

                    <button
                      type="button"
                      disabled={resendCooldown > 0 || resending}
                      onClick={handleResendOtp}
                      className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] font-semibold text-plum hover:text-ink disabled:text-soft disabled:cursor-not-allowed cursor-pointer"
                    >
                      <RefreshCw className={`h-3 w-3 ${resending ? 'animate-spin' : ''}`} />
                      {resendCooldown > 0
                        ? `Resend in ${resendCooldown}s`
                        : resending
                        ? 'Sending...'
                        : 'Resend OTP'}
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Google Sign-In section */}
            {view !== 'verify-otp' && (
              <div className="mt-5 pt-4 border-t border-ink/15">
                <p className="text-center font-mono text-[10.5px] uppercase tracking-[0.08em] text-soft mb-3">
                  Or continue with Google
                </p>
                {googleConfigured ? (
                  <div className="flex justify-center min-h-[44px]" ref={googleBtnRef} />
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onNotify(
                        'Paste your GOOGLE_CLIENT_ID in src/config.ts to enable Google Sign-In.',
                        'warning'
                      )
                    }
                    className="w-full flex items-center justify-center gap-2.5 bg-white border border-ink/25 hover:border-ink py-2.5 px-4 text-[13.5px] font-semibold text-ink transition-colors cursor-pointer"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    Sign in with Google
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="mt-4 w-full inline-flex items-center justify-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-soft hover:text-ink transition-colors cursor-pointer"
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
