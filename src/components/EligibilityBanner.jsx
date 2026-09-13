import { Gift, Trophy, ShieldCheck } from "lucide-react";

// High-visibility disclosure used on the homepage hero and the key content
// pages. It states the three facts that define what Feud is — free entry,
// skill (not chance), and the 18+ requirement — in plain, crawlable text so
// neither a visitor nor a reviewer can miss them.
const POINTS = [
  {
    icon: Gift,
    title: "100% free to enter",
    body: "No purchase necessary. Every attempt is free and unlimited.",
  },
  {
    icon: Trophy,
    title: "Skill-based, not gambling",
    body: "Winners are decided by the fastest valid leaderboard time — performance, not chance.",
  },
  {
    icon: ShieldCheck,
    title: "18+ only",
    body: "You must be 18 or older to create or enter feuds, where local laws permit.",
  },
];

export default function EligibilityBanner({ className = "" }) {
  return (
    <section
      aria-label="How Feud works: free, skill-based, 18+"
      className={`rounded-2xl border border-orange-200 bg-orange-50 p-5 sm:p-6 ${className}`}
    >
      <p className="text-sm font-semibold uppercase tracking-wide text-orange-600">
        Free to play · Skill-based competition · Not gambling
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {POINTS.map(({ icon: Icon, title, body }) => (
          <div key={title} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="font-semibold text-neutral-900">{title}</div>
              <p className="mt-0.5 text-sm leading-relaxed text-neutral-700">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
