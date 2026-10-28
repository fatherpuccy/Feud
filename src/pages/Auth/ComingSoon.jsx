import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { utilsWaitlistPOST } from "../../api/waitlistService";

const FEATURES = [
  {
    image: "/images/Create a feud.png",
    title: "Create a Feud",
    description: "List prizes, pick games, and set entry fees — all in a guided 3-step wizard.",
  },
  {
    image: "/images/Profile page.png",
    title: "Host Dashboard",
    description: "Track active feuds, monitor revenue, manage players, and share links — all from one place.",
  },
  {
    image: "/images/Guidelines.png",
    title: "Step-by-step Guidelines",
    description: "Detailed guides walk you through creating, editing, and managing your feuds.",
  },
  {
    image: "/images/notifications.png",
    title: "Notifications Center",
    description: "Stay on top of player questions and replies across all your active feuds.",
  },
  {
    image: "/images/settings page.png",
    title: "Account Settings",
    description: "Manage your profile, payout setup, address, and personal details.",
  },
  {
    image: "/images/contact & feedback.png",
    title: "Contact & Feedback",
    description: "Share ideas, report bugs, or request features — we're building this with you.",
  },
];

export default function ComingSoon() {
  const [mounted, setMounted] = useState(false);
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistStatus, setWaitlistStatus] = useState(null); // "success" | "error"
  const [waitlistMessage, setWaitlistMessage] = useState("");
  const [waitlistLoading, setWaitlistLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 100);
    return () => clearTimeout(t);
  }, []);

  const handleWaitlistSubmit = async (e) => {
    e.preventDefault();
    const email = waitlistEmail.trim();
    if (!email) return;
    setWaitlistLoading(true);
    setWaitlistStatus(null);
    setWaitlistMessage("");
    try {
      const res = await utilsWaitlistPOST({ data: { email } });
      setWaitlistStatus("success");
      setWaitlistMessage(res?.message || "You've been added to the waitlist!");
      setWaitlistEmail("");
    } catch (err) {
      setWaitlistStatus("error");
      setWaitlistMessage(err?.message || "Something went wrong. Please try again.");
    } finally {
      setWaitlistLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#FAFAF8] text-neutral-900 selection:bg-orange-500/20 selection:text-orange-900">
      {/* Animated background elements */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute -top-[20%] -right-[15%] h-[60%] w-[60%] rounded-full bg-gradient-to-br from-orange-100/60 to-amber-50/40 blur-[100px] animate-pulse" style={{ animationDuration: "8s" }} />
        <div className="absolute -bottom-[15%] -left-[10%] h-[50%] w-[50%] rounded-full bg-gradient-to-tr from-red-50/50 to-orange-50/30 blur-[120px] animate-pulse" style={{ animationDuration: "12s" }} />
        <div className="absolute top-[30%] left-[50%] h-[30%] w-[30%] rounded-full bg-gradient-to-b from-amber-50/30 to-transparent blur-[80px]" />
      </div>

      {/* Content */}
      <div className="relative z-10">
        {/* Header */}
        <header className="pt-8 sm:pt-12 pb-4 px-6 text-center">
          {/* Hero text */}
          <div className={`max-w-2xl mx-auto transition-all duration-1000 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-5">
              <span className="bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-700 bg-clip-text text-transparent">
                Create & Host
              </span>
              <br />
              <span className="bg-gradient-to-r from-orange-600 via-red-500 to-orange-500 bg-clip-text text-transparent">
                Your Own Feuds
              </span>
            </h1>

            <p className="text-base sm:text-lg text-neutral-500 max-w-xl mx-auto leading-relaxed mb-2">
              We&apos;re building something exciting. Soon you&apos;ll be able to create an account, 
              list prizes, choose games, and host competitive feuds with real prizes.
            </p>
            <p className="text-sm text-neutral-400">
              Players can still join and compete in existing feuds right now.
            </p>
          </div>
        </header>

        {/* Features grid */}
        <section className={`py-10 sm:py-14 transition-all duration-1000 delay-300 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"}`}>
          <div className="text-center mb-10 px-6">
            <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-neutral-400">
              What You&apos;ll Be Able to Do
            </h2>
          </div>

          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-8">
            {FEATURES.map((feature, i) => (
              <div
                key={feature.title}
                className="group"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div className="mb-3">
                  <h3 className="text-base font-bold text-neutral-900">{feature.title}</h3>
                  <p className="text-sm text-neutral-500">{feature.description}</p>
                </div>
                <div className="rounded-xl border border-black/[0.06] bg-white shadow-[0_1px_20px_-8px_rgba(0,0,0,0.1)] overflow-hidden transition-shadow duration-300 hover:shadow-[0_4px_40px_-8px_rgba(0,0,0,0.15)]">
                  <img
                    src={feature.image}
                    alt={feature.title}
                    className="w-full h-auto block"
                    loading="lazy"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Waitlist signup */}
        <section className={`py-12 sm:py-16 px-6 transition-all duration-1000 delay-400 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
          <div className="max-w-lg mx-auto text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 mb-3">
              Get Notified
            </h2>
            <p className="text-sm text-neutral-500 mb-6">
              Leave your email and we&apos;ll let you know the moment sign-up is back.
            </p>

            <form onSubmit={handleWaitlistSubmit} className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={waitlistEmail}
                onChange={(e) => setWaitlistEmail(e.target.value)}
                placeholder="you@example.com"
                className="flex-1 h-12 rounded-full border border-black/15 bg-white px-5 text-sm text-neutral-900 shadow-sm outline-none transition focus:border-neutral-500 focus:ring-1 focus:ring-neutral-500/20"
              />
              <button
                type="submit"
                disabled={waitlistLoading}
                className="h-12 px-8 rounded-full bg-orange-500 text-white text-xs font-bold uppercase tracking-widest hover:bg-orange-600 transition-colors shadow-sm disabled:opacity-50 whitespace-nowrap"
              >
                {waitlistLoading ? "Submitting..." : "Notify Me"}
              </button>
            </form>

            {waitlistStatus && (
              <p className={`mt-4 text-sm ${waitlistStatus === "success" ? "text-emerald-600" : "text-red-500"}`}>
                {waitlistMessage}
              </p>
            )}

            <p className="mt-5 text-xs text-neutral-500">
              Any question?{" "}
              <a href="mailto:lamine.diouf@feuds.ca" className="text-orange-500 hover:underline">
                lamine.diouf@feuds.ca
              </a>
            </p>
          </div>
        </section>

        {/* Botttom CTA */}
        <section className={`pb-16 sm:pb-20 text-center px-6 transition-all duration-1000 delay-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
          <div className="max-w-md mx-auto">
            <div className="p-6 sm:p-8 rounded-2xl bg-white/70 backdrop-blur border border-black/[0.06] shadow-sm">
              <p className="text-sm font-medium text-neutral-700 mb-5">
                Already have an account?
              </p>
              <Link
                to="/login"
                className="inline-flex items-center justify-center w-full px-8 py-3.5 rounded-full bg-orange-500 text-white text-xs font-bold uppercase tracking-widest hover:bg-orange-600 transition-colors shadow-sm"
              >
                Log In
              </Link>
              <p className="mt-4 text-xs text-neutral-400">
                Existing users can still access their dashboard and manage their feuds.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
