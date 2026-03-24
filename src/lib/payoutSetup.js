const READY_STATUS = "ready";
const PENDING_STATUS = "pending";
const ERROR_STATUS = "error";
const NOT_SET_STATUS = "not_set";
const KNOWN_STATUSES = new Set([
  READY_STATUS,
  PENDING_STATUS,
  ERROR_STATUS,
  NOT_SET_STATUS,
]);

const normalizeStatus = (value) => String(value || "").trim().toLowerCase();
const normalizeText = (value) => String(value || "").trim();

export const LOCAL_PAYOUT_STATUS_META_KEY = "feud_payout_status_meta_v1";

export const PAYOUT_STATUS_LABELS = {
  ready: "Ready",
  pending: "Pending",
  error: "Error",
  not_set: "Not set",
};

export const PAYOUT_STATUS_STYLES = {
  ready: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  error: "bg-red-50 text-red-700 border-red-200",
  not_set: "bg-gray-50 text-gray-700 border-gray-200",
};

const toKnownStatus = (value) => {
  const normalized = normalizeStatus(value);
  return KNOWN_STATUSES.has(normalized) ? normalized : null;
};

const readLocalPayoutStatusMeta = () => {
  try {
    if (typeof window === "undefined") return {};
    const raw = window.localStorage.getItem(LOCAL_PAYOUT_STATUS_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

export const setLocalPayoutStatusMeta = (meta) => {
  try {
    if (typeof window === "undefined") return;
    const payload = meta && typeof meta === "object" ? meta : {};
    window.localStorage.setItem(LOCAL_PAYOUT_STATUS_META_KEY, JSON.stringify(payload));
  } catch {
    // Ignore client storage errors.
  }
};

export const getPayoutSetupRoute = () => "/settings/payout";

export const getSellerPayoutStatus = (user) => {
  const source = user && typeof user === "object" ? user : {};
  const hasProviderConsumerId = Boolean(normalizeText(source.provider_consumer_id));
  const hasProviderPayoutDestinationId = Boolean(
    normalizeText(source.provider_payout_destination_id)
  );
  const hasProviderDestination = hasProviderConsumerId && hasProviderPayoutDestinationId;

  const providerPayoutStatus = toKnownStatus(source.provider_payout_status);
  if (providerPayoutStatus === READY_STATUS) {
    return hasProviderDestination ? READY_STATUS : NOT_SET_STATUS;
  }
  if (providerPayoutStatus && providerPayoutStatus !== NOT_SET_STATUS) {
    return providerPayoutStatus;
  }

  const localMeta = readLocalPayoutStatusMeta();
  const localStatus = toKnownStatus(localMeta.status);
  if (localStatus && localStatus !== NOT_SET_STATUS && localStatus !== READY_STATUS) {
    return localStatus;
  }

  return NOT_SET_STATUS;
};

export const isSellerPayoutReady = (user) => getSellerPayoutStatus(user) === READY_STATUS;

export const isProviderPayoutReady = (user) => {
  const source = user && typeof user === "object" ? user : {};
  const hasProviderConsumerId = Boolean(normalizeText(source.provider_consumer_id));
  const hasProviderPayoutDestinationId = Boolean(
    normalizeText(source.provider_payout_destination_id)
  );
  const hasProviderDestination = hasProviderConsumerId && hasProviderPayoutDestinationId;

  const providerPayoutStatus = toKnownStatus(source.provider_payout_status);
  return providerPayoutStatus === READY_STATUS && hasProviderDestination;
};

export const getMissingPayoutSetupFieldsFromUser = (user) => {
  const source = user && typeof user === "object" ? user : {};
  if (isProviderPayoutReady(source)) return [];
  const missing = [];

  if (!normalizeText(source.provider_consumer_id)) {
    missing.push("consumer_id");
  }
  if (!normalizeText(source.provider_payout_destination_id)) {
    missing.push("payment_account_id");
  }

  if (missing.length === 0) {
    missing.push("status");
  }

  return missing;
};

export const getMissingPayoutSetupCountFromUser = (user) =>
  getMissingPayoutSetupFieldsFromUser(user).length;

export const getSellerPayoutStatusDetails = (user) => {
  const source = user && typeof user === "object" ? user : {};
  const status = getSellerPayoutStatus(source);
  const localMeta = readLocalPayoutStatusMeta();

  const lastUpdatedAt =
    normalizeText(source.provider_payout_ready_at) ||
    normalizeText(source.provider_payout_updated_at) ||
    normalizeText(source.payout_updated_at) ||
    normalizeText(localMeta.lastUpdatedAt) ||
    "";

  const lastError =
    normalizeText(source.provider_last_error) ||
    normalizeText(source.payout_last_error) ||
    normalizeText(localMeta.lastError) ||
    "";

  return {
    status,
    label: PAYOUT_STATUS_LABELS[status] || PAYOUT_STATUS_LABELS.not_set,
    styleClass: PAYOUT_STATUS_STYLES[status] || PAYOUT_STATUS_STYLES.not_set,
    lastUpdatedAt,
    lastError,
  };
};

export const formatPayoutStatusTimestamp = (value) => {
  const raw = normalizeText(value);
  if (!raw) return "";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString();
};
