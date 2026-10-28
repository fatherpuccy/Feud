import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bug, CheckCircle2, Loader2, X } from 'lucide-react';
import { bugReportSubmit } from '../api/feudgamingplatformService';

const MIN_LENGTH = 10;
const MAX_LENGTH = 5000;

/**
 * The footer's "Report a bug" window. Sends the visitor's description (plus
 * the page URL and browser, attached by bugReportSubmit) to the admin panel's
 * Bug Reports page.
 */
export function BugReportDialog({ open, onClose }) {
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
      className='fixed inset-0 z-[200] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4'
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby='bug-report-title'
        className='relative w-full max-w-lg rounded-t-2xl bg-white p-5 text-neutral-900 shadow-xl sm:rounded-2xl sm:p-6'
      >
        <button
          type='button'
          onClick={onClose}
          aria-label='Close'
          className='absolute right-3 top-3 rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900'
        >
          <X className='h-5 w-5' />
        </button>

        {sent ? (
          <div className='py-6 text-center'>
            <CheckCircle2 className='mx-auto h-10 w-10 text-emerald-600' />
            <h2 id='bug-report-title' className='mt-3 text-lg font-bold'>Thanks for the report!</h2>
            <p className='mt-1 text-sm text-neutral-600'>It went straight to the Feud team. We'll look into it.</p>
            <button
              type='button'
              onClick={onClose}
              className='mt-5 rounded-full bg-neutral-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-neutral-700'
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className='flex items-center gap-2 pr-8'>
              <Bug className='h-5 w-5 text-orange-500' />
              <h2 id='bug-report-title' className='text-lg font-bold'>Report a bug</h2>
            </div>
            <p className='mt-1 text-sm text-neutral-600'>
              Tell us what went wrong: what you did, what you expected, and what happened instead.
            </p>

            <label htmlFor='bug-report-description' className='mt-4 block text-sm font-medium text-neutral-800'>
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
              className='mt-1.5 w-full resize-y rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500'
            />
            <div className='mt-1 text-right text-xs text-neutral-400'>
              {description.length}/{MAX_LENGTH}
            </div>

            <label htmlFor='bug-report-email' className='mt-2 block text-sm font-medium text-neutral-800'>
              Your email <span className='font-normal text-neutral-500'>(if you'd like us to follow up)</span>
            </label>
            <input
              id='bug-report-email'
              type='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete='email'
              className='mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500'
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

            <p className='mt-3 text-xs text-neutral-500'>
              The page you're on and your browser type are included automatically.
            </p>

            {error && (
              <div className='mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700'>{error}</div>
            )}

            <div className='mt-5 flex justify-end gap-2'>
              <button
                type='button'
                onClick={onClose}
                className='rounded-full px-5 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-100'
              >
                Cancel
              </button>
              <button
                type='submit'
                disabled={tooShort || sending}
                className='inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50'
              >
                {sending && <Loader2 className='h-4 w-4 animate-spin' />}
                Send report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}

export default BugReportDialog;
