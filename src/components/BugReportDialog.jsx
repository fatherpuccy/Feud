import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bug, CheckCircle2, Loader2, X } from 'lucide-react';
import { bugReportSubmit } from '../api/feudgamingplatformService';

const MIN_LENGTH = 10;
const MAX_LENGTH = 5000;

// The page's theme colours, with the light theme's values for pages that
// don't define them.
const FG = 'text-[color:var(--k-fg,#0b0e0f)]';
const MUTED = 'text-[color:var(--k-muted,#5f6368)]';
const FAINT = 'text-[color:var(--k-faint,#9ca3af)]';
const BORDER = 'border-[color:var(--k-border,#d4d4d8)]';
const DIVIDER = 'border-[color:var(--k-elevated,#e6e6ea)]';
const fieldClass = `mt-1.5 w-full rounded-sm border ${BORDER} bg-[color:var(--k-surface,#f4f4f5)] px-3 py-2 text-sm ${FG} placeholder:text-[color:var(--k-faint,#9ca3af)] transition-colors focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500`;
const labelClass = `block text-[10px] font-bold uppercase tracking-widest ${MUTED}`;
const primaryClass =
  'inline-flex items-center justify-center gap-2 bg-orange-500 px-6 py-3 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-orange-400 disabled:cursor-not-allowed disabled:bg-neutral-400 disabled:opacity-50';

/**
 * The footer's "Report a bug" window. Sends the visitor's description (plus
 * the page URL and browser, attached by bugReportSubmit) to the admin panel's
 * Bug Reports page.
 *
 * Portaled into `container` (the page's themed shell, when it has one) so the
 * theme's colour variables and font still apply.
 */
export function BugReportDialog({ open, onClose, container }) {
  const [description, setDescription] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);
  const textareaRef = useRef(null);
  // Read through a ref: the pages re-render often (leaderboard polling) and pass
  // a new onClose each time, which must not reset a report being written.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Each opening starts from a clean form.
  useEffect(() => {
    if (!open) return undefined;
    setDescription('');
    setEmail('');
    setWebsite('');
    setError(null);
    setSent(false);
    const focusTimer = setTimeout(() => textareaRef.current?.focus(), 50);
    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!open) return null;

  const tooShort = description.trim().length < MIN_LENGTH;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (tooShort || sending) return;
    setSending(true);
    setError(null);
    try {
      await bugReportSubmit({ description: description.trim(), contactEmail: email.trim(), website });
      setSent(true);
    } catch (err) {
      setError(err?.message || 'Your report could not be sent. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return createPortal(
    <div
      className='fixed inset-0 z-[200] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4'
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby='bug-report-title'
        className={`relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-y-auto rounded-sm border-t ${BORDER} bg-[color:var(--k-bg,#ffffff)] ${FG} shadow-2xl sm:border`}
      >
        {sent ? (
          <div className='px-5 py-10 text-center'>
            <CheckCircle2 className='mx-auto h-10 w-10 text-[color:var(--k-live-text,#15803d)]' />
            <h2 id='bug-report-title' className='mt-4 text-sm font-bold uppercase tracking-wide'>Thanks for the report!</h2>
            <p className={`mt-1.5 text-xs font-light leading-relaxed ${MUTED}`}>It went straight to the Feud team. We'll look into it.</p>
            <button type='button' onClick={onClose} className={`${primaryClass} mt-6 w-full max-w-xs`}>
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className={`flex items-start gap-3 border-b ${DIVIDER} px-5 pb-4 pt-5`}>
              <Bug className='mt-0.5 h-4 w-4 shrink-0 text-orange-500' aria-hidden='true' />
              <div className='min-w-0 flex-1'>
                <h2 id='bug-report-title' className='text-sm font-bold uppercase tracking-wide'>Report a bug</h2>
                <p className={`mt-1.5 text-xs font-light leading-relaxed ${MUTED}`}>
                  Tell us what went wrong: what you did, what you expected, and what happened instead.
                </p>
              </div>
              <button
                type='button'
                onClick={onClose}
                aria-label='Close'
                className={`-mr-1.5 -mt-1 shrink-0 p-1.5 ${MUTED} transition-colors hover:text-[color:var(--k-fg,#0b0e0f)]`}
              >
                <X className='h-5 w-5' />
              </button>
            </div>

            <div className='px-5 py-4'>
              <label htmlFor='bug-report-description' className={labelClass}>
                What happened?
              </label>
              <textarea
                id='bug-report-description'
                ref={textareaRef}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={MAX_LENGTH}
                rows={6}
                placeholder='e.g. On the feud page, tapping Start Attempt on my phone does nothing after I bought a Boost.'
                className={`${fieldClass} resize-y`}
              />
              <div className={`mt-1 text-right font-mono text-[11px] ${FAINT}`}>
                {description.length}/{MAX_LENGTH}
              </div>

              <label htmlFor='bug-report-email' className={`${labelClass} mt-3`}>
                Your email <span className='font-normal normal-case tracking-normal'>(if you'd like us to follow up)</span>
              </label>
              <input
                id='bug-report-email'
                type='email'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete='email'
                className={fieldClass}
              />

              {/* Honeypot: hidden from people, filled in by bots. */}
              <input
                type='text'
                name='website'
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete='off'
                aria-hidden='true'
                className='absolute -left-[9999px] h-0 w-0 opacity-0'
              />

              <p className={`mt-3 text-[11px] font-light leading-relaxed ${MUTED}`}>
                The page you're on and your browser type are included automatically.
              </p>

              {error && (
                <p className='mt-3 text-xs text-[color:var(--k-danger,#b91c1c)]'>{error}</p>
              )}
            </div>

            <div className={`flex items-center gap-3 border-t ${DIVIDER} px-5 py-4`}>
              <button
                type='button'
                onClick={onClose}
                className={`px-4 py-3 text-xs font-bold uppercase tracking-widest ${MUTED} transition-colors hover:text-[color:var(--k-fg,#0b0e0f)]`}
              >
                Cancel
              </button>
              <button type='submit' disabled={tooShort || sending} className={`${primaryClass} flex-1`}>
                {sending && <Loader2 className='h-4 w-4 animate-spin' aria-hidden='true' />}
                Send report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    container || document.body
  );
}

export default BugReportDialog;
