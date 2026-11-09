import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { COUNTRY_CODES, COUNTRY_REGIONS, countryName } from "../constants/countries";

/**
 * Picks the countries a feud is open to. Nothing picked means everywhere.
 * Visitors elsewhere don't see the feud listed and can't open or join it;
 * their country comes from their IP address on the server.
 *
 * `value` is a list of ISO country codes ("QA"); `onChange` gets the new list.
 */
export function CountryRestrictionPicker({ value = [], onChange, disabled = false }) {
  const [query, setQuery] = useState("");
  const picked = useMemo(() => new Set(value), [value]);

  const countries = useMemo(
    () =>
      COUNTRY_CODES.map((code) => ({ code, name: countryName(code, "en") })).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    []
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q);
  }, [countries, query]);

  const toggle = (code) => {
    if (picked.has(code)) onChange(value.filter((c) => c !== code));
    else onChange([...value, code]);
  };

  const addRegion = (codes) => {
    const next = [...value];
    codes.forEach((code) => {
      if (!picked.has(code)) next.push(code);
    });
    onChange(next);
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700">Where can players join from?</label>
      <p className="mt-1 text-xs text-gray-500">
        {value.length === 0
          ? "Everywhere. Pick countries to limit this feud to them: anyone elsewhere won't see it listed, and opening its link tells them it isn't available in their country."
          : `Only players in ${value.length === 1 ? "this country" : `these ${value.length} countries`} can see and join this feud.`}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {COUNTRY_REGIONS.map((region) => (
          <button
            key={region.key}
            type="button"
            disabled={disabled}
            onClick={() => addRegion(region.codes)}
            className="rounded-full border border-gray-300 px-3 py-1 text-xs font-medium text-gray-700 transition-colors hover:border-orange-400 hover:text-orange-600 disabled:opacity-50"
          >
            + {region.label}
          </button>
        ))}
        {value.length > 0 && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange([])}
            className="rounded-full px-3 py-1 text-xs font-medium text-gray-500 underline-offset-2 hover:text-gray-800 hover:underline disabled:opacity-50"
          >
            Clear (open everywhere)
          </button>
        )}
      </div>

      {value.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {value.map((code) => (
            <span
              key={code}
              className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-800"
            >
              {countryName(code, "en")}
              <button
                type="button"
                disabled={disabled}
                onClick={() => toggle(code)}
                aria-label={`Remove ${countryName(code, "en")}`}
                className="text-orange-600 hover:text-orange-900 disabled:opacity-50"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search countries"
        disabled={disabled}
        className="mt-3 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-400"
      />
      <div className="mt-2 max-h-56 overflow-y-auto rounded-md border border-gray-200">
        {shown.length === 0 ? (
          <p className="px-3 py-2 text-xs text-gray-500">No country matches "{query}".</p>
        ) : (
          shown.map((c) => (
            <label
              key={c.code}
              className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
            >
              <input
                type="checkbox"
                checked={picked.has(c.code)}
                onChange={() => toggle(c.code)}
                disabled={disabled}
                className="h-4 w-4"
              />
              {c.name}
            </label>
          ))
        )}
      </div>
    </div>
  );
}

export default CountryRestrictionPicker;
