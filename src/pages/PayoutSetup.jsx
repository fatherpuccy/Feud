import { useEffect, useMemo, useState } from "react";
import { ErrorAlert } from "../components/ErrorAlert";
import { useAuth } from "../hooks/useAuth";
import {
  paymentPayoutSetupValidatePOST,
  paymentSellerPayoutSetupPOST,
  paymentSellerPayoutStatusGET,
} from "../api/paymentService";
import {
  formatPayoutStatusTimestamp,
  getSellerPayoutStatusDetails,
  isSellerPayoutReady,
  setLocalPayoutStatusMeta,
} from "../lib/payoutSetup";

const STORAGE_KEY = "feud_payout_setup_draft_v1";

const METHOD_OPTIONS = [
  {
    value: "payment_account_id",
    label: "Provider Account IDs (Recommended)",
    description: "Use your existing payment provider consumer ID and payment account ID.",
  },
  {
    value: "sepa",
    label: "SEPA Bank Account",
    description: "Provide SEPA details for backend processing in later migration phases.",
  },
];

const DEFAULT_FORM = {
  method: "payment_account_id",
  consumerId: "",
  paymentAccountId: "",
  fullName: "",
  iban: "",
  email: "",
};

const toMessage = (error) => {
  const raw = String(error?.message || "").trim();
  return raw || "Please review the payout setup fields and try again.";
};

const normalizeIban = (value) => String(value || "").toUpperCase().replace(/\s+/g, "");

const buildPayload = (form) => {
  if (form.method === "payment_account_id") {
    return {
      method: form.method,
      consumer_id: String(form.consumerId || "").trim(),
      payment_account_id: String(form.paymentAccountId || "").trim().toLowerCase(),
    };
  }

  return {
    method: form.method,
    full_name: String(form.fullName || "").trim(),
    iban: normalizeIban(form.iban),
    email: String(form.email || "").trim().toLowerCase(),
  };
};

const validateClientSide = (form) => {
  const errors = {};

  if (!form.method) {
    errors.method = "Select a payout method.";
    return errors;
  }

  if (form.method === "payment_account_id") {
    const consumerId = String(form.consumerId || "").trim();
    const paymentAccountId = String(form.paymentAccountId || "").trim();
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!consumerId) {
      errors.consumer_id = "Consumer ID is required.";
    } else if (consumerId.length < 5 || consumerId.length > 36) {
      errors.consumer_id = "Consumer ID must be between 5 and 36 characters.";
    }

    if (!paymentAccountId) {
      errors.payment_account_id = "Payment account ID is required.";
    } else if (!uuidPattern.test(paymentAccountId)) {
      errors.payment_account_id = "Payment account ID must be a valid UUID.";
    }

    return errors;
  }

  const fullName = String(form.fullName || "").trim();
  const iban = normalizeIban(form.iban);
  const email = String(form.email || "").trim();

  if (!fullName) {
    errors.full_name = "Full name is required.";
  } else if (fullName.length > 64) {
    errors.full_name = "Full name must be 64 characters or fewer.";
  }

  if (!iban) {
    errors.iban = "IBAN is required.";
  } else if (iban.length < 5 || iban.length > 34) {
    errors.iban = "IBAN must be between 5 and 34 characters.";
  } else if (!/^[A-Z0-9]+$/.test(iban)) {
    errors.iban = "IBAN can only contain letters and numbers.";
  }

  if (!email) {
    errors.email = "Email is required for SEPA.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  return errors;
};

export default function PayoutSetup() {
  const { user, refresh, setUser } = useAuth();
  const payoutStatusDetails = getSellerPayoutStatusDetails(user);
  const payoutReady = isSellerPayoutReady(user);

  const [form, setForm] = useState(DEFAULT_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState("");
  const [lastValidatedPayload, setLastValidatedPayload] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      setForm((prev) => ({
        ...prev,
        ...parsed,
        method: parsed.method === "sepa" ? "sepa" : "payment_account_id",
      }));
    } catch {
      // Ignore malformed local drafts.
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
      // Ignore storage write failures.
    }
  }, [form]);

  useEffect(() => {
    if (!user) return;

    const fallbackName = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();

    setForm((prev) => ({
      ...prev,
      method:
        prev.method ||
        (user.provider_consumer_id || user.provider_payout_destination_id ? "payment_account_id" : "payment_account_id"),
      consumerId: prev.consumerId || String(user.provider_consumer_id || ""),
      paymentAccountId: prev.paymentAccountId || String(user.provider_payout_destination_id || ""),
      fullName: prev.fullName || String(user.full_name || fallbackName || ""),
      iban: prev.iban || String(user.iban || user.sepa_iban || ""),
      email: prev.email || String(user.payout_email || user.email || ""),
    }));
  }, [user]);

  const activeMethod = useMemo(
    () => METHOD_OPTIONS.find((item) => item.value === form.method) || METHOD_OPTIONS[0],
    [form.method]
  );

  const handleChange = (key) => (event) => {
    const value = event?.target?.value ?? "";
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    setServerErrors((prev) => ({ ...prev, [key]: undefined }));
    setSubmitError(null);
    setSubmitSuccess("");
  };

  const handleMethodChange = (event) => {
    const nextMethod = event.target.value === "sepa" ? "sepa" : "payment_account_id";
    setForm((prev) => ({ ...prev, method: nextMethod }));
    setFieldErrors({});
    setServerErrors({});
    setSubmitError(null);
    setSubmitSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError(null);
    setSubmitSuccess("");
    setServerErrors({});

    const clientErrors = validateClientSide(form);
    setFieldErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      setSubmitError(new Error("Fix validation errors before continuing."));
      setLocalPayoutStatusMeta({
        status: "error",
        lastUpdatedAt: new Date().toISOString(),
        lastError: "Fix validation errors before continuing.",
      });
      return;
    }

    const payload = buildPayload(form);

    setSubmitting(true);
    try {
      const validationResponse = await paymentPayoutSetupValidatePOST({ data: payload });
      const isValid = validationResponse?.valid === true;
      const responseErrors =
        validationResponse?.errors && typeof validationResponse.errors === "object"
          ? validationResponse.errors
          : {};

      if (!isValid) {
        setServerErrors(responseErrors);
        setSubmitError(new Error("Server validation failed. Review highlighted fields."));
        setLocalPayoutStatusMeta({
          status: "error",
          lastUpdatedAt: new Date().toISOString(),
          lastError: "Server validation failed. Review highlighted fields.",
        });
        return;
      }

      const normalizedPayload = validationResponse?.normalized_payload || payload;
      const setupResponse = await paymentSellerPayoutSetupPOST({ data: normalizedPayload });
      const setupStatus = String(setupResponse?.status || "").trim().toLowerCase();
      const statusResponse = await paymentSellerPayoutStatusGET().catch(() => null);
      const resolvedStatus = String(
        statusResponse?.status || statusResponse?.provider_payout_status || setupStatus || "pending"
      )
        .trim()
        .toLowerCase();

      setLastValidatedPayload(normalizedPayload);
      setSubmitSuccess("Payout setup details saved successfully.");
      setLocalPayoutStatusMeta({
        status: resolvedStatus === "ready" ? "ready" : "pending",
        lastUpdatedAt: new Date().toISOString(),
        lastError: "",
      });

      const optimisticUserPatch = {
        provider_payout_status: resolvedStatus === "ready" ? "ready" : "pending",
        provider_payout_updated_at:
          statusResponse?.updated_at ||
          statusResponse?.provider_payout_updated_at ||
          new Date().toISOString(),
      };

      if (normalizedPayload.method === "payment_account_id") {
        optimisticUserPatch.provider_consumer_id = normalizedPayload.consumer_id || user?.provider_consumer_id || "";
        optimisticUserPatch.provider_payout_destination_id = normalizedPayload.payment_account_id || user?.provider_payout_destination_id || "";
      }

      if (statusResponse && typeof statusResponse === "object") {
        Object.assign(optimisticUserPatch, statusResponse);
      }

      if (setUser) {
        setUser((prev) => ({ ...(prev || {}), ...optimisticUserPatch }));
      }

      await refresh().catch(() => {});

      if (setUser) {
        setUser((prev) => ({ ...(prev || {}), ...optimisticUserPatch }));
      }
    } catch (error) {
      setSubmitError(new Error(toMessage(error)));
      setLocalPayoutStatusMeta({
        status: "error",
        lastUpdatedAt: new Date().toISOString(),
        lastError: toMessage(error),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="w-full px-4 sm:px-6 lg:px-10 py-8">
        <div className="w-full">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="w-full text-center lg:w-auto lg:text-left">
              <h1 className="text-2xl font-bold text-gray-900">Payout Setup</h1>
              <p className="mt-2 text-sm text-gray-600">
                Configure your payout destination details.
              </p>
            </div>
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                payoutStatusDetails.styleClass
              }`}
            >
              {payoutStatusDetails.label}
            </span>
          </div>
          <div className="mt-2 text-xs text-gray-500">
            {payoutStatusDetails.lastUpdatedAt ? (
              <div>Last updated: {formatPayoutStatusTimestamp(payoutStatusDetails.lastUpdatedAt)}</div>
            ) : (
              <div>Last updated: not available yet</div>
            )}
            {payoutStatusDetails.lastError && (
              <div className="mt-1 text-red-600">Last error: {payoutStatusDetails.lastError}</div>
            )}
          </div>

          {!payoutReady && (
            <div className="mt-5 rounded-xl bg-orange-50 p-4 text-sm text-orange-900 ring-1 ring-orange-200">
              Payout is not configured yet. Publishing remains blocked until payout setup is ready.
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="space-y-2">
              <label htmlFor="method" className="text-sm font-medium text-gray-800">
                Payout method
              </label>
              <select
                id="method"
                value={form.method}
                onChange={handleMethodChange}
                className="w-full rounded-lg bg-white px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-200"
              >
                {METHOD_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500">{activeMethod.description}</p>
            </div>

            {form.method === "payment_account_id" ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="consumerId" className="text-sm font-medium text-gray-800">
                    Consumer ID
                  </label>
                  <input
                    id="consumerId"
                    type="text"
                    value={form.consumerId}
                    onChange={handleChange("consumerId")}
                    placeholder="e.g. 41098035"
                    className="w-full rounded-lg px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                  {(fieldErrors.consumer_id || serverErrors.consumer_id) && (
                    <p className="text-xs text-red-600">
                      {fieldErrors.consumer_id || serverErrors.consumer_id}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="paymentAccountId" className="text-sm font-medium text-gray-800">
                    Payment Account ID
                  </label>
                  <input
                    id="paymentAccountId"
                    type="text"
                    value={form.paymentAccountId}
                    onChange={handleChange("paymentAccountId")}
                    placeholder="UUID"
                    className="w-full rounded-lg px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                  {(fieldErrors.payment_account_id || serverErrors.payment_account_id) && (
                    <p className="text-xs text-red-600">
                      {fieldErrors.payment_account_id || serverErrors.payment_account_id}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <label htmlFor="fullName" className="text-sm font-medium text-gray-800">
                    Full name
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    value={form.fullName}
                    onChange={handleChange("fullName")}
                    placeholder="Account holder full name"
                    className="w-full rounded-lg px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                  {(fieldErrors.full_name || serverErrors.full_name) && (
                    <p className="text-xs text-red-600">{fieldErrors.full_name || serverErrors.full_name}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="iban" className="text-sm font-medium text-gray-800">
                    IBAN
                  </label>
                  <input
                    id="iban"
                    type="text"
                    value={form.iban}
                    onChange={handleChange("iban")}
                    placeholder="SEPA IBAN"
                    className="w-full rounded-lg px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                  {(fieldErrors.iban || serverErrors.iban) && (
                    <p className="text-xs text-red-600">{fieldErrors.iban || serverErrors.iban}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="email" className="text-sm font-medium text-gray-800">
                    Payout email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange("email")}
                    placeholder="name@example.com"
                    className="w-full rounded-lg px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                  {(fieldErrors.email || serverErrors.email) && (
                    <p className="text-xs text-red-600">{fieldErrors.email || serverErrors.email}</p>
                  )}
                </div>
              </div>
            )}

            {submitError && (
              <div>
                <ErrorAlert error={submitError} />
              </div>
            )}

            {submitSuccess && (
              <div className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800 ring-1 ring-green-200">
                {submitSuccess}
              </div>
            )}

            {lastValidatedPayload && (
              <div className="rounded-lg bg-gray-50 px-4 py-3 ring-1 ring-gray-200">
                <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Last validated payload
                </div>
                <pre className="mt-2 overflow-x-auto text-xs text-gray-700">
                  {JSON.stringify(lastValidatedPayload, null, 2)}
                </pre>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Saving..." : "Save payout setup"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
