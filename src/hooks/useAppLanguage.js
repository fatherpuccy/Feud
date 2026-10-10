import { useEffect, useState } from "react";
import {
  APP_LANGUAGE_EVENT,
  APP_LANGUAGE_STORAGE_KEY,
  getStoredAppLanguage,
  normalizeAppLanguage,
} from "../lib/appLanguage";

// The app language, kept in step with every picker on the page and in other
// tabs. A change takes the newly chosen value straight from the event, not from
// getStoredAppLanguage(), which would let a ?lang= left in the URL override the
// visitor's new choice.
export function useAppLanguage(fallback = "en") {
  const [language, setLanguage] = useState(() => getStoredAppLanguage(fallback));

  useEffect(() => {
    const onChange = (event) => {
      const chosen = event?.detail?.language;
      setLanguage(chosen ? normalizeAppLanguage(chosen, fallback) : getStoredAppLanguage(fallback));
    };
    const onStorage = (event) => {
      if (event.key === APP_LANGUAGE_STORAGE_KEY && event.newValue) {
        setLanguage(normalizeAppLanguage(event.newValue, fallback));
      }
    };
    window.addEventListener(APP_LANGUAGE_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(APP_LANGUAGE_EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [fallback]);

  return language;
}
