import {
  APP_LANGUAGE_VALUES,
  normalizeAppLanguage,
  readAppLanguageFromSearch,
  getStoredAppLanguage,
  setStoredAppLanguage,
  APP_LANGUAGE_STORAGE_KEY,
} from '../../lib/appLanguage';

describe('appLanguage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('normalizeAppLanguage', () => {
    it('normalizes valid language codes', () => {
      expect(normalizeAppLanguage('EN')).toBe('en');
      expect(normalizeAppLanguage('fr')).toBe('fr');
      expect(normalizeAppLanguage('  ja  ')).toBe('ja');
    });

    it('returns fallback for invalid codes', () => {
      expect(normalizeAppLanguage('xx')).toBe('en');
      expect(normalizeAppLanguage('', 'fr')).toBe('fr');
      expect(normalizeAppLanguage(null)).toBe('en');
    });

    it('takes only first 2 chars', () => {
      expect(normalizeAppLanguage('english')).toBe('en');
    });
  });

  describe('readAppLanguageFromSearch', () => {
    it('reads lang from URL search params', () => {
      expect(readAppLanguageFromSearch('?lang=fr')).toBe('fr');
      expect(readAppLanguageFromSearch('?lang=ja')).toBe('ja');
    });

    it('returns null for invalid or missing lang', () => {
      expect(readAppLanguageFromSearch('?lang=xx')).toBeNull();
      expect(readAppLanguageFromSearch('?foo=bar')).toBeNull();
      expect(readAppLanguageFromSearch('')).toBeNull();
    });
  });

  describe('getStoredAppLanguage', () => {
    it('reads from localStorage when set', () => {
      localStorage.setItem(APP_LANGUAGE_STORAGE_KEY, 'de');
      expect(getStoredAppLanguage()).toBe('de');
    });

    it('returns a valid language when localStorage is empty', () => {
      // getStoredAppLanguage tries navigator.language before the explicit fallback
      const result = getStoredAppLanguage('fr');
      expect(APP_LANGUAGE_VALUES).toContain(result);
    });
  });

  describe('setStoredAppLanguage', () => {
    it('writes to localStorage and returns normalized value', () => {
      const result = setStoredAppLanguage('IT');
      expect(result).toBe('it');
      expect(localStorage.getItem(APP_LANGUAGE_STORAGE_KEY)).toBe('it');
    });

    it('dispatches custom event', () => {
      const spy = jest.fn();
      window.addEventListener('feud-language-change', spy);

      setStoredAppLanguage('es');
      expect(spy).toHaveBeenCalled();

      window.removeEventListener('feud-language-change', spy);
    });
  });

  describe('APP_LANGUAGE_VALUES', () => {
    it('contains all 8 supported languages', () => {
      expect(APP_LANGUAGE_VALUES).toEqual(['en', 'fr', 'es', 'pt', 'de', 'it', 'zh', 'ja', 'ar']);
    });
  });
});
