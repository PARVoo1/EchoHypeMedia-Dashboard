import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FilePlus2, RefreshCw } from 'lucide-react';
import type {
  CreateTemplateResponse,
  TemplateCategory,
  ToastType,
  WhatsAppTemplate,
} from '../types';
import {
  createWhatsAppTemplateRequest,
  fetchWhatsAppTemplatesRequest,
  UnauthorizedError,
} from '../utils/api';

interface TemplatesTabProps {
  onUnauthorized: () => void;
  onNotify: (msg: string, type: ToastType) => void;
}

const SNAKE_CASE_REGEX = /^[a-z0-9_]+$/;

function statusBadgeClass(status: string): string {
  const up = status.toUpperCase();
  if (up === 'APPROVED') return 'bg-lime text-ink border-ink';
  if (up === 'REJECTED') return 'bg-red-100 text-[#7f1d1d] border-[#b3121a]';
  return 'bg-stone text-ink border-ink/40';
}

export function TemplatesTab({ onUnauthorized, onNotify }: TemplatesTabProps) {
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Create form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<TemplateCategory>('UTILITY');
  const [language, setLanguage] = useState('en_US');
  const [bodyText, setBodyText] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [lastCreated, setLastCreated] = useState<CreateTemplateResponse | null>(null);

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await fetchWhatsAppTemplatesRequest();
      setTemplates(list);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setLoadError(err instanceof Error ? err.message : 'Failed to load templates.');
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().toLowerCase();
    const cleanLang = language.trim() || 'en_US';
    const cleanBody = bodyText.trim();

    if (!cleanName || !cleanBody) {
      setFormError('Template name and body text are required.');
      return;
    }
    if (!SNAKE_CASE_REGEX.test(cleanName)) {
      setFormError('Use lowercase snake_case only (letters a-z, numbers 0-9, underscores).');
      return;
    }

    setFormError(null);
    setLastCreated(null);
    setCreating(true);

    try {
      const response = await createWhatsAppTemplateRequest({
        name: cleanName,
        category,
        language: cleanLang,
        bodyText: cleanBody,
      });
      setLastCreated(response);
      setName('');
      setBodyText('');
      onNotify(`Template "${cleanName}" submitted to Meta.`, 'success');
      await loadTemplates();
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      const msg = err instanceof Error ? err.message : 'Failed to create template.';
      setFormError(msg);
      onNotify(msg, 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.35fr] gap-6 items-start">
      {/* Create Template Form */}
      <section className="bg-white border-[1.5px] border-ink shadow-[4px_4px_0_#1b1026]">
        <div className="bg-ink text-paper px-5 py-3 flex items-center gap-2 font-mono text-[11.5px] uppercase tracking-[0.07em]">
          <FilePlus2 className="h-4 w-4 text-lime" />
          Create WhatsApp Template
        </div>

        <form onSubmit={handleCreate} className="p-5 space-y-4" noValidate>
          {formError && (
            <div className="border border-[#b3121a] bg-red-100 text-[#7f1d1d] px-3.5 py-2.5 text-[13px] font-medium">
              {formError}
            </div>
          )}

          {lastCreated && (
            <div className="border border-ink bg-lime/45 text-ink px-3.5 py-3 text-[13px]">
              <div className="flex items-center gap-2 font-semibold mb-1">
                <CheckCircle2 className="h-4 w-4" />
                Submitted to Meta
              </div>
              <div className="font-mono text-[11px] space-y-0.5 break-all">
                {lastCreated.name && <div>Name: {String(lastCreated.name)}</div>}
                {lastCreated.status && <div>Status: {String(lastCreated.status)}</div>}
                {lastCreated.id && <div>ID: {String(lastCreated.id)}</div>}
                {lastCreated.message && <div>{String(lastCreated.message)}</div>}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="tpl-name"
              className="flex justify-between font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1"
            >
              <span>Template Name</span>
              <span className="text-soft">lowercase_snake_case</span>
            </label>
            <input
              id="tpl-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
              placeholder="e.g. appointment_reminder_v1"
              className="vedrio-input font-mono text-[13.5px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="tpl-category"
                className="block font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1"
              >
                Category
              </label>
              <select
                id="tpl-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TemplateCategory)}
                className="vedrio-select vedrio-input bg-white text-[13.5px] font-medium"
              >
                <option value="UTILITY">UTILITY</option>
                <option value="MARKETING">MARKETING</option>
                <option value="AUTHENTICATION">AUTHENTICATION</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="tpl-language"
                className="block font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1"
              >
                Language
              </label>
              <input
                id="tpl-language"
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                placeholder="en_US"
                className="vedrio-input font-mono text-[13.5px]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tpl-body"
              className="block font-mono text-[11px] uppercase tracking-[0.07em] text-ink font-medium mb-1"
            >
              Body Text
            </label>
            <textarea
              id="tpl-body"
              rows={4}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder="Hello! Thanks for reaching out to Vedrio. Reply YES to confirm your booking."
              className="vedrio-input resize-y text-[14px]"
            />
          </div>

          <button type="submit" disabled={creating} className="btn-vedrio btn-ink w-full">
            {creating ? 'Submitting to Meta...' : 'Create Template'}
          </button>
        </form>
      </section>

      {/* Templates List */}
      <section className="bg-white border-[1.5px] border-ink shadow-[4px_4px_0_#1b1026] overflow-hidden">
        <div className="bg-ink text-paper px-5 py-3 flex items-center justify-between gap-3 font-mono text-[11.5px] uppercase tracking-[0.07em]">
          <span>Templates ({templates.length})</span>
          <button
            type="button"
            onClick={loadTemplates}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-paper/80 hover:text-lime transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-[13.5px]">
            <thead>
              <tr className="bg-stone/70 border-b border-line font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink">
                <th className="text-left py-3 px-4 font-medium">Name</th>
                <th className="text-left py-3 px-4 font-medium">Category</th>
                <th className="text-left py-3 px-4 font-medium">Language</th>
                <th className="text-left py-3 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-14 text-center font-mono text-xs uppercase tracking-[0.08em] text-soft"
                  >
                    Loading templates...
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={4} className="py-10 px-5 text-center text-[#7f1d1d] bg-red-50">
                    {loadError}
                  </td>
                </tr>
              ) : templates.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-14 px-5 text-center">
                    <p className="font-display text-lg font-semibold uppercase text-ink mb-1">
                      No templates yet
                    </p>
                    <p className="text-[13.5px] text-soft">
                      Use the form on the left to submit your first WhatsApp template to Meta.
                    </p>
                  </td>
                </tr>
              ) : (
                templates.map((tpl) => (
                  <tr
                    key={`${tpl.id || tpl.name}-${tpl.language}`}
                    className="border-b border-line last:border-b-0 odd:bg-paper/45"
                  >
                    <td className="py-3.5 px-4 font-mono text-[12.5px] font-medium text-ink">
                      {tpl.name}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11.5px] uppercase text-soft">
                      {tpl.category}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[12px] text-ink">
                      {tpl.language}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block font-mono text-[10px] font-semibold uppercase tracking-[0.07em] px-2 py-0.5 border ${statusBadgeClass(
                          tpl.status
                        )}`}
                      >
                        {tpl.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
