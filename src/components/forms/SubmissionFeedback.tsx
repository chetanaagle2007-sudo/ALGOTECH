import { useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, Mail } from 'lucide-react';
import { SITE_CONFIG } from '@/data/site';
import { trackBusinessEvent } from '@/lib/analytics';
import type { SubmissionResult } from '@/lib/submissions';

interface SubmissionFeedbackProps {
  result: SubmissionResult | null;
  formattedSummary: string;
}

/**
 * Displays verified success, delivery error, or honest unconfigured-integration notices.
 */
export function SubmissionFeedback({ result, formattedSummary }: SubmissionFeedbackProps) {
  const [copied, setCopied] = useState(false);

  if (!result) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedSummary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  if (result.ok) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-[#10B981]/45 bg-[#10B981]/12 p-4 text-sm text-[#F8FAFC]"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#34D399]">Enquiry received</p>
            <p className="mt-1 text-[#F8FAFC]/90">{result.message}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="rounded-xl border border-amber-500/45 bg-amber-500/10 p-4 text-sm text-[#F8FAFC]"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-amber-300">
            {result.unconfigured
              ? 'Delivery Endpoint Not Configured'
              : result.duplicateBlocked
                ? 'Duplicate Submission Prevented'
                : result.confirmationUnknown ? 'Enquiry confirmation unavailable' : 'Enquiry could not be submitted'}
          </p>
          <p className="mt-1 leading-relaxed text-[#F8FAFC]/90">{result.message}</p>
          {result.correlationId && (
            <p className="mt-1.5 font-mono text-xs text-[#94A3B8]">
              Reference ID: {result.correlationId}
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#334155] bg-[#090B10] px-3 py-1.5 text-xs font-medium text-[#F8FAFC] transition-colors hover:border-[#34D399]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                  Summary Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
                  Copy Formatted Enquiry
                </>
              )}
            </button>

            {SITE_CONFIG.publicEmail && !result.confirmationUnknown && !result.duplicateBlocked && (
              <a
                href={`mailto:${SITE_CONFIG.publicEmail}?body=${encodeURIComponent(formattedSummary)}`}
                onClick={() => trackBusinessEvent('email_contact_click', { contact_location: 'submission_fallback' })}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#10B981]/40 bg-[#10B981]/15 px-3 py-1.5 text-xs font-medium text-[#34D399] transition-colors hover:bg-[#10B981]/25"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                Open Email Client
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
