export const APP_LANGUAGE_STORAGE_KEY = "feud_marketplace_language";
export const APP_LANGUAGE_EVENT = "feud-language-change";
export const APP_LANGUAGE_VALUES = ["en", "fr", "es", "pt", "de", "it", "zh", "ja", "ar"];

// Languages written right to left. Pages that translate set dir="rtl" on
// their own root for these, so untranslated pages keep their layout.
export const RTL_LANGUAGES = new Set(["ar"]);
export const languageDirection = (language) => (RTL_LANGUAGES.has(language) ? "rtl" : "ltr");

export const normalizeAppLanguage = (value, fallback = "en") => {
  const normalized = String(value || "").trim().toLowerCase().slice(0, 2);
  return APP_LANGUAGE_VALUES.includes(normalized) ? normalized : fallback;
};

export const readAppLanguageFromSearch = (search = "") => {
  const params = new URLSearchParams(search || "");
  const candidate = normalizeAppLanguage(params.get("lang"), "");
  return APP_LANGUAGE_VALUES.includes(candidate) ? candidate : null;
};

export const getStoredAppLanguage = (fallback = "en") => {
  if (typeof window === "undefined") return fallback;

  try {
    const fromSearch = readAppLanguageFromSearch(window.location.search);
    if (fromSearch) return fromSearch;

    const stored = normalizeAppLanguage(window.localStorage.getItem(APP_LANGUAGE_STORAGE_KEY), "");
    if (APP_LANGUAGE_VALUES.includes(stored)) return stored;

    return normalizeAppLanguage(window.navigator?.language, fallback);
  } catch (_) {
    return fallback;
  }
};

export const setStoredAppLanguage = (value) => {
  const next = normalizeAppLanguage(value);
  if (typeof window === "undefined") return next;

  try {
    window.localStorage.setItem(APP_LANGUAGE_STORAGE_KEY, next);
  } catch (_) {
    // ignore storage write errors
  }

  try {
    window.dispatchEvent(new CustomEvent(APP_LANGUAGE_EVENT, { detail: { language: next } }));
  } catch (_) {
    // ignore event dispatch errors
  }

  return next;
};
