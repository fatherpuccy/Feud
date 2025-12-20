import { AnimatePresence, motion } from "framer-motion";
import { X, RotateCcw, Sparkles } from "lucide-react";

export default function AttemptResultPopup({
  open = false,
  rank,
  top50Score,
  userScore,
  isTop50 = false,
  improvedBy,
  onClose,
  onRetry,
  onShareReferral,
  shareStatus = "",
  rankLoading = false,
}) {
  const rankKnown = Number.isFinite(rank);
  const displayRank = rankKnown ? `#${rank}` : "—";
  const formatScoreToBeat = (value) => {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return null;
    if (n >= 60000) {
      const minutes = Math.floor(n / 60000);
      const seconds = (n % 60000) / 1000;
      return `${minutes}m ${seconds.toFixed(seconds >= 10 ? 1 : 2)}s`;
    }
    if (n >= 1000) {
      const seconds = n / 1000;
      return `${seconds.toFixed(seconds >= 10 ? 1 : 2)}s`;
    }
    return `${Math.round(n)} ms`;
  };
  const cutoffDisplay = formatScoreToBeat(top50Score);
  const userScoreDisplay = formatScoreToBeat(userScore);
  const statusText = rankKnown
    ? isTop50
      ? "You are currently in the Top 50! Stay sharp and secure your spot."
      : `You are currently #${rank}. Only the first 50 players win. Try again or invite friends to improve your chances.`
    : "We could not fetch your rank just yet. Try again in a few seconds.";

  const stepText = [
    "Open your Profile → Referral tab to copy your code or link.",
    "Share it with a friend.",
    "When they sign up with your code and buy their first game, you instantly earn one free retry.",
  ];

  const cardVariants = { hidden: { opacity: 0, y: 20, scale: 0.96 }, visible: { opacity: 1, y: 0, scale: 1 } };
  const listItem = { hidden: { opacity: 0, x: -8 }, visible: { opacity: 1, x: 0 } };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[12000] bg-black/50 backdrop-blur-sm flex items-center justify-center px-4 py-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="relative w-full max-w-xl overflow-hidden rounded-3xl bg-white text-gray-900 shadow-lg border border-transparent"
            initial="hidden"
            animate="visible"
            exit="hidden"
            variants={cardVariants}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-300"
              aria-label="Close result popup"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="px-6 py-6 space-y-5">
              <div className="flex items-center justify-between pr-12">
                <div className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-gray-700">
                  <Sparkles className="h-4 w-4 text-orange-500" />
                  Attempt Complete
                </div>
                <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                  Live rank
                </div>
              </div>

              <div className="flex flex-col gap-4 rounded-2xl bg-gray-50/70 p-4">
                <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
                  <motion.div
                    initial={{ scale: 0.96 }}
                    animate={{ scale: rankKnown ? [1, 1.04, 1] : 1 }}
                    transition={{ duration: 0.8, repeat: rankKnown ? Infinity : 0, repeatType: "reverse" }}
                    className="flex items-center gap-3"
                  >
                    <div className="h-12 w-12 rounded-xl bg-white shadow-sm flex items-center justify-center">
                      <Sparkles className="h-6 w-6 text-orange-500" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wide text-gray-500">Your rank</p>
                      <div className="text-4xl font-extrabold text-gray-900 leading-tight">{displayRank}</div>
                    </div>
                  </motion.div>
                  <div className="flex-1 space-y-2">
                    <p className="text-sm text-gray-700">{statusText}</p>
                    {improvedBy > 0 ? (
                      <p className="text-sm font-semibold text-green-700">
                        Improved by {improvedBy} position{improvedBy === 1 ? "" : "s"} — keep the momentum.
                      </p>
                    ) : null}
                    {userScoreDisplay ? (
                      <div className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-gray-800 shadow-sm border border-transparent">
                        <span className="opacity-80">Your score</span>
                        <span className="inline-flex items-center justify-center rounded-full bg-gray-100 text-gray-900 px-2 py-1">
                          {userScoreDisplay}
                        </span>
                      </div>
                    ) : null}
                    <div className="inline-flex flex-wrap items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-gray-800 shadow-sm border border-transparent">
                      <span className="opacity-80">The current 50th player's score is</span>
                      <span className="inline-flex items-center justify-center rounded-full bg-orange-50 text-orange-700 px-2 py-1">
                        {cutoffDisplay ?? "—"}
                      </span>
                      <span className="opacity-80">Beat this, you've got this!</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white px-4 py-4 shadow-sm border border-transparent">
                <div className="flex items-start gap-3">
                  <div className="mt-1 h-10 w-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div>
                      <div className="text-lg font-semibold text-gray-900">Refer & Earn a free retry</div>
                      <p className="text-sm text-gray-600">Invite friends and unlock retries without paying.</p>
                    </div>
                    <motion.ol
                      className="space-y-2"
                      initial="hidden"
                      animate="visible"
                      variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.12 } } }}
                    >
                      {stepText.map((text, idx) => (
                        <motion.li
                          key={idx}
                          className="flex items-start gap-3 text-sm text-gray-800"
                          variants={listItem}
                        >
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-gray-700 text-xs font-semibold">
                            {idx + 1}
                          </span>
                          <span className="flex-1">{text}</span>
                        </motion.li>
                      ))}
                    </motion.ol>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-gray-600">Your invite link lives in Profile → Referral tab.</p>
                      <button
                        type="button"
                        onClick={onShareReferral}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-3 py-2 text-sm font-semibold text-white hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-300"
                      >
                        Copy / Share referral
                      </button>
                    </div>
                    {shareStatus ? (
                      <div className="text-xs font-semibold text-orange-700">{shareStatus}</div>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-base font-semibold text-white shadow-sm hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-200 disabled:opacity-60"
                >
                  <RotateCcw className="h-5 w-5" />
                  Try Again - $6
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center justify-center rounded-xl border border-gray-200 px-4 py-3 text-base font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-200"
                >
                  Close
                </button>
              </div>

              {rankLoading ? <p className="text-xs text-gray-500">Refreshing your rank...</p> : null}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
