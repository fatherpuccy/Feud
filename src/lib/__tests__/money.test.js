import {
  SUPPORTED_CURRENCIES,
  DEFAULT_CURRENCY,
  normalizeCurrency,
  currencyHasMinorUnits,
  formatMoney,
  CURRENCY_OPTIONS,
} from '../../lib/money';

describe('money utilities', () => {
  describe('normalizeCurrency', () => {
    it('returns lowercase version of a currency', () => {
      expect(normalizeCurrency('USD')).toBe('usd');
      expect(normalizeCurrency('Eur')).toBe('eur');
    });

    it('returns default when value is empty/null', () => {
      expect(normalizeCurrency('')).toBe('usd');
      expect(normalizeCurrency(null)).toBe('usd');
      expect(normalizeCurrency(undefined)).toBe('usd');
    });

    it('trims whitespace', () => {
      expect(normalizeCurrency('  cad  ')).toBe('cad');
    });
  });

  describe('currencyHasMinorUnits', () => {
    it('returns true for USD, EUR, GBP, CAD, AUD, CNY', () => {
      ['usd', 'eur', 'gbp', 'cad', 'aud', 'cny'].forEach((c) => {
        expect(currencyHasMinorUnits(c)).toBe(true);
      });
    });

    it('returns false for JPY', () => {
      expect(currencyHasMinorUnits('jpy')).toBe(false);
      expect(currencyHasMinorUnits('JPY')).toBe(false);
    });
  });

  describe('formatMoney', () => {
    it('formats USD amounts with correct value', () => {
      const result = formatMoney(19.99, 'usd');
      // Locale-independent: contains the digits 19 and 99
      expect(result).toMatch(/19/);
      expect(result).toMatch(/99/);
    });

    it('formats JPY without decimals', () => {
      const result = formatMoney(1500, 'jpy');
      expect(result).toMatch(/1.*500/);
    });

    it('handles zero', () => {
      const result = formatMoney(0, 'cad');
      expect(result).toMatch(/0/);
    });

    it('handles null/undefined amount as 0', () => {
      const result = formatMoney(null, 'usd');
      expect(result).toMatch(/0/);
    });

    it('returns empty string for NaN', () => {
      expect(formatMoney('not-a-number', 'usd')).toBe('');
    });

    it('uses default currency when not provided', () => {
      const result = formatMoney(10);
      expect(result).toBeTruthy();
    });

    it('formats large numbers correctly', () => {
      const result = formatMoney(1234567.89, 'usd');
      expect(result).toMatch(/1.*234.*567/);
    });
  });

  describe('constants', () => {
    it('SUPPORTED_CURRENCIES has expected currencies', () => {
      expect(SUPPORTED_CURRENCIES).toContain('usd');
      expect(SUPPORTED_CURRENCIES).toContain('jpy');
      expect(SUPPORTED_CURRENCIES).toContain('cad');
    });

    it('DEFAULT_CURRENCY is usd', () => {
      expect(DEFAULT_CURRENCY).toBe('usd');
    });

    it('CURRENCY_OPTIONS maps to correct shape', () => {
      expect(CURRENCY_OPTIONS).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ value: 'usd', label: 'USD' }),
        ])
      );
    });
  });
});
