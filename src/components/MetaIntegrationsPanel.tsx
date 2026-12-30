import { Check, Instagram, MessageCircle, RefreshCw } from 'lucide-react';
import type { MetaStatusResponse } from '../types';

interface MetaIntegrationsPanelProps {
  status: MetaStatusResponse;
  loadingStatus: boolean;
  connectingWa: boolean;
  connectingIg: boolean;
  onRefreshStatus: () => void;
  onConnectWhatsApp: () => void;
  onConnectInstagram: () => void;
}

export function MetaIntegrationsPanel({
  status,
  loadingStatus,
  connectingWa,
  connectingIg,
  onRefreshStatus,
  onConnectWhatsApp,
  onConnectInstagram,
}: MetaIntegrationsPanelProps) {
  return (
    <section
      aria-label="Meta integrations"
      className="mb-6 bg-ink text-paper border-[1.5px] border-ink shadow-[5px_5px_0_#c9f53b]"
    >
      <div className="px-4 sm:px-5 py-2.5 border-b border-white/15 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em]">
          <span className="h-2 w-2 bg-lime" aria-hidden="true" />
          Meta Integrations / Official Flows
        </span>
        <button
          type="button"
          onClick={onRefreshStatus}
          disabled={loadingStatus}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-paper/75 hover:text-lime transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${loadingStatus ? 'animate-spin' : ''}`} />
          Refresh Status
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/15">
        {/* WhatsApp Business (Coexistence / Embedded Signup v4/v5) */}
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className={`h-10 w-10 shrink-0 inline-flex items-center justify-center border ${
                status.whatsappConnected
                  ? 'bg-lime border-lime text-ink'
                  : 'bg-plum border-white/20 text-paper'
              }`}
            >
              <MessageCircle className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h3 className="font-display text-[16px] font-semibold uppercase tracking-[-0.01em]">
                  WhatsApp Business
                </h3>
                <span
                  className={`inline-flex items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] px-2 py-0.5 border ${
                    status.whatsappConnected
                      ? 'bg-lime text-ink border-lime'
                      : 'bg-white/10 text-paper/80 border-white/20'
                  }`}
                >
                  {status.whatsappConnected && <Check className="h-3 w-3 stroke-[3]" />}
                  {loadingStatus
                    ? 'Checking...'
                    : status.whatsappConnected
                    ? 'Connected'
                    : 'Not Connected'}
                </span>
              </div>

              {status.whatsappConnected ? (
                <div className="font-mono text-[11px] text-paper/75 space-y-0.5 break-all">
                  <div>
                    WABA ID: <span className="text-lime">{status.whatsappWabaId || '—'}</span>
                  </div>
                  <div>
                    Number ID: <span className="text-lime">{status.whatsappNumberId || '—'}</span>
                  </div>
                </div>
              ) : (
                <p className="text-[13px] text-paper/70 leading-snug">
                  Embedded Signup v4/v5 coexistence onboarding for incoming &amp; outbound chats.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={connectingWa}
            onClick={onConnectWhatsApp}
            className={`btn-vedrio btn-sm shrink-0 ${
              status.whatsappConnected
                ? 'bg-white/10 text-paper border border-white/25 hover:border-lime hover:text-lime'
                : 'btn-lime'
            }`}
          >
            {connectingWa
              ? 'Connecting...'
              : status.whatsappConnected
              ? 'Reconnect WhatsApp'
              : 'Connect WhatsApp'}
          </button>
        </div>

        {/* Instagram Unified Login (Separate Flow) */}
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className={`h-10 w-10 shrink-0 inline-flex items-center justify-center border ${
                status.instagramConnected
                  ? 'bg-lime border-lime text-ink'
                  : 'bg-plum border-white/20 text-paper'
              }`}
            >
              <Instagram className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h3 className="font-display text-[16px] font-semibold uppercase tracking-[-0.01em]">
                  Instagram DMs
                </h3>
                <span
                  className={`inline-flex items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] px-2 py-0.5 border ${
                    status.instagramConnected
                      ? 'bg-lime text-ink border-lime'
                      : 'bg-white/10 text-paper/80 border-white/20'
                  }`}
                >
                  {status.instagramConnected && <Check className="h-3 w-3 stroke-[3]" />}
                  {loadingStatus
                    ? 'Checking...'
                    : status.instagramConnected
                    ? 'Connected'
                    : 'Not Connected'}
                </span>
              </div>

              {status.instagramConnected ? (
                <div className="font-mono text-[11px] text-paper/75 break-all">
                  Instagram ID: <span className="text-lime">{status.instagramId || '—'}</span>
                </div>
              ) : (
                <p className="text-[13px] text-paper/70 leading-snug">
                  Unified Instagram Login (separate from WhatsApp) to sync and reply to DMs.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={connectingIg}
            onClick={onConnectInstagram}
            className={`btn-vedrio btn-sm shrink-0 ${
              status.instagramConnected
                ? 'bg-white/10 text-paper border border-white/25 hover:border-lime hover:text-lime'
                : 'btn-meta'
            }`}
          >
            {connectingIg
              ? 'Connecting...'
              : status.instagramConnected
              ? 'Reconnect Instagram'
              : 'Connect Instagram'}
          </button>
        </div>
      </div>
    </section>
  );
}
