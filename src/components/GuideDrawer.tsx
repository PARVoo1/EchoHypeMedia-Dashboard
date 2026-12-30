import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import type { MetaStatusResponse } from '../types';

interface GuideDrawerProps {
  open: boolean;
  onClose: () => void;
  metaStatus: MetaStatusResponse;
  onConnectWhatsApp: () => void;
  onConnectInstagram: () => void;
}

const STEPS = [
  {
    num: '1',
    title: 'Connect WhatsApp (Embedded Signup)',
    desc: 'Use Connect WhatsApp to launch official Meta Embedded Signup v4/v5 coexistence onboarding for your Business Account.',
  },
  {
    num: '2',
    title: 'Connect Instagram (Unified Login)',
    desc: 'Use Connect Instagram (separate flow) to authorize Instagram DM access and reply directly from the CRM.',
  },
  {
    num: '3',
    title: 'Reply & Manage Templates',
    desc: 'Click any lead row to open the two-way Chat Drawer. Submit approved message templates inside the WhatsApp Templates tab for 24-hour re-engagement.',
  },
];

export function GuideDrawer({
  open,
  onClose,
  metaStatus,
  onConnectWhatsApp,
  onConnectInstagram,
}: GuideDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[110] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-drawer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-ink/60"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
            className="relative z-10 flex flex-col w-full max-w-[440px] h-full bg-paper border-l-2 border-ink overflow-y-auto"
          >
            <div className="bg-ink text-paper px-6 py-4 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-[0.08em]">
                SETUP GUIDE / 003 STEPS
              </span>
              <button
                type="button"
                aria-label="Close setup guide"
                onClick={onClose}
                className="p-1 text-paper hover:text-lime transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 border-b border-line">
              <h3
                id="guide-drawer-title"
                className="font-display text-2xl font-medium uppercase tracking-[-0.02em] leading-tight"
              >
                Vedrio CRM Quick Guide
              </h3>
              <p className="mt-1.5 text-[14.5px] text-soft">
                Follow these three steps anytime to keep WhatsApp and Instagram syncing cleanly.
              </p>
            </div>

            <div className="p-6 flex flex-col gap-4 flex-1">
              {STEPS.map((step) => (
                <div
                  key={step.num}
                  className="bg-stone/55 border border-line border-t-[3px] border-t-ink p-4 flex gap-4 items-start"
                >
                  <span className="font-dot text-3xl font-bold text-plum leading-none shrink-0 tabular">
                    {step.num}
                  </span>
                  <div>
                    <h4 className="font-display text-[17px] font-semibold tracking-[-0.01em] mb-1">
                      {step.title}
                    </h4>
                    <p className="text-[13.5px] text-soft leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-6 bg-stone/70 border-t border-line flex flex-col gap-2.5">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.06em]">
                <span className="text-soft">WhatsApp</span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 border font-medium ${
                    metaStatus.whatsappConnected
                      ? 'bg-lime text-ink border-ink'
                      : 'bg-paper text-ink border-ink/40'
                  }`}
                >
                  {metaStatus.whatsappConnected && <Check className="h-3 w-3" />}
                  {metaStatus.whatsappConnected ? 'Connected' : 'Not Connected'}
                </span>
              </div>
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.06em] mb-1">
                <span className="text-soft">Instagram</span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 border font-medium ${
                    metaStatus.instagramConnected
                      ? 'bg-lime text-ink border-ink'
                      : 'bg-paper text-ink border-ink/40'
                  }`}
                >
                  {metaStatus.instagramConnected && <Check className="h-3 w-3" />}
                  {metaStatus.instagramConnected ? 'Connected' : 'Not Connected'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onConnectWhatsApp();
                }}
                className="btn-vedrio btn-ink btn-sm w-full"
              >
                {metaStatus.whatsappConnected ? 'Reconnect WhatsApp' : 'Connect WhatsApp'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onConnectInstagram();
                }}
                className="btn-vedrio btn-meta btn-sm w-full"
              >
                {metaStatus.instagramConnected ? 'Reconnect Instagram' : 'Connect Instagram'}
              </button>

              <p className="text-center font-mono text-[11px] uppercase tracking-[0.04em] text-soft pt-1">
                <a href="mailto:contact@vedrio.com" className="underline hover:text-ink">
                  contact@vedrio.com
                </a>
                {' · '}
                <a
                  href="https://vedrio.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-ink"
                >
                  Privacy
                </a>
                {' · '}
                <a
                  href="https://vedrio.com/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-ink"
                >
                  Terms
                </a>
              </p>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
