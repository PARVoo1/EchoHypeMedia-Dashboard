import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bot,
  FileText,
  Lock,
  MessageSquare,
  Phone,
  RefreshCw,
  Send,
  Smartphone,
  User,
  X,
} from 'lucide-react';
import type {
  Lead,
  MessageResponseDto,
  MetaStatusResponse,
  ToastType,
  WhatsAppTemplate,
} from '../types';
import {
  ApiError,
  fetchLeadMessagesRequest,
  fetchWhatsAppTemplatesRequest,
  sendLeadReplyRequest,
  UnauthorizedError,
} from '../utils/api';
import { formatTime } from '../utils/format';

interface ChatDrawerProps {
  lead: Lead | null;
  metaStatus: MetaStatusResponse;
  onClose: () => void;
  onUnauthorized: () => void;
  onLeadContacted: (leadId: number | string) => void;
  onNotify: (msg: string, type: ToastType) => void;
}

function getMessageText(msg: MessageResponseDto): string {
  return msg.text || msg.content || msg.body || (msg.templateName ? `[Template: ${msg.templateName}]` : '');
}

function getSenderMeta(msg: MessageResponseDto) {
  const isInbound = msg.direction === 'INBOUND';
  const sender = (msg.sender || msg.senderType || (isInbound ? 'CUSTOMER' : 'DASHBOARD_HUMAN')).toUpperCase();

  if (isInbound || sender === 'CUSTOMER') {
    return {
      isOutbound: false,
      label: 'Customer',
      bubbleClass: 'bg-white text-ink border border-ink/25',
      icon: User,
    };
  }
  if (sender === 'PHONE_APP_ECHO') {
    return {
      isOutbound: true,
      label: 'Sent from Phone App',
      bubbleClass: 'bg-plum text-paper border border-plum',
      icon: Smartphone,
    };
  }
  if (sender === 'AI_BOT') {
    return {
      isOutbound: true,
      label: 'AI Assistant',
      bubbleClass: 'bg-stone text-ink border border-ink',
      icon: Bot,
    };
  }
  return {
    isOutbound: true,
    label: 'You (Dashboard)',
    bubbleClass: 'bg-lime text-ink border border-ink',
    icon: Send,
  };
}

function is24HourWindowError(err: ApiError): boolean {
  const codeStr = String(err.code || '');
  const msg = err.message.toLowerCase();
  return (
    codeStr === '131047' ||
    msg.includes('131047') ||
    msg.includes('24-hour') ||
    msg.includes('24 hour') ||
    msg.includes('re-engagement')
  );
}

export function ChatDrawer({
  lead,
  metaStatus,
  onClose,
  onUnauthorized,
  onLeadContacted,
  onNotify,
}: ChatDrawerProps) {
  const [messages, setMessages] = useState<MessageResponseDto[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [replyMode, setReplyMode] = useState<'text' | 'template'>('text');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [windowError, setWindowError] = useState<string | null>(null);

  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [selectedTemplateKey, setSelectedTemplateKey] = useState('');

  const bottomRef = useRef<HTMLDivElement>(null);
  const lastLeadIdRef = useRef<number | string | null>(null);
  const onCloseRef = useRef(onClose);
  const onUnauthorizedRef = useRef(onUnauthorized);
  onCloseRef.current = onClose;
  onUnauthorizedRef.current = onUnauthorized;

  const leadId = lead?.id ?? null;
  const isOpen = leadId !== null;
  const channel = (lead?.channel || 'WEBSITE').toUpperCase();
  const isWhatsApp = channel === 'WHATSAPP';
  const isInstagram = channel === 'INSTAGRAM';
  const isWebsite = !isWhatsApp && !isInstagram;
  const isWhatsAppRef = useRef(isWhatsApp);
  isWhatsAppRef.current = isWhatsApp;
  const leadIdRef = useRef<number | string | null>(leadId);
  leadIdRef.current = leadId;

  const composerDisabledReason = isWebsite
    ? 'Direct replies are unavailable for website form leads. Contact them via phone or email.'
    : isWhatsApp && !metaStatus.whatsappConnected
    ? 'Connect your WhatsApp Business account in Meta Integrations above to send replies.'
    : isInstagram && !metaStatus.instagramConnected
    ? 'Connect your Instagram account in Meta Integrations above to send replies.'
    : null;

  const loadMessages = useCallback(
    async (targetLeadId?: number | string, opts?: { silent?: boolean }) => {
      const idToFetch = targetLeadId ?? leadIdRef.current;
      if (idToFetch === null) return;
      if (!opts?.silent) setLoadingMessages(true);
      setLoadError(null);
      try {
        const data = await fetchLeadMessagesRequest(idToFetch);
        if (leadIdRef.current === idToFetch) {
          setMessages(data);
        }
      } catch (err) {
        if (err instanceof UnauthorizedError) {
          onUnauthorizedRef.current();
          return;
        }
        if (leadIdRef.current === idToFetch) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load messages.');
        }
      } finally {
        if (!opts?.silent && leadIdRef.current === idToFetch) {
          setLoadingMessages(false);
        }
      }
    },
    []
  );

  const loadTemplates = useCallback(async (targetLeadId?: number | string) => {
    const idToFetch = targetLeadId ?? leadIdRef.current;
    if (idToFetch === null || !isWhatsAppRef.current) return;
    setLoadingTemplates(true);
    try {
      const list = await fetchWhatsAppTemplatesRequest();
      if (leadIdRef.current !== idToFetch) return;
      setTemplates(list);
      const firstApproved = list.find((t) => t.status === 'APPROVED') || list[0];
      if (firstApproved) {
        setSelectedTemplateKey(`${firstApproved.name}::${firstApproved.language}`);
      }
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorizedRef.current();
        return;
      }
      console.error('Failed to load templates for drawer:', err);
    } finally {
      if (leadIdRef.current === idToFetch) {
        setLoadingTemplates(false);
      }
    }
  }, []);

  // Overlay Escape key & body scroll lock (uses ref so callback identity never resets draft)
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Reset draft & fetch conversation ONLY when selected leadId actually changes
  useEffect(() => {
    if (leadId === null) {
      lastLeadIdRef.current = null;
      return;
    }
    if (lastLeadIdRef.current === leadId) return;
    lastLeadIdRef.current = leadId;

    setReplyMode('text');
    setText('');
    setWindowError(null);
    setMessages([]);
    loadMessages(leadId);
    if (isWhatsAppRef.current) {
      loadTemplates(leadId);
    }
  }, [leadId, loadMessages, loadTemplates]);

  useEffect(() => {
    if (!loadingMessages && messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, loadingMessages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead || composerDisabledReason || sending) return;

    setWindowError(null);

    if (replyMode === 'text') {
      const trimmed = text.trim();
      if (!trimmed) return;

      setSending(true);
      try {
        const msg = await sendLeadReplyRequest(lead.id, { text: trimmed });
        setMessages((prev) => [
          ...prev,
          {
            ...msg,
            id: msg.id ?? `local-${Date.now()}`,
            direction: msg.direction || 'OUTBOUND',
            sender: msg.sender || msg.senderType || 'DASHBOARD_HUMAN',
            text: msg.text ?? msg.content ?? msg.body ?? trimmed,
            createdAt: msg.createdAt ?? msg.timestamp ?? new Date().toISOString(),
          },
        ]);
        setText('');
        if (lead.status === 'NEW') {
          onLeadContacted(lead.id);
        }
        onNotify('Reply sent.', 'success');
      } catch (err) {
        if (err instanceof UnauthorizedError) {
          onUnauthorized();
          return;
        }
        if (err instanceof ApiError && is24HourWindowError(err)) {
          setWindowError(
            'Meta 24-hour customer service window has expired (code 131047). Select an approved WhatsApp Template below to re-engage this customer.'
          );
          if (isWhatsApp) setReplyMode('template');
          return;
        }
        onNotify(err instanceof Error ? err.message : 'Failed to send reply.', 'error');
      } finally {
        setSending(false);
      }
      return;
    }

    // Template reply mode (WhatsApp)
    if (!selectedTemplateKey) {
      onNotify('Select a WhatsApp template first.', 'warning');
      return;
    }
    const [templateName, languageCode] = selectedTemplateKey.split('::');
    setSending(true);
    try {
      const msg = await sendLeadReplyRequest(lead.id, {
        templateName,
        languageCode: languageCode || 'en_US',
      });
      setMessages((prev) => [
        ...prev,
        {
          ...msg,
          id: msg.id ?? `local-${Date.now()}`,
          direction: msg.direction || 'OUTBOUND',
          sender: msg.sender || msg.senderType || 'DASHBOARD_HUMAN',
          templateName: msg.templateName ?? templateName,
          text: msg.text ?? msg.content ?? msg.body ?? `[Template: ${templateName}]`,
          createdAt: msg.createdAt ?? msg.timestamp ?? new Date().toISOString(),
        },
      ]);
      if (lead.status === 'NEW') {
        onLeadContacted(lead.id);
      }
      onNotify(`Template "${templateName}" sent.`, 'success');
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      onNotify(err instanceof Error ? err.message : 'Failed to send template.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence>
      {lead && (
        <div
          className="fixed inset-0 z-[115] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="chat-drawer-title"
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
            key={String(lead.id)}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            className="relative z-10 flex flex-col w-full max-w-[500px] h-full bg-paper border-l-2 border-ink"
          >
            {/* Header */}
            <div className="bg-ink text-paper px-5 py-4 border-b border-white/15 shrink-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span
                      className={`font-mono text-[10px] font-semibold uppercase tracking-[0.08em] px-2 py-0.5 ${
                        isWhatsApp
                          ? 'bg-lime text-ink'
                          : isInstagram
                          ? 'bg-meta text-white'
                          : 'bg-white/15 text-paper'
                      }`}
                    >
                      {channel}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] px-2 py-0.5 border border-white/25 text-paper/85">
                      {lead.status}
                    </span>
                    {lead.aiPaused && (
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] px-2 py-0.5 bg-plum text-lime border border-lime/40">
                        AI Paused
                      </span>
                    )}
                  </div>
                  <h3
                    id="chat-drawer-title"
                    className="font-display text-xl font-semibold uppercase tracking-[-0.02em] truncate"
                  >
                    {lead.name || 'Unnamed Lead'}
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 mt-0.5 font-mono text-[11px] text-paper/70">
                    {(lead.phoneNumber || lead.contactId) && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {lead.phoneNumber || lead.contactId}
                      </span>
                    )}
                    {lead.email && <span>{lead.email}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label="Refresh messages"
                    onClick={() => loadMessages()}
                    disabled={loadingMessages}
                    className="p-1.5 text-paper/80 hover:text-lime transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`h-4 w-4 ${loadingMessages ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    aria-label="Close chat drawer"
                    onClick={onClose}
                    className="p-1.5 text-paper/80 hover:text-lime transition-colors cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Conversation Thread */}
            <div className="flex-1 overflow-y-auto px-4 py-5 space-y-3.5 bg-paper">
              {loadingMessages ? (
                <div className="py-16 text-center font-mono text-xs uppercase tracking-[0.08em] text-soft">
                  Loading conversation...
                </div>
              ) : loadError ? (
                <div className="border border-[#b3121a] bg-red-100 text-[#7f1d1d] p-4 text-[13px]">
                  <p className="font-semibold mb-1">Could not load messages</p>
                  <p>{loadError}</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="py-16 text-center text-soft">
                  <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="font-display text-base font-semibold text-ink uppercase">
                    No messages yet
                  </p>
                  <p className="text-[13.5px] mt-1">
                    {lead.biggestChallenge
                      ? `Initial note: "${lead.biggestChallenge}"`
                      : 'Send a reply below to start the conversation.'}
                  </p>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const meta = getSenderMeta(msg);
                  const Icon = meta.icon;
                  const bodyText = getMessageText(msg);
                  const time = formatTime(msg.createdAt || msg.timestamp);
                  return (
                    <div
                      key={String(msg.id ?? idx)}
                      className={`flex flex-col ${meta.isOutbound ? 'items-end' : 'items-start'}`}
                    >
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.06em] text-soft mb-1 px-0.5">
                        <Icon className="h-3 w-3" />
                        {meta.label}
                        {time && <span>&middot; {time}</span>}
                      </span>
                      <div
                        className={`max-w-[85%] px-3.5 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap break-words ${meta.bubbleClass}`}
                      >
                        {bodyText}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* 24-Hour Window Warning Banner */}
            {windowError && (
              <div className="mx-4 mb-3 border border-[#b3121a] bg-red-100 text-[#7f1d1d] p-3 text-[12.5px] flex items-start gap-2.5 shrink-0">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold mb-0.5">24-Hour Reply Window Closed</p>
                  <p>{windowError}</p>
                </div>
              </div>
            )}

            {/* Reply Composer */}
            <div className="border-t-2 border-ink bg-stone/75 p-4 shrink-0">
              {composerDisabledReason ? (
                <div className="flex items-start gap-2.5 bg-paper border border-ink/30 p-3 text-[13px] text-ink">
                  <Lock className="h-4 w-4 text-plum shrink-0 mt-0.5" />
                  <p className="leading-snug">{composerDisabledReason}</p>
                </div>
              ) : (
                <form onSubmit={handleSend} className="space-y-2.5">
                  {isWhatsApp && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setReplyMode('text')}
                        className={`inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] px-2.5 py-1 border cursor-pointer transition-colors ${
                          replyMode === 'text'
                            ? 'bg-ink text-lime border-ink'
                            : 'bg-paper text-ink border-ink/30 hover:border-ink'
                        }`}
                      >
                        <MessageSquare className="h-3 w-3" />
                        Text Reply
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyMode('template');
                          if (templates.length === 0) loadTemplates();
                        }}
                        className={`inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] px-2.5 py-1 border cursor-pointer transition-colors ${
                          replyMode === 'template'
                            ? 'bg-ink text-lime border-ink'
                            : 'bg-paper text-ink border-ink/30 hover:border-ink'
                        }`}
                      >
                        <FileText className="h-3 w-3" />
                        Send Template
                      </button>
                    </div>
                  )}

                  {replyMode === 'text' ? (
                    <div className="flex gap-2 items-end">
                      <textarea
                        rows={2}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSend(e);
                          }
                        }}
                        placeholder={`Reply via ${isWhatsApp ? 'WhatsApp' : 'Instagram'}...`}
                        className="vedrio-input flex-1 resize-none text-[14px]"
                      />
                      <button
                        type="submit"
                        disabled={sending || !text.trim()}
                        className="btn-vedrio btn-ink shrink-0 min-h-[3.1rem] px-4"
                      >
                        <Send className="h-4 w-4" />
                        <span className="hidden sm:inline">{sending ? 'Sending...' : 'Send'}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {loadingTemplates ? (
                        <p className="font-mono text-[11.5px] uppercase text-soft">
                          Loading WhatsApp templates...
                        </p>
                      ) : templates.length === 0 ? (
                        <p className="text-[13px] text-soft bg-paper border border-line p-2.5">
                          No templates available yet. Create one in the <strong>WhatsApp Templates</strong> tab.
                        </p>
                      ) : (
                        <select
                          aria-label="Select WhatsApp template"
                          value={selectedTemplateKey}
                          onChange={(e) => setSelectedTemplateKey(e.target.value)}
                          className="vedrio-select vedrio-input bg-white text-[13.5px] font-medium"
                        >
                          {templates.map((tpl) => (
                            <option
                              key={`${tpl.name}::${tpl.language}`}
                              value={`${tpl.name}::${tpl.language}`}
                            >
                              {tpl.name} ({tpl.language}) — {tpl.status}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="submit"
                        disabled={sending || templates.length === 0 || !selectedTemplateKey}
                        className="btn-vedrio btn-ink w-full"
                      >
                        <FileText className="h-4 w-4" />
                        {sending ? 'Sending Template...' : 'Send WhatsApp Template'}
                      </button>
                    </div>
                  )}
                </form>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
