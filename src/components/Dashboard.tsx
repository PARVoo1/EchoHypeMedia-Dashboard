import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  HelpCircle,
  Inbox,
  LogOut,
  MessageSquare,
  Phone,
  RefreshCw,
} from 'lucide-react';
import {
  isPlaceholder,
  META_APP_ID,
  META_IG_CONFIG_ID,
  META_IG_LOGIN_URL,
  REFRESH_INTERVAL,
} from '../config';
import type {
  AuthSession,
  Lead,
  LeadStatus,
  MetaStatusResponse,
  ToastType,
} from '../types';
import {
  connectWhatsAppRequest,
  fetchLeadsRequest,
  fetchMetaStatusRequest,
  UnauthorizedError,
  updateLeadStatusRequest,
} from '../utils/api';
import { formatDate, getMonthOptions, isToday, MONTH_NAMES } from '../utils/format';
import { launchWhatsAppEmbeddedSignup } from '../utils/metaSdk';
import { ChatDrawer } from './ChatDrawer';
import { GuideDrawer } from './GuideDrawer';
import { MetaIntegrationsPanel } from './MetaIntegrationsPanel';
import { TemplatesTab } from './TemplatesTab';
import { VedrioBrand } from './VedrioLogo';

interface DashboardProps {
  session: AuthSession;
  metaRefreshKey: number;
  connectingIg: boolean;
  onUnauthorized: () => void;
  onLogout: () => void;
  onNotify: (msg: string, type: ToastType) => void;
}

type DashTab = 'leads' | 'templates';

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

const EMPTY_META_STATUS: MetaStatusResponse = {
  whatsappConnected: false,
  whatsappWabaId: null,
  whatsappNumberId: null,
  instagramConnected: false,
  instagramId: null,
};

function ChannelBadge({ channel }: { channel?: string | null }) {
  const ch = (channel || 'WEBSITE').toUpperCase();
  if (ch === 'WHATSAPP') {
    return (
      <span className="inline-block font-mono text-[10px] font-semibold uppercase tracking-[0.07em] px-2 py-0.5 bg-lime text-ink border border-ink">
        WHATSAPP
      </span>
    );
  }
  if (ch === 'INSTAGRAM') {
    return (
      <span className="inline-block font-mono text-[10px] font-semibold uppercase tracking-[0.07em] px-2 py-0.5 bg-meta text-white border border-meta">
        INSTAGRAM
      </span>
    );
  }
  return (
    <span className="inline-block font-mono text-[10px] font-semibold uppercase tracking-[0.07em] px-2 py-0.5 bg-stone text-ink border border-line">
      WEBSITE
    </span>
  );
}

interface RefreshCountdownProps {
  intervalSeconds: number;
  resetToken: number;
  onRefresh: () => void;
}

/** Isolated 1s countdown so ticks never re-render Dashboard or ChatDrawer. */
function RefreshCountdown({
  intervalSeconds,
  resetToken,
  onRefresh,
}: RefreshCountdownProps) {
  const [countdown, setCountdown] = useState(intervalSeconds);
  const remainingRef = useRef(intervalSeconds);
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  useEffect(() => {
    remainingRef.current = intervalSeconds;
    setCountdown(intervalSeconds);
  }, [intervalSeconds, resetToken]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      remainingRef.current -= 1;
      if (remainingRef.current <= 0) {
        remainingRef.current = intervalSeconds;
        setCountdown(intervalSeconds);
        onRefreshRef.current();
      } else {
        setCountdown(remainingRef.current);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [intervalSeconds]);

  return (
    <button
      type="button"
      onClick={() => {
        remainingRef.current = intervalSeconds;
        setCountdown(intervalSeconds);
        onRefreshRef.current();
      }}
      title="Click to refresh leads now"
      className="inline-flex items-center gap-1.5 min-h-[2.4rem] px-3 bg-stone border border-line hover:border-ink font-mono text-[12px] uppercase tracking-[0.05em] tabular transition-colors cursor-pointer"
    >
      <RefreshCw className="h-3.5 w-3.5 text-plum" />
      <span>{countdown}s</span>
    </button>
  );
}

export function Dashboard({
  session,
  metaRefreshKey,
  connectingIg,
  onUnauthorized,
  onLogout,
  onNotify,
}: DashboardProps) {
  const [activeTab, setActiveTab] = useState<DashTab>('leads');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [refreshResetToken, setRefreshResetToken] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  // Meta Integrations State
  const [metaStatus, setMetaStatus] = useState<MetaStatusResponse>(EMPTY_META_STATUS);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [connectingWa, setConnectingWa] = useState(false);

  const filtersRef = useRef({ status: filterStatus, month: filterMonth });
  filtersRef.current = { status: filterStatus, month: filterMonth };

  const loadMetaStatus = useCallback(async () => {
    setLoadingMeta(true);
    try {
      const data = await fetchMetaStatusRequest();
      setMetaStatus(data);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      console.error('Failed to load Meta status:', err);
    } finally {
      setLoadingMeta(false);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    loadMetaStatus();
  }, [loadMetaStatus, metaRefreshKey]);

  const loadLeads = useCallback(
    async (opts?: { status?: string; month?: string; silent?: boolean }) => {
      const s = opts?.status ?? filtersRef.current.status;
      const m = opts?.month ?? filtersRef.current.month;
      try {
        const data = await fetchLeadsRequest({ status: s, month: m });
        setLeads(data);
        setRefreshResetToken((t) => t + 1);
      } catch (err) {
        if (err instanceof UnauthorizedError) {
          onUnauthorized();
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
    [onUnauthorized, onNotify]
  );

  useEffect(() => {
    loadLeads({ status: filterStatus, month: filterMonth });
  }, [filterStatus, filterMonth, loadLeads]);

  const handleCloseChat = useCallback(() => {
    setSelectedLead(null);
  }, []);

  const handleCloseGuide = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const handleManualOrTimerRefresh = useCallback(() => {
    loadLeads({ silent: true });
  }, [loadLeads]);

  const handleConnectWhatsApp = useCallback(async () => {
    if (connectingWa) return;
    setConnectingWa(true);
    try {
      const signup = await launchWhatsAppEmbeddedSignup();
      await connectWhatsAppRequest({
        code: signup.code,
        wabaId: signup.wabaId,
        phoneNumberId: signup.phoneNumberId,
      });
      onNotify('WhatsApp Business connected successfully!', 'success');
      await loadMetaStatus();
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      onNotify(
        err instanceof Error ? err.message : 'Failed to connect WhatsApp Business.',
        'error'
      );
    } finally {
      setConnectingWa(false);
    }
  }, [connectingWa, loadMetaStatus, onNotify, onUnauthorized]);

  const handleConnectInstagram = useCallback(() => {
    if (
      isPlaceholder(META_APP_ID) ||
      isPlaceholder(META_IG_CONFIG_ID) ||
      isPlaceholder(META_IG_LOGIN_URL)
    ) {
      onNotify(
        'Set META_APP_ID and META_IG_CONFIG_ID in src/config.ts before connecting Instagram.',
        'warning'
      );
      return;
    }
    window.location.href = META_IG_LOGIN_URL;
  }, [onNotify]);

  const handleStatusChange = async (id: number | string, nextStatus: LeadStatus) => {
    setLeads((prev) =>
      prev.map((lead) => (lead.id === id ? { ...lead, status: nextStatus } : lead))
    );
    setSelectedLead((prev) => (prev && prev.id === id ? { ...prev, status: nextStatus } : prev));
    try {
      await updateLeadStatusRequest(id, nextStatus);
      onNotify(`Lead status updated to ${STATUS_LABELS[nextStatus]}.`, 'success');
      await loadLeads({ silent: true });
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      onNotify('Failed to update lead status. Please try again.', 'error');
      await loadLeads({ silent: true });
    }
  };

  const handleLeadContacted = useCallback((leadId: number | string) => {
    setLeads((prev) =>
      prev.map((lead) =>
        lead.id === leadId && lead.status === 'NEW' ? { ...lead, status: 'CONTACTED' } : lead
      )
    );
    setSelectedLead((prev) =>
      prev && prev.id === leadId && prev.status === 'NEW'
        ? { ...prev, status: 'CONTACTED' }
        : prev
    );
  }, []);

  const monthOptions = useMemo(() => getMonthOptions(leads), [leads]);

  const stats = useMemo(() => {
    const now = new Date();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();

    const total = leads.length;
    const newCount = leads.filter((l) => l.status === 'NEW').length;
    const monthCount = leads.filter((l) => {
      const src = l.lastMessageAt || l.createdAt;
      const d = new Date(src);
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

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      {/* ── STICKY WORKSPACE HEADER ──────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-paper border-b-2 border-ink">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <VedrioBrand subtitle="CRM" />
            {(session.username || session.email) && (
              <span className="hidden md:inline-block font-mono text-[11px] uppercase tracking-[0.06em] text-soft border-l border-line pl-3 truncate max-w-[260px]">
                {session.username || session.email}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="btn-vedrio btn-outline btn-sm"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Setup Guide</span>
            </button>

            <RefreshCountdown
              intervalSeconds={REFRESH_INTERVAL}
              resetToken={refreshResetToken}
              onRefresh={handleManualOrTimerRefresh}
            />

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
        {/* Always-Visible Two-Flow Meta Integrations Panel */}
        <MetaIntegrationsPanel
          status={metaStatus}
          loadingStatus={loadingMeta}
          connectingWa={connectingWa}
          connectingIg={connectingIg}
          onRefreshStatus={loadMetaStatus}
          onConnectWhatsApp={handleConnectWhatsApp}
          onConnectInstagram={handleConnectInstagram}
        />

        {/* Workspace Tab Switcher (Leads vs WhatsApp Templates) */}
        <div
          className="flex flex-wrap items-center gap-2 border-b-2 border-ink mb-6"
          role="tablist"
          aria-label="Workspace sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'leads'}
            onClick={() => setActiveTab('leads')}
            className={`inline-flex items-center gap-2 px-5 py-3 font-mono text-[12px] font-semibold uppercase tracking-[0.07em] border border-b-0 transition-colors cursor-pointer ${
              activeTab === 'leads'
                ? 'bg-ink text-lime border-ink'
                : 'bg-stone/70 text-ink border-line hover:bg-stone'
            }`}
          >
            <Inbox className="h-4 w-4" />
            Leads ({leads.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'templates'}
            onClick={() => setActiveTab('templates')}
            className={`inline-flex items-center gap-2 px-5 py-3 font-mono text-[12px] font-semibold uppercase tracking-[0.07em] border border-b-0 transition-colors cursor-pointer ${
              activeTab === 'templates'
                ? 'bg-ink text-lime border-ink'
                : 'bg-stone/70 text-ink border-line hover:bg-stone'
            }`}
          >
            <FileText className="h-4 w-4" />
            WhatsApp Templates
          </button>
        </div>

        {activeTab === 'templates' ? (
          <TemplatesTab onUnauthorized={onUnauthorized} onNotify={onNotify} />
        ) : (
          <>
            {/* KPI Stat Cards */}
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
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.36, delay: i * 0.04, ease: [0.2, 0.8, 0.2, 1] }}
                  className={`card-editorial bg-white border-t-[4px] ${stat.top} p-5 flex flex-col gap-2`}
                >
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-soft">
                    {stat.label}
                  </span>
                  <div>
                    <span
                      className={`font-dot text-[2.9rem] font-bold leading-none text-ink tabular ${stat.badge}`}
                    >
                      {stat.value}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.04em] text-soft mt-1">
                    {stat.sub}
                  </span>
                </motion.div>
              ))}
            </section>

            {/* Filters Bar */}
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

              <span className="ml-auto font-mono text-[11.5px] uppercase tracking-[0.06em] text-soft">
                Click any lead row to open chat
              </span>
            </div>

            {/* Leads Table */}
            <div className="bg-white border border-ink overflow-x-auto shadow-[4px_4px_0_#1b1026]">
              <table className="w-full min-w-[920px] border-collapse text-[14px] table-fixed">
                <thead>
                  <tr className="bg-ink text-paper font-mono text-[11px] uppercase tracking-[0.09em]">
                    <th className="text-left py-3.5 px-4 font-medium w-[15%]">Lead</th>
                    <th className="text-left py-3.5 px-4 font-medium w-[11%]">Channel</th>
                    <th className="text-left py-3.5 px-4 font-medium w-[15%]">Contact / Phone</th>
                    <th className="text-left py-3.5 px-4 font-medium w-[26%]">Latest Message</th>
                    <th className="text-left py-3.5 px-4 font-medium w-[13%]">Status</th>
                    <th className="text-left py-3.5 px-4 font-medium w-[13%]">Last Activity</th>
                    <th className="text-center py-3.5 px-3 font-medium w-[7%]">Chat</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-16 text-center font-mono text-[12.5px] uppercase tracking-[0.08em] text-soft"
                      >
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
                          Try a different filter or wait for new WhatsApp, Instagram, or website submissions.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    leads.map((lead) => {
                      const status = lead.status || 'NEW';
                      const activityDate = lead.lastMessageAt || lead.createdAt;
                      const today = isToday(activityDate);
                      const contact = lead.phoneNumber || lead.contactId || '';
                      return (
                        <tr
                          key={String(lead.id)}
                          onClick={() => setSelectedLead(lead)}
                          className="border-b border-line last:border-b-0 odd:bg-paper/45 hover:bg-lime/25 transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-ink truncate">
                              {lead.name || 'Unnamed Lead'}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              {lead.businessName && (
                                <span className="text-[11.5px] text-soft truncate">
                                  {lead.businessName}
                                </span>
                              )}
                              {lead.aiPaused && (
                                <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] px-1.5 py-0.5 bg-plum text-lime">
                                  AI Paused
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <ChannelBadge channel={lead.channel} />
                          </td>
                          <td className="py-3.5 px-4 truncate">
                            {contact ? (
                              lead.phoneNumber ? (
                                <a
                                  href={`tel:${lead.phoneNumber}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1.5 font-mono text-[12px] text-plum font-medium hover:underline"
                                >
                                  <Phone className="h-3 w-3 shrink-0" />
                                  <span className="truncate">{contact}</span>
                                </a>
                              ) : (
                                <span className="font-mono text-[12px] text-soft truncate block">
                                  {contact}
                                </span>
                              )
                            ) : (
                              <span className="text-soft">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-[13px] text-soft leading-snug">
                            <span className="line-clamp-2">
                              {lead.biggestChallenge || '—'}
                            </span>
                          </td>
                          <td
                            className="py-3.5 px-4"
                            onClick={(e) => e.stopPropagation()}
                          >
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
                            {formatDate(activityDate)}
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <button
                              type="button"
                              aria-label={`Open chat with ${lead.name || 'lead'}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedLead(lead);
                              }}
                              className="inline-flex items-center justify-center h-8 w-8 border border-ink/25 bg-paper hover:bg-ink hover:text-lime transition-colors cursor-pointer"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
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

      <ChatDrawer
        lead={selectedLead}
        metaStatus={metaStatus}
        onClose={handleCloseChat}
        onUnauthorized={onUnauthorized}
        onLeadContacted={handleLeadContacted}
        onNotify={onNotify}
      />

      <GuideDrawer
        open={drawerOpen}
        onClose={handleCloseGuide}
        metaStatus={metaStatus}
        onConnectWhatsApp={handleConnectWhatsApp}
        onConnectInstagram={handleConnectInstagram}
      />
    </div>
  );
}
