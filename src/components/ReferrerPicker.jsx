import React, { useId, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { PlayerAvatar } from "./PlayerAvatar";

const MAX_SUGGESTIONS = 8;

/**
 * Referral-code field that suggests the feud's actual players as you type, so
 * the code the player sends is a real username rather than a guess. `value` is
 * the text in the field; picking a suggestion sets it to that exact username.
 *
 * `copy` needs: noMatch.
 */
export function ReferrerPicker({ players = [], value = "", onChange, placeholder, copy, disabled = false, inputClassName = "" }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();

  const query = String(value || "").trim().toLowerCase();

  const selected = useMemo(
    () => (query ? players.find((p) => String(p.username || "").toLowerCase() === query) || null : null),
    [players, query]
  );

  // Names starting with what was typed come first, then names containing it.
  const suggestions = useMemo(() => {
    if (!query) return players.slice(0, MAX_SUGGESTIONS);
    const starts = [];
    const contains = [];
    players.forEach((p) => {
      const name = String(p.username || "").toLowerCase();
      if (name.startsWith(query)) starts.push(p);
      else if (name.includes(query)) contains.push(p);
    });
    return [...starts, ...contains].slice(0, MAX_SUGGESTIONS);
  }, [players, query]);

  // Hidden once the field already holds the only matching player, so Enter
  // submits the form as usual.
  const showList = open && !disabled && players.length > 0 && !(selected && suggestions.length === 1);

  const pick = (player) => {
    onChange(player.username);
    setOpen(false);
  };

  const handleKeyDown = (event) => {
    if (!showList || suggestions.length === 0) {
      if (event.key === "ArrowDown" && players.length > 0) {
        setOpen(true);
        setActive(0);
        event.preventDefault();
      }
      return;
    }
    if (event.key === "ArrowDown") {
      setActive((i) => (i + 1) % suggestions.length);
      event.preventDefault();
    } else if (event.key === "ArrowUp") {
      setActive((i) => (i - 1 + suggestions.length) % suggestions.length);
      event.preventDefault();
    } else if (event.key === "Enter") {
      // Picks the highlighted player instead of submitting the form.
      pick(suggestions[Math.min(active, suggestions.length - 1)]);
      event.preventDefault();
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      {selected && (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center">
          <PlayerAvatar picture={selected.profile_picture} seed={selected.id || selected.username} size={20} />
        </span>
      )}
      <input
        type="text"
        autoComplete="off"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        className={`${inputClassName} ${selected ? "pl-10 pr-9" : ""}`}
      />
      {selected && (
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[color:var(--k-live-text)]">
          <Check className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto border border-[color:var(--k-border)] bg-[color:var(--k-bg)] py-1 shadow-lg"
        >
          {suggestions.length === 0 ? (
            <li className="px-3 py-2 text-xs text-[color:var(--k-muted)]">{copy?.noMatch}</li>
          ) : (
            suggestions.map((p, i) => (
              <li
                key={p.id || p.username}
                role="option"
                aria-selected={i === active}
                // mousedown, not click: it fires before the input's blur closes the list.
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(p);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm text-[color:var(--k-fg)] ${
                  i === active ? "bg-[color:var(--k-surface)]" : ""
                }`}
              >
                <PlayerAvatar picture={p.profile_picture} seed={p.id || p.username} size={22} />
                <span className="truncate">{p.username}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

export default ReferrerPicker;
