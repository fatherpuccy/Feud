import { useState } from 'react';
import { Plus, X } from 'lucide-react';

export const PRIZE_INCLUDES_MAX = 50;
const ENTRY_MAX_LENGTH = 120;

// Splits typed or pasted text into entries: commas, semicolons and new lines
// all separate items, so "iPhone 17, MacBook" becomes two entries.
const splitEntries = (text) =>
  String(text || '')
    .split(/[,;\n]+/)
    .map((part) => part.trim().slice(0, ENTRY_MAX_LENGTH))
    .filter(Boolean);

/**
 * Everything a prize includes, one entry per item, entered as removable chips.
 * Text still in the field when it loses focus is added too, so moving on to the
 * next step never drops an entry the host typed but didn't confirm.
 */
export function PrizeIncludesInput({ entries = [], onChange, placeholder, disabled = false }) {
  const [draft, setDraft] = useState('');

  const add = (text) => {
    const next = [...entries];
    splitEntries(text).forEach((entry) => {
      const exists = next.some((e) => e.toLowerCase() === entry.toLowerCase());
      if (!exists && next.length < PRIZE_INCLUDES_MAX) next.push(entry);
    });
    if (next.length !== entries.length) onChange(next);
    setDraft('');
  };

  const remove = (index) => onChange(entries.filter((_, i) => i !== index));

  return (
    <div className='space-y-2'>
      {entries.length > 0 && (
        <ul className='flex flex-wrap gap-2'>
          {entries.map((entry, index) => (
            <li
              key={`${entry}-${index}`}
              className='inline-flex max-w-full items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 py-1 pl-3 pr-1.5 text-sm text-gray-800'
            >
              <span className='truncate'>{entry}</span>
              <button
                type='button'
                onClick={() => remove(index)}
                disabled={disabled}
                aria-label={`Remove ${entry}`}
                className='rounded-full p-0.5 text-gray-500 hover:bg-orange-100 hover:text-gray-800 disabled:opacity-50'
              >
                <X className='h-3.5 w-3.5' />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className='flex gap-2'>
        <input
          type='text'
          value={draft}
          disabled={disabled || entries.length >= PRIZE_INCLUDES_MAX}
          maxLength={ENTRY_MAX_LENGTH * 4}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add(draft);
            }
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData?.getData('text') || '';
            if (/[,;\n]/.test(pasted)) {
              e.preventDefault();
              add(`${draft}${pasted}`);
            }
          }}
          onBlur={() => {
            if (draft.trim()) add(draft);
          }}
          placeholder={placeholder}
          className='w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500 disabled:bg-gray-50'
        />
        <button
          type='button'
          onClick={() => add(draft)}
          disabled={disabled || !draft.trim()}
          className='inline-flex shrink-0 items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50'
        >
          <Plus className='h-4 w-4' />
          Add
        </button>
      </div>
    </div>
  );
}

export default PrizeIncludesInput;
