import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { feudGetList, gameLibraryGetById } from "../api/feudMarketplaceService";
import { Loading } from "../components/Loading";
import { ErrorAlert } from "../components/ErrorAlert";
import resolveImageUrl from "../lib/resolveImageUrl";
import { Footer } from "../components/ui/footer";

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

const stagger = {
  show: { transition: { staggerChildren: 0.12 } },
};

const formatDate = (value) => {
  if (!value) return "TBA";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "TBA";
  return date.toLocaleString();
};

const mediaFromFeud = (feud) => {
  const media = feud?.item_media;
  if (Array.isArray(media) && media.length) {
    const first = media[0];
    if (typeof first === "string") return resolveImageUrl(first);
    return resolveImageUrl(first?.url || first?.path || first?.image_url);
  }
  return resolveImageUrl(feud?.cover_url || feud?.image_url || feud?.thumbnail_url);
};

const resolveVideoUrl = (video) => {
  if (!video) return null;
  if (typeof video === "string") return resolveImageUrl(video);
  return resolveImageUrl(video?.url || video?.path || video?.src);
};

const statusLabel = (status) => {
  if (!status) return "Draft";
  return status.replace(/_/g, " ");
};

const statusTone = (status) => {
  switch (status) {
    case "active":
      return "bg-emerald-100 text-emerald-700";
    case "scheduled":
      return "bg-blue-100 text-blue-700";
    case "pending_confirmation":
      return "bg-amber-100 text-amber-700";
    case "completed":
      return "bg-slate-100 text-slate-700";
    case "cancelled":
      return "bg-rose-100 text-rose-700";
    default:
      return "bg-neutral-100 text-neutral-600";
  }
};

function FeudCard({ feud }) {
  const mediaUrl = mediaFromFeud(feud);
  const entryFee = Number(feud?.entry_fee_usd ?? 6).toFixed(2);
  const status = feud?.status || "draft";
  const startLabel = formatDate(feud?.start_time);
  const endLabel = formatDate(feud?.end_time);

  return (
    <Link
      to={`/feud/${feud.id}`}
      className="group block overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-orange-100 via-amber-50 to-neutral-100">
        {mediaUrl ? (
          <img src={mediaUrl} alt={feud?.title || "Feud item"} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="h-full w-full" />
        )}
        <div className="absolute left-4 top-4">
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide shadow-sm ${statusTone(status)}`}>
            {statusLabel(status)}
          </span>
        </div>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold text-neutral-900 group-hover:text-orange-600" style={{ fontFamily: "'Vollkorn', serif" }}>
            {feud?.title || "Untitled feud"}
          </h3>
          <div className="rounded-full bg-neutral-900 px-3 py-1 text-xs font-semibold text-white">
            ${entryFee}
          </div>
        </div>
        <p className="mt-2 line-clamp-2 text-sm text-neutral-600">
          {feud?.description || "An item-based feud with one winner and a 24-hour play window."}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-neutral-500">
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-neutral-400">Starts</div>
            <div className="text-sm text-neutral-700">{startLabel}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-neutral-400">Ends</div>
            <div className="text-sm text-neutral-700">{endLabel}</div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function Landing() {
  const [feuds, setFeuds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [mockGame, setMockGame] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await feudGetList({ page: 1, per_page: 12 });
        const list = Array.isArray(res) ? res : res?.items ?? [];
        if (!cancelled) setFeuds(list);
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadGame() {
      try {
        const game = await gameLibraryGetById(1);
        if (!cancelled) setMockGame(game || null);
      } catch (_) {
        if (!cancelled) setMockGame(null);
      }
    }
    loadGame();
    return () => {
      cancelled = true;
    };
  }, []);

  const mockMedia = useMemo(
    () => [
      { type: "image", label: "Main", src: "/images/BIKE1.PNG" },
      { type: "image", label: "Side", src: "/images/BIKE2.PNG" },
      { type: "image", label: "Detail", src: "/images/BIKE3.PNG" },
      { type: "image", label: "Accessories", src: "/images/BIKE4.PNG" },
    ],
    []
  );
  const activeMedia = mockMedia[activeMediaIndex] ?? mockMedia[0];
  const previewVideoUrl = useMemo(
    () => resolveVideoUrl(mockGame?.preview_video),
    [mockGame?.preview_video]
  );

  return (
    <div className="relative overflow-hidden bg-[#f7f1e8]">
      <div className="absolute -top-24 right-0 h-72 w-72 rounded-full bg-orange-200/60 blur-3xl" />
      <div className="absolute left-12 top-40 h-64 w-64 rounded-full bg-emerald-200/40 blur-3xl" />
      <div className="absolute bottom-0 right-1/4 h-72 w-72 rounded-full bg-amber-200/50 blur-3xl" />

      <section className="relative flex min-h-[90vh] items-center justify-center px-4 sm:px-6 lg:px-8 pt-44 pb-16">
        <div className="absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-0 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-orange-200 via-amber-100 to-emerald-200 opacity-70 blur-3xl" />
          <div className="absolute bottom-10 left-10 h-72 w-72 rounded-full bg-orange-300/40 blur-3xl" />
          <div className="absolute right-10 top-1/3 h-64 w-64 rounded-full bg-emerald-200/40 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(0,0,0,0.08),_transparent_55%)]" />
        </div>

        <div className="relative mx-auto w-full max-w-6xl">
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="relative z-10 text-center space-y-8"
          >
            <motion.div variants={fadeUp} className="space-y-6">
              <motion.h1
                variants={fadeUp}
                className="text-5xl sm:text-6xl lg:text-7xl font-semibold text-neutral-900 leading-tight tracking-tight"
                style={{ fontFamily: "'Domine', serif" }}
              >
                List an item. Run a skill competition. Crown one winner.
              </motion.h1>
              <motion.p
                variants={fadeUp}
                className="mx-auto max-w-3xl text-xl sm:text-2xl text-neutral-700 leading-relaxed"
              >
                A Feud is a skill-based competition where players compete for a real item. Sellers list an item,
                choose a curated game, and invite players to compete. The best performance wins the prize, while
                payments are securely held in Stripe Connect escrow until delivery is confirmed.
              </motion.p>
            </motion.div>

            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/login"
                  className="inline-flex items-center rounded-full bg-[#FB5C22] px-8 py-4 text-sm font-semibold text-white shadow-2xl hover:bg-[#e75420]"
                >
                  Start a Feud
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/login"
                  className="inline-flex items-center rounded-full border border-neutral-900/40 px-8 py-4 text-sm font-semibold text-neutral-900 backdrop-blur hover:bg-neutral-900 hover:text-white"
                >
                  Browse upcoming Feuds
                </Link>
              </motion.div>
            </motion.div>

          </motion.div>
        </div>
      </section>

      <section className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20">
        <div
          className="rounded-3xl border border-neutral-200 bg-white/80 p-6 shadow-xl backdrop-blur"
          style={{ fontFamily: "'Inter', sans-serif" }}
        >
          <div className="space-y-8">
            <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] items-stretch">
              <div>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 overflow-hidden rounded-full bg-neutral-200">
                  <div className="h-full w-full bg-gradient-to-br from-neutral-100 via-neutral-200 to-neutral-300" />
                </div>
                <div className="text-sm font-semibold text-neutral-900">@fatherpuccy</div>
              </div>
              <div className="mt-4 flex gap-4">
                <div className="w-20 space-y-3">
                  {mockMedia.map((item, index) => {
                    const isActive = index === activeMediaIndex;
                    return (
                      <button
                        key={`${item.type}-${item.label}-${index}`}
                        type="button"
                        onClick={() => setActiveMediaIndex(index)}
                        className={`h-16 w-20 overflow-hidden rounded-xl border transition ${
                          isActive
                            ? "border-orange-500 bg-orange-50"
                            : "border-neutral-200 bg-neutral-100 hover:border-neutral-300"
                        }`}
                      >
                        {item.src ? (
                          <img src={item.src} alt={item.label} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
                            {item.type === "video" ? "Video" : "Image"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="flex-1 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100">
                  {activeMedia?.type === "video" && activeMedia?.src ? (
                    <video
                      src={activeMedia.src}
                      className="h-72 w-full object-cover"
                      autoPlay
                      loop
                      muted
                      playsInline
                    />
                  ) : activeMedia?.src ? (
                    <img src={activeMedia.src} alt={activeMedia.label} className="h-72 w-full object-cover" />
                  ) : (
                    <div className="h-72 bg-gradient-to-br from-neutral-200 via-neutral-300 to-neutral-100" />
                  )}
                </div>
              </div>
            </div>

              <div className="pt-14 flex flex-col">
                <h2 className="text-2xl font-semibold text-neutral-900" style={{ fontFamily: "'Vollkorn', serif" }}>
                  Carbon Frame Electric Bike
                </h2>
                <p className="mt-2 text-sm text-neutral-600">
                  Lightweight commuter e-bike with 80 mile range, hydraulic brakes, and a fast charger included.
                  This preview shows how a real Feud listing will appear for players.
                </p>
              <div className="mt-5">
                <div className="text-xs uppercase tracking-[0.25em] text-neutral-500">Item specifics</div>
                <ul className="mt-3 grid gap-2 text-sm text-neutral-600">
                  <li className="flex items-center justify-between border-b border-neutral-200 pb-2">
                    <span className="font-semibold text-neutral-900">Condition</span>
                    <span>Excellent</span>
                  </li>
                  <li className="flex items-center justify-between border-b border-neutral-200 pb-2">
                    <span className="font-semibold text-neutral-900">Range</span>
                    <span>Up to 80 miles</span>
                  </li>
                  <li className="flex items-center justify-between border-b border-neutral-200 pb-2">
                    <span className="font-semibold text-neutral-900">Motor</span>
                    <span>750W hub</span>
                  </li>
                  <li className="flex items-center justify-between border-b border-neutral-200 pb-2">
                    <span className="font-semibold text-neutral-900">Battery</span>
                    <span>48V 14Ah</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="font-semibold text-neutral-900">Delivery</span>
                    <span>Seller arranged</span>
                  </li>
                </ul>
              </div>
                <div className="flex-1" />
              </div>
            </div>

            <div className="pt-6">
              <div className="flex items-center gap-4">
                <div className="text-xs uppercase tracking-[0.25em] text-neutral-500">Game</div>
                <div className="h-px flex-1 bg-neutral-200" />
              </div>
              <div className="mt-4 grid gap-4 lg:grid-cols-[220px_1fr] lg:items-start">
                <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-900">
                  {previewVideoUrl ? (
                    <video
                      src={previewVideoUrl}
                      className="h-40 w-full object-cover"
                      autoPlay
                      loop
                      muted
                      playsInline
                    />
                  ) : (
                    <div className="flex h-40 items-center justify-center text-xs font-semibold uppercase tracking-[0.3em] text-neutral-200">
                      Video
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-lg font-semibold text-neutral-900">
                    {mockGame?.title || "ASTRAY"}
                  </div>
                  <p className="mt-1 text-sm text-neutral-600">
                    {mockGame?.description ||
                      "Drift through neon skylines and hit the cleanest lines. Fastest completion time wins."}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-4 text-sm text-neutral-600">
                    <div className="flex items-center gap-2">
                      <span className="text-neutral-900 font-semibold">Levels</span>
                      <span>{mockGame?.levels_count ?? 12}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-neutral-900 font-semibold">Avg duration</span>
                      <span>{mockGame?.avg_duration_minutes ?? 8} min</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="text-sm text-neutral-600">
              <span className="text-neutral-900 font-semibold">Number of players</span>
              <span className="ml-2">3000</span>
            </div>
            <Link
              to="/login"
              className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#FB5C22] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#e75420]"
            >
              Join the Feud - $6
            </Link>
          </div>
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-14">
        <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.2 }}>
          <motion.div variants={fadeUp} className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-neutral-500">Discover</p>
              <h2 className="mt-2 text-3xl font-semibold text-neutral-900" style={{ fontFamily: "'Domine', serif" }}>
                Live and upcoming feuds
              </h2>
            </div>
            <Link to="/feuds" className="text-sm font-semibold text-orange-600 hover:text-orange-700">
              View all
            </Link>
          </motion.div>

          <motion.div variants={fadeUp} className="mt-6">
            {error && <ErrorAlert error={error} />}
            {loading && <Loading />}
            {!loading && !error && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {feuds.slice(0, 6).map((feud) => (
                  <FeudCard key={feud.id} feud={feud} />
                ))}
                {!feuds.length && (
                  <div className="rounded-2xl border border-dashed border-neutral-300 bg-white/60 px-6 py-10 text-center text-sm text-neutral-500">
                    No feuds published yet. Be the first to list an item.
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      </section>

      <section className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-16">
        <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.2 }}>
          <motion.div variants={fadeUp} className="grid gap-6 lg:grid-cols-3">
            {[
              {
                title: "List the item",
                body: "Upload photos, set a start time, and pick a game from the curated library.",
              },
              {
                title: "Players compete",
                body: "Each entry buys a $6 game pass. The best completion time wins.",
              },
              {
                title: "Escrow release",
                body: "Stripe Connect holds funds. After delivery confirmation, FEUD releases 94% to the seller.",
              },
            ].map((step, index) => (
              <motion.div
                key={step.title}
                variants={fadeUp}
                className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm"
              >
                <div className="text-xs uppercase tracking-[0.25em] text-neutral-500">Step {index + 1}</div>
                <h3 className="mt-3 text-xl font-semibold text-neutral-900" style={{ fontFamily: "'Vollkorn', serif" }}>
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-neutral-600">{step.body}</p>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      <section className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-20">
        <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }}>
          <motion.div variants={fadeUp} className="rounded-3xl border border-neutral-200 bg-neutral-900 px-8 py-10 text-white shadow-xl">
            <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <div>
                <p className="text-xs uppercase tracking-[0.4em] text-orange-300">Seller control</p>
                <h2 className="mt-3 text-3xl font-semibold" style={{ fontFamily: "'Domine', serif" }}>
                  Host feuds with confidence.
                </h2>
                <p className="mt-4 text-sm text-neutral-200">
                  Sellers manage delivery directly. If a winner never confirms receipt, admins can trigger a full refund to entrants.
                  Sellers can cancel before the feud starts, keeping participants protected.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to="/create"
                    className="inline-flex items-center rounded-full bg-orange-500 px-6 py-3 text-sm font-semibold text-white hover:bg-orange-600"
                  >
                    Create a feud
                  </Link>
                  <Link
                    to="/feuds"
                    className="inline-flex items-center rounded-full border border-white/40 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
                  >
                    Browse marketplace
                  </Link>
                </div>
              </div>
              <div className="grid gap-3 text-sm text-neutral-100">
                <div className="rounded-2xl border border-white/20 bg-white/5 p-4">
                  <div className="text-xs uppercase tracking-[0.2em] text-orange-200">Best attempt only</div>
                  <p className="mt-2">Only the fastest completion time counts, and attempts can happen anytime in the 24-hour window.</p>
                </div>
                <div className="rounded-2xl border border-white/20 bg-white/5 p-4">
                  <div className="text-xs uppercase tracking-[0.2em] text-orange-200">Single winner</div>
                  <p className="mt-2">Every feud crowns one winner who receives the listed item.</p>
                </div>
                <div className="rounded-2xl border border-white/20 bg-white/5 p-4">
                  <div className="text-xs uppercase tracking-[0.2em] text-orange-200">Referral retries</div>
                  <p className="mt-2">Invite new players and earn a retry after their first game pass purchase.</p>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </section>

      <Footer
        logo={<img src="/favicon.ico" alt="Feud favicon" className="h-20 w-auto" />}
        brandName="FEUD"
        socialLinks={[]}
        mainLinks={[
          { href: "/feuds", label: "Feuds" },
          { href: "/create", label: "Create" },
          { href: "/dashboard", label: "Dashboard" },
          { href: "/contact", label: "Contact" },
        ]}
        legalLinks={[
          { href: "/disclaimer", label: "Disclaimer" },
          { href: "/disclaimer", label: "Privacy" },
        ]}
        copyright={{
          text: "© 2026 FEUD",
          license: "All rights reserved",
        }}
      />
    </div>
  );
}
