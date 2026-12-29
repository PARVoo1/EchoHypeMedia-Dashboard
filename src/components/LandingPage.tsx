import { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowRight, Check, MessageSquare, ShieldCheck } from 'lucide-react';
import type { AuthTab } from '../types';
import { DotFieldCanvas } from './DotFieldCanvas';
import { DotPic } from './DotPic';
import { VedrioBrand, VedrioDotWordmark } from './VedrioLogo';

interface LandingPageProps {
  onOpenAuth: (tab: AuthTab) => void;
}

// 7x7 dot-matrix patterns for the 4 feature cards
const ICON_INBOX = [
  '1111111',
  '1000001',
  '1022201',
  '1000001',
  '1112111',
  '1000001',
  '1111111',
];
const ICON_META = [
  '0111110',
  '1000001',
  '1020201',
  '1000001',
  '1011101',
  '0111110',
  '0100000',
];
const ICON_PIPELINE = [
  '0000011',
  '0000211',
  '0001100',
  '0021000',
  '0110000',
  '2100000',
  '1111111',
];
const ICON_SYNC = [
  '0011100',
  '0100010',
  '1002001',
  '1022201',
  '1002001',
  '0100010',
  '0011100',
];

const FEATURES = [
  {
    title: 'Unified Lead Inbox',
    desc: 'Automatically pulls inquiries with contact details, business name, and stated customer challenge into one crisp, searchable table.',
    pattern: ICON_INBOX,
    accent: 'plum' as const,
    meta: '01 / INBOX',
  },
  {
    title: 'WhatsApp & Instagram Sync',
    desc: 'Official Meta Business API integration connects your WhatsApp Business Account and Instagram messaging so social leads never slip away.',
    pattern: ICON_META,
    accent: 'meta' as const,
    meta: '02 / META API',
  },
  {
    title: 'Pipeline & Status Tracking',
    desc: 'Move leads across New → Contacted → Done in a single click directly inside the table and watch monthly conversion rates update live.',
    pattern: ICON_PIPELINE,
    accent: 'plum' as const,
    meta: '03 / PIPELINE',
  },
  {
    title: '30-Second Live Sync',
    desc: 'Auto-refreshing workspace with instant click-to-call phone links and filtering by status or month — built for fast daily follow-ups.',
    pattern: ICON_SYNC,
    accent: 'plum' as const,
    meta: '04 / REAL-TIME',
  },
];

const STEPS = [
  {
    num: '1',
    title: 'Create Your Workspace',
    desc: 'Sign up with a username and password to open your isolated client portal dedicated strictly to your business leads.',
  },
  {
    num: '2',
    title: 'Connect Meta Accounts',
    desc: 'Click Connect Meta inside your dashboard to authorize your WhatsApp Business Account and Instagram messaging via official Meta Login.',
  },
  {
    num: '3',
    title: 'Capture Leads Automatically',
    desc: 'Incoming messages and web inquiries appear in your dashboard in real time with contact details, business context, and timestamps.',
  },
  {
    num: '4',
    title: 'Follow Up & Convert',
    desc: 'Filter by status or month, call leads directly from the table, and update statuses to track your conversion rate.',
  },
];

const MARQUEE_ITEMS = [
  'WHATSAPP BUSINESS',
  'INSTAGRAM DMS',
  'WEB FORM LEADS',
  '30S LIVE SYNC',
  'OFFICIAL META LOGIN',
  'CONVERSION TRACKING',
  'CLICK-TO-CALL',
];

const HERO_WORDS = ['EVERY', 'INQUIRY', 'TRACKED', 'IN'];

function ScrollWord({
  word,
  progress,
  range,
}: {
  word: string;
  progress: ReturnType<typeof useScroll>['scrollYProgress'];
  range: [number, number];
}) {
  const color = useTransform(progress, range, ['#827889', '#1b1026']);
  return (
    <motion.span style={{ color }} className="inline-block mr-[0.26em]">
      {word}
    </motion.span>
  );
}

function ScrollFillStatement({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.85', 'end 0.45'],
  });
  const words = text.split(' ');
  return (
    <p
      ref={ref}
      className="font-display text-[clamp(1.65rem,3.4vw,2.75rem)] font-medium leading-[1.15] tracking-[-0.025em] max-w-[960px]"
    >
      {words.map((w, i) => (
        <ScrollWord
          key={i}
          word={w}
          progress={scrollYProgress}
          range={[i / words.length, (i + 1) / words.length]}
        />
      ))}
    </p>
  );
}

export function LandingPage({ onOpenAuth }: LandingPageProps) {
  const { scrollYProgress } = useScroll();
  const barScaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      {/* ── STICKY 3-SEGMENT EDITORIAL NAVBAR + LIME PROGRESS BAR ── */}
      <header className="sticky top-0 z-50 bg-paper">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 flex items-center justify-between md:grid md:grid-cols-[auto_1fr_auto] gap-2 sm:gap-5 py-3">
          {/* Segment 1: Brand */}
          <div className="border-b-2 border-ink pb-2 pr-2 sm:pr-4 shrink-0">
            <a href="#top" className="inline-flex items-center">
              <VedrioBrand subtitle="CRM" />
            </a>
          </div>

          {/* Segment 2: Center Nav with square separators */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center justify-center gap-6 border-b-2 border-ink pb-2.5 h-full"
          >
            <a
              href="#features"
              className="text-[14.5px] font-medium uppercase tracking-[0.04em] hover:text-plum transition-colors"
            >
              Features
            </a>
            <span className="h-1 w-1 bg-ink" aria-hidden="true" />
            <a
              href="#setup-guide"
              className="text-[14.5px] font-medium uppercase tracking-[0.04em] hover:text-plum transition-colors"
            >
              Setup Guide
            </a>
            <span className="h-1 w-1 bg-ink" aria-hidden="true" />
            <a
              href="#how-it-works"
              className="text-[14.5px] font-medium uppercase tracking-[0.04em] hover:text-plum transition-colors"
            >
              How It Works
            </a>
          </nav>

          {/* Segment 3: Auth Actions */}
          <div className="flex items-center justify-end gap-2 sm:gap-3 border-b-2 border-ink pb-2 pl-2 sm:pl-4 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hidden sm:inline-flex btn-vedrio btn-outline btn-sm"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="btn-vedrio btn-ink btn-sm"
            >
              Create Account
            </button>
          </div>
        </div>

        {/* Full-width 4px lime scroll progress bar (#bar) */}
        <motion.div
          style={{ scaleX: barScaleX }}
          className="h-1 w-full bg-lime origin-left"
          aria-hidden="true"
        />
      </header>

      {/* ── HERO SECTION WITH INTERACTIVE DOT-MATRIX FIELD ───────── */}
      <section id="top" className="relative bg-paper overflow-hidden">
        <DotFieldCanvas color="#371f50" accentColor="#c9f53b" spacing={26} opacity={0.22} />

        <div className="rail relative z-10 pt-14 pb-16 sm:pt-20 sm:pb-20">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-10">
            <div className="max-w-[780px]">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="inline-flex items-center gap-2 font-mono text-[12px] font-medium uppercase tracking-[0.07em] bg-ink text-paper px-3 py-1.5 mb-7"
              >
                <span className="h-2 w-2 bg-lime" aria-hidden="true" />
                Official Meta Business API Ready
              </motion.div>

              <h1 className="font-display font-medium uppercase tracking-[-0.035em] leading-[0.98] text-[clamp(2.55rem,6.4vw,5.25rem)] text-balance text-ink">
                {HERO_WORDS.map((word, i) => (
                  <span key={word} className="inline-block overflow-hidden mr-[0.22em] align-bottom">
                    <motion.span
                      className="inline-block"
                      initial={{ y: '115%', rotate: 4 }}
                      animate={{ y: 0, rotate: 0 }}
                      transition={{
                        duration: 0.72,
                        delay: i * 0.07,
                        ease: [0.2, 0.8, 0.2, 1],
                      }}
                    >
                      {word}
                    </motion.span>
                  </span>
                ))}
                <span className="inline-block overflow-hidden align-bottom">
                  <motion.span
                    className="inline-block hl-lime"
                    initial={{ y: '115%', rotate: 4 }}
                    animate={{ y: 0, rotate: 0 }}
                    transition={{ duration: 0.72, delay: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                  >
                    REAL TIME.
                  </motion.span>
                </span>
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.35 }}
                className="mt-7 text-[19px] sm:text-[21px] text-soft leading-[1.45] max-w-[600px]"
              >
                Vedrio CRM captures, organizes, and tracks leads from WhatsApp Business,
                Instagram DMs, and web forms in one sharp, auto-refreshing workspace.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.45 }}
                className="mt-9 flex flex-wrap items-center gap-5"
              >
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="btn-vedrio btn-ink"
                >
                  Create Free Account
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="btn-vedrio btn-mark"
                >
                  Sign In
                </button>
              </motion.div>
            </div>

            {/* Signature tilted lime dog-eared sticky note */}
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 18, rotate: -6 }}
              animate={{ opacity: 1, y: 0, rotate: -2 }}
              transition={{ duration: 0.55, delay: 0.5 }}
              onClick={() => onOpenAuth('register')}
              className="sticky-tag self-start cursor-pointer text-left shrink-0 hidden lg:inline-flex"
            >
              <span className="h-2.5 w-2.5 bg-ink block" aria-hidden="true" />
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] font-semibold">
                LIVE SYNC
                <span className="block font-dot text-[2.2rem] font-bold leading-none mt-1 tabular">
                  30s
                </span>
              </span>
              <span className="font-display text-[13px] font-bold uppercase tracking-[0.02em] flex items-center gap-1">
                Launch now <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </motion.button>
          </div>

          {/* ── SPLIT PAPER / INK CRM PREVIEW CARD (matching vedrio.com Products card) ── */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.52, ease: [0.2, 0.8, 0.2, 1] }}
            className="mt-14 border border-line bg-paper grid grid-cols-1 lg:grid-cols-[1.05fr_1.35fr] shadow-[8px_8px_0_#1b1026]"
          >
            {/* Left Ink Conversation List */}
            <div className="bg-ink text-paper p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em] text-paper/70 border-b border-white/15 pb-3">
                <span>INBOX / UNIFIED</span>
                <span className="inline-flex items-center gap-1.5 text-lime">
                  <span className="h-1.5 w-1.5 bg-lime" /> LIVE
                </span>
              </div>

              {/* Active lime selected row */}
              <div className="bg-lime text-ink p-3.5 border border-lime">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.06em] font-semibold mb-1">
                  <span>WHATSAPP · NEW</span>
                  <span>TODAY 11:42</span>
                </div>
                <p className="font-display font-bold text-[15px] leading-tight">Aarav Mehta — BrightSmile</p>
                <p className="text-[13px] opacity-80 truncate mt-0.5">
                  Need automated booking replies after hours.
                </p>
              </div>

              {/* Standard white unread row */}
              <div className="bg-white text-ink p-3.5 border border-white">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.06em] text-soft mb-1">
                  <span>INSTAGRAM · CONTACTED</span>
                  <span>YESTERDAY</span>
                </div>
                <p className="font-display font-semibold text-[15px] leading-tight">Priya Nair — UrbanFit</p>
                <p className="text-[13px] text-soft truncate mt-0.5">
                  Interested in syncing DM trial requests.
                </p>
              </div>

              {/* Muted plum row */}
              <div className="bg-plum/80 text-paper p-3.5 border border-white/10">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.06em] text-paper/65 mb-1">
                  <span>WEB FORM · DONE</span>
                  <span>2 DAYS AGO</span>
                </div>
                <p className="font-display font-semibold text-[15px] leading-tight">Rohan Kapoor — Kala</p>
                <p className="text-[13px] text-paper/75 truncate mt-0.5">
                  All social &amp; site inquiries centralized.
                </p>
              </div>
            </div>

            {/* Right Paper KPI & Pipeline Snapshot */}
            <div className="bg-paper p-5 sm:p-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-line pb-3 mb-5">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-soft">
                    app.vedrio.com — Workspace Preview
                  </span>
                  <span className="font-mono text-[11px] uppercase bg-stone px-2 py-0.5 text-ink whitespace-nowrap shrink-0">
                    Meta API
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Total', value: '148', tone: 'text-ink' },
                    { label: 'New', value: '23', tone: 'text-plum' },
                    { label: 'Month', value: '41', tone: 'text-ink' },
                    { label: 'Rate', value: '34%', tone: 'text-ink bg-lime px-1.5 inline-block' },
                  ].map((item) => (
                    <div key={item.label} className="border border-line bg-white p-3">
                      <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-soft mb-1.5">
                        {item.label}
                      </span>
                      <span className={`font-dot text-[2rem] font-bold leading-none tabular ${item.tone}`}>
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-stone/60 border border-line p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-plum font-semibold block">
                    ONE-CLICK STATUS PIPELINE
                  </span>
                  <p className="font-display font-medium text-[15px] text-ink mt-0.5">
                    New &rarr; Contacted &rarr; Done with live conversion metrics.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="btn-vedrio btn-ink btn-sm shrink-0"
                >
                  Try Workspace
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── INK MARQUEE STRIP ────────────────────────────────────── */}
      <div className="bg-ink text-paper border-y border-ink overflow-hidden py-3.5 marquee-wrap" aria-hidden="true">
        <div className="marquee-track">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-6 px-6 font-mono text-[13px] font-medium uppercase tracking-[0.08em]"
            >
              <span className={idx % 2 === 1 ? 'text-lime' : 'text-paper'}>{item}</span>
              <span className="h-2 w-2 bg-lime shrink-0" />
            </span>
          ))}
        </div>
      </div>

      {/* ── FEATURES SECTION (001 / PAPER WITH GUIDE RAILS) ──────── */}
      <section id="features" className="bg-paper">
        <div className="rail py-20 sm:py-24">
          <div className="strip mb-12">
            <span className="inline-flex items-center gap-2.5">
              <span className="strip-dot" />
              What Vedrio CRM Does
            </span>
            <span>001</span>
          </div>

          <div className="mb-14">
            <ScrollFillStatement text="Built for business owners who reply fast and hate losing leads across WhatsApp chats, Instagram DMs, and scattered spreadsheets." />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {FEATURES.map((feat, idx) => (
              <motion.article
                key={feat.title}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, delay: (idx % 2) * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
                className="card-editorial p-7 sm:p-8 flex flex-col gap-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <DotPic pattern={feat.pattern} accent={feat.accent} />
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-soft">
                    {feat.meta}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-[26px] font-medium tracking-[-0.02em] leading-tight mb-2.5">
                    {feat.title}
                  </h3>
                  <p className="text-[15.5px] text-soft leading-relaxed">{feat.desc}</p>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* ── DARK INK SECTION: META PERMISSIONS TRANSPARENCY (002) ── */}
      <section id="setup-guide" className="relative bg-ink text-paper overflow-hidden">
        <DotFieldCanvas color="#ffffff" accentColor="#c9f53b" spacing={30} opacity={0.07} />

        <div className="rail rail-dark relative z-10 py-20 sm:py-24">
          <div className="strip strip-lime mb-12">
            <span className="inline-flex items-center gap-2.5">
              <span className="strip-dot" />
              Setup Guide &amp; Meta Permissions
            </span>
            <span>002</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-12 items-start">
            <div>
              <h2 className="font-display font-medium uppercase tracking-[-0.035em] leading-[1.02] text-[clamp(2rem,4.5vw,3.6rem)] text-balance">
                Official Meta login. Zero shared passwords.
              </h2>
              <p className="mt-5 text-[17.5px] text-paper/75 max-w-[580px] leading-relaxed">
                When you click <strong>Connect Meta</strong> inside your Vedrio CRM dashboard,
                you authorize only the exact WhatsApp Business and Instagram messaging scopes
                needed to sync incoming customer inquiries into your private workspace.
              </p>

              <div className="mt-9 space-y-4">
                <div className="border border-white/15 bg-plum/45 p-5 flex gap-4 items-start">
                  <ShieldCheck className="h-5 w-5 text-lime shrink-0 mt-0.5" />
                  <div>
                    <code className="font-mono text-[12.5px] text-lime block mb-1">
                      instagram_basic &amp; instagram_manage_messages
                    </code>
                    <p className="text-[14.5px] text-paper/75 leading-relaxed">
                      Reads linked Instagram account details and pulls incoming DM inquiries directly into your unified lead inbox.
                    </p>
                  </div>
                </div>

                <div className="border border-white/15 bg-plum/45 p-5 flex gap-4 items-start">
                  <MessageSquare className="h-5 w-5 text-lime shrink-0 mt-0.5" />
                  <div>
                    <code className="font-mono text-[12.5px] text-lime block mb-1">
                      whatsapp_business_management &amp; whatsapp_business_messaging
                    </code>
                    <p className="text-[14.5px] text-paper/75 leading-relaxed">
                      Links your WhatsApp Business Account so incoming chats are organized, filterable, and ready for instant follow-up.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-paper text-ink p-7 sm:p-8 border border-line shadow-[8px_8px_0_#c9f53b]">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-plum font-semibold">
                QUICK START CHECKLIST
              </span>
              <h3 className="font-display text-2xl font-semibold uppercase tracking-[-0.02em] mt-2 mb-5">
                Ready in minutes
              </h3>
              <ul className="space-y-3 text-[14.5px] text-soft mb-7">
                {[
                  'Create your isolated Vedrio CRM workspace',
                  'Click Connect Meta inside the header or banner',
                  'Approve WhatsApp & Instagram permissions',
                  'Track live leads & call directly from the table',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5 text-ink">
                    <span className="mt-1 h-4 w-4 bg-lime border border-ink inline-flex items-center justify-center shrink-0">
                      <Check className="h-3 w-3 text-ink stroke-[3]" />
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="btn-vedrio btn-ink w-full"
                >
                  Create Free Account
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="btn-vedrio btn-outline w-full"
                >
                  Sign In to Workspace
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STONE SECTION: 4-STEP PROCESS WITH DOTO NUMERALS (003) ─ */}
      <section id="how-it-works" className="bg-stone">
        <div className="rail py-20 sm:py-24">
          <div className="strip mb-12">
            <span className="inline-flex items-center gap-2.5">
              <span className="strip-dot" />
              How to Use Vedrio CRM
            </span>
            <span>003</span>
          </div>

          <div className="mb-12 max-w-[720px]">
            <h2 className="font-display font-medium uppercase tracking-[-0.035em] leading-[1.03] text-[clamp(2rem,4.6vw,3.75rem)] text-balance">
              From first message to booked client.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {STEPS.map((step, idx) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: idx * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
                className="card-editorial bg-paper border-t-[4px] border-t-ink p-6 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-dot text-[3.4rem] font-bold text-plum leading-none tabular">
                    {step.num}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-soft">
                    STEP 0{step.num}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-[20px] font-semibold tracking-[-0.015em] leading-snug mb-2">
                    {step.title}
                  </h3>
                  <p className="text-[14.5px] text-soft leading-relaxed">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FULL-WIDTH ELECTRIC LIME CTA BANNER ──────────────────── */}
      <section className="relative bg-lime text-ink overflow-hidden border-y border-ink">
        <DotFieldCanvas color="#1b1026" accentColor="#ffffff" spacing={28} opacity={0.14} />

        <div className="rail relative z-10 [border-inline-color:rgba(27,16,38,0.22)] py-16 sm:py-20 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-[650px]">
            <span className="font-mono text-[12px] uppercase tracking-[0.08em] font-semibold block mb-3">
              APP.VEDRIO.COM / START FREE
            </span>
            <h2 className="font-display font-medium uppercase tracking-[-0.035em] leading-[1.0] text-[clamp(2rem,4.5vw,3.5rem)] text-balance">
              Stop losing warm leads in busy DMs.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="btn-vedrio bg-ink text-paper border-[1.5px] border-ink hover:bg-plum"
            >
              Create Account
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="btn-vedrio bg-white text-ink border-[1.5px] border-ink hover:bg-stone"
            >
              Sign In
            </button>
          </div>
        </div>
      </section>

      {/* ── FOOTER WITH INTERACTIVE DOT-MATRIX VEDRIO WORDMARK ───── */}
      <footer className="bg-paper text-ink mt-auto">
        <div className="rail pt-14 pb-10">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pb-12 border-b border-line">
            <div>
              <VedrioBrand subtitle="CRM" />
              <p className="text-[14px] text-soft mt-3 max-w-[300px] leading-relaxed">
                Unified lead inbox and pipeline workspace for WhatsApp Business, Instagram DMs, and web inquiries.
              </p>
            </div>

            <div>
              <h4 className="font-mono text-[11px] uppercase tracking-[0.08em] text-soft mb-3">
                Product
              </h4>
              <ul className="space-y-2 text-[14.5px] font-medium">
                <li><a href="#features" className="hover:underline">Features</a></li>
                <li><a href="#setup-guide" className="hover:underline">Setup Guide &amp; Meta</a></li>
                <li><a href="#how-it-works" className="hover:underline">How It Works</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-[11px] uppercase tracking-[0.08em] text-soft mb-3">
                Legal &amp; Support
              </h4>
              <ul className="space-y-2 text-[14.5px] font-medium">
                <li>
                  <a
                    href="https://vedrio.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    vedrio.com
                  </a>
                </li>
                <li>
                  <a
                    href="https://vedrio.com/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="https://vedrio.com/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a href="mailto:contact@vedrio.com" className="hover:underline">
                    contact@vedrio.com
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Interactive 94-circle Dot-Matrix Wordmark */}
          <div className="py-10 sm:py-14 border-b border-line">
            <VedrioDotWordmark />
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-[12px] uppercase tracking-[0.06em] text-soft">
            <span>&copy; 2026 VEDRIO. All rights reserved.</span>
            <span>
              Support:{' '}
              <a href="mailto:contact@vedrio.com" className="text-ink underline">
                contact@vedrio.com
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
