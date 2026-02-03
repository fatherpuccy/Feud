export const SUPPORTED_CURRENCIES = ["usd", "eur", "gbp", "cad", "aud", "jpy", "cny"];
export const DEFAULT_CURRENCY = "usd";

export const normalizeCurrency = (value) => {
  if (!value) return DEFAULT_CURRENCY;
  return String(value).trim().toLowerCase();
};

export const currencyHasMinorUnits = (value) => normalizeCurrency(value) !== "jpy";

export const formatMoney = (amount, currency = DEFAULT_CURRENCY, options = {}) => {
  const normalized = normalizeCurrency(currency);
  const numeric = Number(amount ?? 0);
  if (!Number.isFinite(numeric)) return "";
  const hasMinor = currencyHasMinorUnits(normalized);
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: normalized.toUpperCase(),
    minimumFractionDigits: hasMinor ? 2 : 0,
    maximumFractionDigits: hasMinor ? 2 : 0,
    ...options,
  }).format(numeric);
};

export const CURRENCY_OPTIONS = SUPPORTED_CURRENCIES.map((code) => ({
  value: code,
  label: code.toUpperCase(),
}));
