const READY_STATUS = "ready";
const PENDING_STATUS = "pending";
const ERROR_STATUS = "error";
const NOT_SET_STATUS = "not_set";

const normalizeStatus = (value) => String(value || "").trim().toLowerCase();
const normalizeText = (value) => String(value || "").trim();

export const getPayoutSetupRoute = () => "/settings/payout";

export const getSellerPayoutStatus = (user) => {
  const source = user && typeof user === "object" ? user : {};

  const centrobillStatus = normalizeStatus(
    source.centrobill_payout_status || source.payout_status
  );
  if (centrobillStatus === READY_STATUS) return READY_STATUS;
  if (centrobillStatus === PENDING_STATUS) return PENDING_STATUS;
  if (centrobillStatus === ERROR_STATUS) return ERROR_STATUS;

  const hasCentrobillDestination = Boolean(
    String(source.centrobill_payment_account_id || "").trim()
  );
  if (hasCentrobillDestination) return READY_STATUS;

  // Temporary fallback while Stripe-based sellers are still being migrated.
  const hasStripeDestination = Boolean(String(source.stripe_account_id || "").trim());
  if (hasStripeDestination) return READY_STATUS;

  return NOT_SET_STATUS;
};

export const isSellerPayoutReady = (user) => getSellerPayoutStatus(user) === READY_STATUS;

export const getMissingPayoutSetupFieldsFromUser = (user) => {
  if (isSellerPayoutReady(user)) return [];

  const source = user && typeof user === "object" ? user : {};
  const missing = [];

  if (!normalizeText(source.centrobill_consumer_id)) {
    missing.push("consumer_id");
  }
  if (!normalizeText(source.centrobill_payment_account_id)) {
    missing.push("payment_account_id");
  }

  if (missing.length === 0) {
    missing.push("status");
  }

  return missing;
};

export const getMissingPayoutSetupCountFromUser = (user) =>
  getMissingPayoutSetupFieldsFromUser(user).length;
