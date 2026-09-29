import { useState } from "react";
import { Button } from "../ui/button";

const inputClass =
  "h-12 w-full rounded-md border border-black/15 bg-white px-3 text-sm uppercase tracking-wider text-neutral-900 shadow-sm outline-none transition focus:border-neutral-500";

// Shown after a Google sign-in that would create a new account. The account is
// only created once the person submits a code or chooses to continue without one.
// onSubmit receives { referral } or { skip_referral: true } and should throw on failure.
export default function GoogleReferralPrompt({ onSubmit, onCancel }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (options) => {
    setError("");
    setSubmitting(true);
    try {
      await onSubmit(options);
    } catch (err) {
      setError(err?.message || "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  };

  const handleSubmitCode = (e) => {
    e.preventDefault();
    const referral = code.trim();
    if (!referral) {
      setError("Enter a referral code, or continue without one.");
      return;
    }
    submit({ referral });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <h2 className="text-xl font-semibold text-neutral-900">Do you have a referral code?</h2>
        <p className="mt-2 text-sm text-neutral-600">
          If another host referred you to Feud, enter their code to finish creating your account.
        </p>

        <form onSubmit={handleSubmitCode} className="mt-5 space-y-3">
          <input
            type="text"
            placeholder="e.g. A1B2C3D4"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            autoComplete="off"
            autoFocus
            disabled={submitting}
            aria-label="Referral code"
            className={inputClass}
          />

          {error ? (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
          ) : null}

          <Button
            type="submit"
            size="md"
            disabled={submitting}
            className="h-12 w-full rounded-full border border-orange-600 bg-orange-600 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-orange-700 focus:ring-orange-500"
          >
            {submitting ? "Creating account..." : "Continue with code"}
          </Button>
        </form>

        <button
          type="button"
          onClick={() => submit({ skip_referral: true })}
          disabled={submitting}
          className="mt-3 w-full rounded-full border border-black/15 px-4 py-3 text-sm font-semibold text-neutral-800 hover:bg-neutral-50 disabled:opacity-60"
        >
          I don't have a referral code
        </button>

        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="mt-2 w-full text-xs text-neutral-500 hover:text-neutral-700"
          >
            Cancel
          </button>
        ) : null}
      </div>
    </div>
  );
}
