import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  HelpCircle,
  LogOut,
  MessageSquare,
  Phone,
  RefreshCw,
  X,
} from 'lucide-react';
import { BANNER_DISMISSED_KEY, REFRESH_INTERVAL } from '../config';
import type { Lead, LeadStatus, MetaConnectionState, ToastType } from '../types';
import {
  fetchLeadsRequest,
  UnauthorizedError,
  updateLeadStatusRequest,
} from '../utils/api';
import { formatDate, getMonthOptions, isToday, MONTH_NAMES } from '../utils/format';
import { GuideDrawer } from './GuideDrawer';
import { VedrioBrand } from './VedrioLogo';

interface DashboardProps {
  metaState: MetaConnectionState;
  highlightMetaGuide: boolean;
  onClearMetaHighlight: () => void;
  onConnectMeta: () => void;
  onLogout: () => void;
  onNotify: (msg: string, type: ToastType) => void;
}

const STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  DONE: 'Done',
};

const STATUS_STYLES: Record<LeadStatus, string> = {
  NEW: 'bg-lime text-ink border-ink',
  CONTACTED: 'bg-plum text-paper border-plum',
  DONE: 'bg-ink text-lime border-ink',
};

export function Dashboard({
  metaState,
  highlightMetaGuide,
  onClearMetaHighlight,
  onConnectMeta,
  onLogout,
  onNotify,
}: DashboardProps) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [countdown, setCountdown] = useState(REFRESH_INTERVAL);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(() => {
    if (highlightMetaGuide) return false;
    return sessionStorage.getItem(BANNER_DISMISSED_KEY) === 'true';
  });

  const countdownRef = useRef(REFRESH_INTERVAL);
  const filtersRef = useRef({ status: filterStatus, month: filterMonth });
  filtersRef.current = { status: filterStatus, month: filterMonth };

  // Un-dismiss banner whenever Meta newly connects or registration highlights it
  useEffect(() => {
    if (highlightMetaGuide || metaState === 'connected') {
      setBannerDismissed(false);
    }
  }, [highlightMetaGuide, metaState]);

  const loadLeads = useCallback(
    async (opts?: { status?: string; month?: string; silent?: boolean }) => {
      const s = opts?.status ?? filtersRef.current.status;
      const m = opts?.month ?? filtersRef.current.month;
      try {
        const data = await fetchLeadsRequest({ status: s, month: m });
        setLeads(data);
        countdownRef.current = REFRESH_INTERVAL;
        setCountdown(REFRESH_INTERVAL);
      } catch (err) {
        if (err instanceof UnauthorizedError) {
          onLogout();
          return;
        }
        console.error('Failed to load leads:', err);
        if (!opts?.silent) {
          onNotify('Could not refresh leads. Retrying automatically.', 'error');
        }
      } finally {
        setLoading(false);
      }
    },
    [onLogout, onNotify]
  );

  // Initial fetch & filter change fetch
  useEffect(() => {
    loadLeads({ status: filterStatus, month: filterMonth });
  }, [filterStatus, filterMonth, loadLeads]);

  // 30-second live auto-refresh countdown
  useEffect(() => {
    const timer = window.setInterval(() => {
      countdownRef.current -= 1;
      setCountdown(countdownRef.current);
      if (countdownRef.current <= 0) {
        countdownRef.current = REFRESH_INTERVAL;
        setCountdown(REFRESH_INTERVAL);
        loadLeads({ silent: true });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [loadLeads]);

  const handleStatusChange = async (id: number | string, nextStatus: LeadStatus) => {
    // Optimistic UI update
    setLeads((prev) =>
      prev.map((lead) => (lead.id === id ? { ...lead, status: nextStatus } : lead))
    );
    try {
      await updateLeadStatusRequest(id, nextStatus);
      onNotify(`Lead status updated to ${STATUS_LABELS[nextStatus]}.`, 'success');
      await loadLeads({ silent: true });
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onLogout();
        return;
      }
      console.error('Failed to update status:', err);
      onNotify('Failed to update lead status. Please try again.', 'error');
      await loadLeads({ silent: true });
    }
  };

  const dismissBanner = () => {
    sessionStorage.setItem(BANNER_DISMISSED_KEY, 'true');
    setBannerDismissed(true);
    onClearMetaHighlight();
  };

  const monthOptions = useMemo(() => getMonthOptions(leads), [leads]);

  const stats = useMemo(() => {
    const now = new Date();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();

    const total = leads.length;
    const newCount = leads.filter((l) => l.status === 'NEW').length;
    const monthCount = leads.filter((l) => {
      const d = new Date(l.createdAt);
      return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
    }).length;
    const converted = leads.filter((l) => l.status === 'DONE').length;
    const rate = total > 0 ? Math.round((converted / total) * 100) : 0;

    return {
      total,
      newCount,
      monthCount,
      monthLabel: `${MONTH_NAMES[thisMonth]} ${thisYear}`,
      rate,
    };
  }, [leads]);

  const isConnected = metaState === 'connected';
  const isConnecting = metaState === 'connecting';

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      {/* ── STICKY EDITORIAL WORKSPACE HEADER ────────────────────── */}
      <header className="sticky top-0 z-40 bg-paper border-b-2 border-ink">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <VedrioBrand subtitle="CRM" />
            <span className="hidden sm:inline-block font-mono text-[11px] uppercase tracking-[0.08em] text-soft border-l border-line pl-3">
              Workspace
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 ml-auto">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="btn-vedrio btn-outline btn-sm"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Setup Guide
            </button>

            <button
              type="button"
              disabled={isConnecting}
              onClick={onConnectMeta}
              className={`btn-vedrio btn-meta btn-sm ${isConnected ? 'is-connected' : ''}`}
            >
              {isConnected && <Check className="h-3.5 w-3.5" />}
              {isConnected ? 'Meta Connected' : isConnecting ? 'Connecting...' : 'Connect Meta'}
            </button>

            <button
              type="button"
              onClick={() => loadLeads()}
              title="Click to refresh leads now"
              className="inline-flex items-center gap-1.5 min-h-[2.4rem] px-3 bg-stone border border-line hover:border-ink font-mono text-[12px] uppercase tracking-[0.05em] tabular transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5 text-plum" />
              <span>{countdown}s</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="btn-vedrio btn-outline btn-sm"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── MAIN WORKSPACE CONTENT ───────────────────────────────── */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Dismissible Meta Connection Onboarding Banner */}
        <AnimatePresence initial={false}>
          {!bannerDismissed && (
            <motion.section
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
              transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
              aria-label="Meta connection status"
              className={`mb-7 border-[1.5px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                isConnected
                  ? 'bg-lime/35 border-ink'
                  : highlightMetaGuide
                  ? 'bg-ink text-paper border-ink shadow-[6px_6px_0_#c9f53b]'
                  : 'bg-ink text-paper border-ink'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`h-10 w-10 shrink-0 inline-flex items-center justify-center border ${
                    isConnected
                      ? 'bg-lime border-ink text-ink'
                      : 'bg-meta border-white/20 text-white'
                  }`}
                >
                  {isConnected ? (
                    <Check className="h-5 w-5 stroke-[2.5]" />
                  ) : (
                    <MessageSquare className="h-5 w-5" />
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2.5 mb-1">
                    <h2 className="font-display text-[17px] font-semibold uppercase tracking-[-0.01em]">
                      {isConnected
                        ? 'Meta Accounts Connected'
                        : 'Connect Your Meta Accounts'}
                    </h2>
                    <span
                      className={`font-mono text-[10px] font-medium uppercase tracking-[0.08em] px-2 py-0.5 border ${
                        isConnected
                          ? 'bg-ink text-lime border-ink'
                          : isConnecting
                          ? 'bg-meta text-white border-white/30'
                          : 'bg-lime text-ink border-lime'
                      }`}
                    >
                      {isConnected ? 'Connected' : isConnecting ? 'Connecting...' : 'Not Connected'}
                    </span>
                  </div>
                  <p
                    className={`text-[14px] leading-relaxed max-w-[740px] ${
                      isConnected ? 'text-ink/80' : 'text-paper/80'
                    }`}
                  >
                    {isConnected
                      ? 'WhatsApp Business and Instagram messaging are linked to your Vedrio CRM profile.'
                      : 'Link your WhatsApp Business Account and Instagram messaging via official Meta Login so incoming inquiries flow into this dashboard automatically.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={isConnecting}
                  onClick={onConnectMeta}
                  className={`btn-vedrio btn-sm ${
                    isConnected ? 'btn-ink' : 'btn-lime'
                  }`}
                >
                  {isConnected ? 'Reconnect' : isConnecting ? 'Connecting...' : 'Connect Meta'}
                </button>
                <button
                  type="button"
                  onClick={dismissBanner}
                  aria-label="Dismiss Meta onboarding banner"
                  className={`h-[2.4rem] w-[2.4rem] inline-flex items-center justify-center border cursor-pointer transition-colors ${
                    isConnected
                      ? 'border-ink/30 text-ink hover:bg-ink hover:text-paper'
                      : 'border-white/25 text-paper hover:border-lime hover:text-lime'
                  }`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Workspace Section Strip */}
        <div className="bg-ink text-paper px-4 py-2.5 flex items-center justify-between font-mono text-[11.5px] uppercase tracking-[0.07em] mb-5">
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 bg-lime" aria-hidden="true" />
            Leads Pipeline Overview
          </span>
          <span className="tabular">{leads.length} {leads.length === 1 ? 'record' : 'records'}</span>
        </div>

        {/* ── KPI STAT CARDS (Doto Numerals + tabular-nums) ──────── */}
        <section
          aria-label="Lead statistics"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
        >
          {[
            {
              label: 'Total Leads',
              value: loading ? '—' : String(stats.total),
              sub: 'all time',
              top: 'border-t-ink',
              badge: '',
            },
            {
              label: 'New Leads',
              value: loading ? '—' : String(stats.newCount),
              sub: 'awaiting follow-up',
              top: 'border-t-plum',
              badge: 'text-plum',
            },
            {
              label: 'This Month',
              value: loading ? '—' : String(stats.monthCount),
              sub: stats.monthLabel,
              top: 'border-t-meta',
              badge: '',
            },
            {
              label: 'Conversion Rate',
              value: loading ? '—' : `${stats.rate}%`,
              sub: 'converted / total',
              top: 'border-t-ink',
              badge: 'bg-lime px-2 py-0.5 inline-block',
            },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.05, ease: [0.2, 0.8, 0.2, 1] }}
              className={`card-editorial bg-white border-t-[4px] ${stat.top} p-5 flex flex-col gap-2`}
            >
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-soft">
                {stat.label}
              </span>
              <div>
                <span className={`font-dot text-[2.95rem] font-bold leading-none text-ink tabular ${stat.badge}`}>
                  {stat.value}
                </span>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.04em] text-soft mt-1">
                {stat.sub}
              </span>
            </motion.div>
          ))}
        </section>

        {/* ── FILTERS BAR ────────────────────────────────────────── */}
        <div className="bg-stone/70 border border-line p-4 mb-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2.5">
            <label
              htmlFor="filter-status"
              className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink font-medium"
            >
              Status
            </label>
            <select
              id="filter-status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="vedrio-select bg-white border border-ink/40 hover:border-ink px-3 py-2 text-[13.5px] font-medium text-ink rounded-none cursor-pointer"
            >
              <option value="">Any status</option>
              <option value="NEW">New</option>
              <option value="CONTACTED">Contacted</option>
              <option value="DONE">Done</option>
            </select>
          </div>

          <div className="flex items-center gap-2.5">
            <label
              htmlFor="filter-month"
              className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink font-medium"
            >
              Month
            </label>
            <select
              id="filter-month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="vedrio-select bg-white border border-ink/40 hover:border-ink px-3 py-2 text-[13.5px] font-medium text-ink rounded-none cursor-pointer"
            >
              <option value="">All months</option>
              {monthOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <span className="ml-auto font-mono text-[12px] uppercase tracking-[0.06em] text-soft tabular">
            {leads.length} lead{leads.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* ── LEADS DATA TABLE (RESPONSIVE HORIZONTAL SCROLL) ───── */}
        <div className="bg-white border border-ink overflow-x-auto shadow-[4px_4px_0_#1b1026]">
          <table className="w-full min-w-[880px] border-collapse text-[14px] table-fixed">
            <thead>
              <tr className="bg-ink text-paper font-mono text-[11px] uppercase tracking-[0.09em]">
                <th className="text-left py-3.5 px-4 font-medium w-[14%]">Name</th>
                <th className="text-left py-3.5 px-4 font-medium w-[14%]">Phone</th>
                <th className="text-left py-3.5 px-4 font-medium w-[17%]">Email</th>
                <th className="text-left py-3.5 px-4 font-medium w-[13%]">Business</th>
                <th className="text-left py-3.5 px-4 font-medium w-[21%]">Challenge</th>
                <th className="text-left py-3.5 px-4 font-medium w-[11%]">Status</th>
                <th className="text-left py-3.5 px-4 font-medium w-[10%]">Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center font-mono text-[12.5px] uppercase tracking-[0.08em] text-soft">
                    Loading workspace leads...
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 px-6 text-center">
                    <p className="font-display text-xl font-semibold uppercase tracking-[-0.01em] text-ink mb-1">
                      No leads found
                    </p>
                    <p className="text-[14px] text-soft">
                      Try a different filter or wait for new WhatsApp, Instagram, or web submissions.
                    </p>
                  </td>
                </tr>
              ) : (
                leads.map((lead) => {
                  const status = lead.status || 'NEW';
                  const today = isToday(lead.createdAt);
                  return (
                    <tr
                      key={String(lead.id)}
                      className="border-b border-line last:border-b-0 odd:bg-paper/45 hover:bg-lime/25 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-semibold text-ink truncate">
                        {lead.name || '—'}
                      </td>
                      <td className="py-3.5 px-4 truncate">
                        {lead.phoneNumber ? (
                          <a
                            href={`tel:${lead.phoneNumber}`}
                            className="inline-flex items-center gap-1.5 font-mono text-[12.5px] text-plum font-medium hover:underline"
                          >
                            <Phone className="h-3 w-3 shrink-0" />
                            <span className="truncate">{lead.phoneNumber}</span>
                          </a>
                        ) : (
                          <span className="text-soft">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[13px] text-soft truncate">
                        {lead.email || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-ink truncate">
                        {lead.businessName || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-[13px] text-soft leading-snug whitespace-normal">
                        {lead.biggestChallenge || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Update status for ${lead.name || 'lead'}`}
                          value={status}
                          onChange={(e) =>
                            handleStatusChange(lead.id, e.target.value as LeadStatus)
                          }
                          className={`w-full border px-2 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] rounded-none cursor-pointer transition-colors ${STATUS_STYLES[status]}`}
                        >
                          <option value="NEW" className="bg-paper text-ink">
                            New
                          </option>
                          <option value="CONTACTED" className="bg-paper text-ink">
                            Contacted
                          </option>
                          <option value="DONE" className="bg-paper text-ink">
                            Done
                          </option>
                        </select>
                      </td>
                      <td
                        className={`py-3.5 px-4 font-mono text-[11.5px] whitespace-nowrap tabular ${
                          today ? 'text-plum font-semibold' : 'text-soft'
                        }`}
                      >
                        {formatDate(lead.createdAt)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </main>

      <footer className="border-t border-line bg-paper mt-auto">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-soft">
          <span>&copy; 2026 VEDRIO CRM</span>
          <div className="flex flex-wrap items-center gap-4">
            <a href="mailto:contact@vedrio.com" className="hover:text-ink underline">
              contact@vedrio.com
            </a>
            <a
              href="https://vedrio.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-ink underline"
            >
              Privacy
            </a>
            <a
              href="https://vedrio.com/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-ink underline"
            >
              Terms
            </a>
          </div>
        </div>
      </footer>

      <GuideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        metaState={metaState}
        onConnectMeta={onConnectMeta}
      />
    </div>
  );
}
