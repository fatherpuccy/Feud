import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquareText, Volume2, VolumeX } from "lucide-react";
import { BeanheadAvatar } from "./BeanheadAvatar";

// TODO(debug): flip this back to false before shipping. While true, the
// commentator fires random lines on a timer regardless of real leaderboard
// activity, purely so it can be eyeballed on localhost without needing a
// live leaderboard to react to.
const DEBUG_RANDOM_COMMENTS = true;
const DEBUG_NAMES = ["Alex", "Jordan", "Sam", "Riley", "Taylor", "Morgan", "Chris", "Jamie"];

const DISPLAY_MS = 22000;
const TOTAL_TRAVEL_VW = 170; // from the 110vw start to the -60vw end
const TINY_GAP_VW = 3;
const MIN_STAGGER_MS = 300;
const MAX_POOL = 6;
const CLOSE_RACE_MS = 500;
const CLOSE_RACE_RESET_MS = 2000;
const MUTE_STORAGE_KEY = "feud_commentator_muted";

const pick = (lines) => lines[Math.floor(Math.random() * lines.length)];
const nameOf = (entry) => entry?.username || entry?.full_name || "Someone";
const seedOf = (entry) => entry?.id || entry?.username || nameOf(entry);
const timeOf = (entry) => Number(entry?.best_time_ms ?? entry?.score_time_ms ?? 0);

const LEAD = {
  layout: "vs",
  lines: [
    (n, prev) => `${n} just OBLITERATED ${prev} for the top spot!! ICE COLD.`,
    (n, prev) => `${prev}, meet ${n} — new leader, ZERO introductions needed!!`,
    (n) => `NEW LEADER: ${n}! Everyone else, TAKE NOTES.`,
    (n, prev) => `${prev} held the crown for a hot minute. ${n} just walked in and TOOK it.`,
    (n) => `${n} is on top right now. Somebody's already rage-loading a run to fix that 👀`,
    (n, prev) => `${prev} got DEMOTED. ${n} is the new ruler of this leaderboard.`,
  ],
};

const ENTERED = {
  layout: "single",
  lines: [
    (n) => `${n} just CLAWED into the winning spots!! The comfy ones should be sweating.`,
    (n) => `${n} snuck into a winning spot. SCREENSHOT this before it changes!`,
    (n) => `${n} is officially in the winning zone. Give them their flowers 🌹`,
    (n) => `${n} just barged into the top spots like they OWN the place.`,
  ],
};

const KNOCKED = {
  layout: "single",
  lines: [
    (n) => `${n} just got YEETED out of the winning spots. Brutal.`,
    (n) => `OUCH — ${n} fell out of the winning zone. This leaderboard shows ZERO mercy.`,
    (n) => `${n} was in it, now they're NOT. That's gotta sting.`,
    (n) => `${n} got bodied out of a winning spot. Rebuild the confidence, champ.`,
  ],
};

const CLIMB = {
  layout: "single",
  lines: [
    (n, delta) => `${n} just jumped ${delta} spots in ONE run!! Somebody's warmed up.`,
    (n, delta) => `${n} climbing ${delta} ranks like it's NOTHING. Show-off.`,
    (n) => `${n} is on an absolute HEATER right now 🔥`,
    (n, delta) => `${delta}-spot jump?! ${n} said "watch THIS."`,
  ],
};

const CLOSE_RACE = {
  layout: "vs",
  lines: [
    (a, b) => `${a} and ${b} are separated by BASICALLY NOTHING. Photo finish!!`,
    (a, b) => `${a} vs ${b}: split by a HAIR. Go grab popcorn 🍿`,
    (a, b) => `It's neck and neck between ${a} and ${b}. ONE good run decides this.`,
    (a, b) => `${a} and ${b} are trading blows up there. This is basically a coin flip now.`,
  ],
};

const NEWCOMER = {
  layout: "single",
  lines: [
    (n) => `${n} shows up and IMMEDIATELY crashes into the winning zone. No warmup needed apparently.`,
    (n) => `${n} pulled up and went STRAIGHT for the top spots. Wild.`,
  ],
};

const ALL_POOLS = [LEAD, ENTERED, KNOCKED, CLIMB, CLOSE_RACE, NEWCOMER];

export default function LiveCommentator({ entries = [], winnersCount = 1 }) {
  const [activeItems, setActiveItems] = useState([]);
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === "1";
    } catch (_) {
      return false;
    }
  });

  // The rotation of current "news" — real leaderboard events loop through
  // this indefinitely so the band is never empty. A fresh event is added to
  // the front (plays soonest) and, once the pool is full, bumps the oldest
  // entry out — that's the only way an item leaves the rotation.
  const poolRef = useRef([]);
  const mutedRef = useRef(muted);
  const prevRef = useRef(null);
  const closeRaceActiveRef = useRef(false);
  const schedulerTimerRef = useRef(null);
  const removalTimersRef = useRef(new Map());
  const nodeRefsRef = useRef(new Map());

  useEffect(() => {
    mutedRef.current = muted;
    if (!muted && poolRef.current.length > 0 && !schedulerTimerRef.current) {
      startNext();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [muted]);

  const removeActive = useCallback((activeId) => {
    setActiveItems((prev) => prev.filter((it) => it.activeId !== activeId));
    const timer = removalTimersRef.current.get(activeId);
    if (timer) {
      clearTimeout(timer);
      removalTimersRef.current.delete(activeId);
    }
    nodeRefsRef.current.delete(activeId);
  }, []);

  // Rotates through the news pool — shift the next item off the front,
  // then push it to the back so it comes around again once everything
  // else has had a turn. As long as the pool isn't empty, this keeps
  // re-scheduling itself indefinitely, so the band never runs dry between
  // real events. The next start is timed off this item's own rendered
  // width so only a tiny gap (not a fixed guess that could overlap long
  // lines) trails behind it.
  const startNext = useCallback(() => {
    if (mutedRef.current || poolRef.current.length === 0) {
      schedulerTimerRef.current = null;
      return;
    }
    // Mark the scheduler busy immediately (not just once the real timer
    // below is set) — otherwise a second enqueue() landing in the couple
    // of frames it takes to measure this item's width would see an "idle"
    // scheduler and start another item at the same spot, overlapping it.
    schedulerTimerRef.current = true;
    const item = poolRef.current.shift();
    poolRef.current.push(item);
    const activeId = `${item.id}-${Date.now()}`;
    setActiveItems((prev) => [...prev, { ...item, activeId }]);
    removalTimersRef.current.set(
      activeId,
      setTimeout(() => removeActive(activeId), DISPLAY_MS)
    );
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const node = nodeRefsRef.current.get(activeId);
        // Err toward overestimating when the node can't be measured yet —
        // underestimating here is what would let the next item start too
        // soon and overlap this one.
        const widthPx = node?.offsetWidth || 480;
        const vwPx = window.innerWidth / 100;
        const widthVw = widthPx / vwPx;
        const delayMs = Math.max(MIN_STAGGER_MS, ((widthVw + TINY_GAP_VW) / TOTAL_TRAVEL_VW) * DISPLAY_MS);
        schedulerTimerRef.current = setTimeout(startNext, delayMs);
      });
    });
  }, [removeActive]);

  // Adds fresh "news" to the front of the pool (so it plays soonest) and
  // caps the rotation size — once full, the oldest item is the one that
  // gets replaced by new news, per the loop-until-replaced behavior.
  const enqueue = useCallback(
    (items) => {
      if (!items.length || mutedRef.current) return;
      poolRef.current = [...items, ...poolRef.current].slice(0, MAX_POOL);
      if (!schedulerTimerRef.current) startNext();
    },
    [startNext]
  );

  const dismissItem = useCallback((id) => removeActive(id), [removeActive]);

  useEffect(() => {
    const timers = removalTimersRef.current;
    return () => {
      clearTimeout(schedulerTimerRef.current);
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    const order = [];
    const map = new Map();
    entries.forEach((entry, idx) => {
      const id = entry?.id ?? entry?.username;
      if (id == null) return;
      order.push(id);
      map.set(id, { rank: idx + 1, entry });
    });

    const prev = prevRef.current;
    prevRef.current = { order, map };

    // Skip the very first population (or a reset to empty) — nothing to
    // compare against yet, and we don't want to "announce" the whole
    // starting leaderboard at once.
    if (!prev || prev.order.length === 0) return;

    const candidates = [];
    const newLeaderId = order[0];
    const prevLeaderId = prev.order[0];
    const leaderChanged = newLeaderId != null && prevLeaderId != null && newLeaderId !== prevLeaderId;

    if (leaderChanged) {
      const leaderEntry = map.get(newLeaderId)?.entry;
      const prevLeaderEntry = prev.map.get(prevLeaderId)?.entry;
      candidates.push({
        priority: 4,
        text: pick(LEAD.lines)(nameOf(leaderEntry), nameOf(prevLeaderEntry)),
        layout: "vs",
        subjects: [seedOf(leaderEntry), seedOf(prevLeaderEntry)],
      });
    }

    map.forEach((cur, id) => {
      if (leaderChanged && id === newLeaderId) return;
      const before = prev.map.get(id);
      if (!before) {
        if (cur.rank <= winnersCount) {
          candidates.push({
            priority: 3,
            text: pick(NEWCOMER.lines)(nameOf(cur.entry)),
            layout: "single",
            subjects: [seedOf(cur.entry)],
          });
        }
        return;
      }
      const enteredWin = before.rank > winnersCount && cur.rank <= winnersCount;
      const knockedOut = before.rank <= winnersCount && cur.rank > winnersCount;
      if (enteredWin) {
        candidates.push({
          priority: 3,
          text: pick(ENTERED.lines)(nameOf(cur.entry)),
          layout: "single",
          subjects: [seedOf(cur.entry)],
        });
      } else if (knockedOut) {
        candidates.push({
          priority: 3,
          text: pick(KNOCKED.lines)(nameOf(cur.entry)),
          layout: "single",
          subjects: [seedOf(cur.entry)],
        });
      } else {
        const delta = before.rank - cur.rank;
        if (delta >= 3) {
          candidates.push({
            priority: 2,
            text: pick(CLIMB.lines)(nameOf(cur.entry), delta),
            layout: "single",
            subjects: [seedOf(cur.entry)],
          });
        }
      }
    });

    if (entries.length >= 2) {
      const gap = timeOf(entries[1]) - timeOf(entries[0]);
      if (gap >= 0 && gap <= CLOSE_RACE_MS) {
        if (!closeRaceActiveRef.current) {
          candidates.push({
            priority: 2,
            text: pick(CLOSE_RACE.lines)(nameOf(entries[0]), nameOf(entries[1])),
            layout: "vs",
            subjects: [seedOf(entries[0]), seedOf(entries[1])],
          });
          closeRaceActiveRef.current = true;
        }
      } else if (gap > CLOSE_RACE_RESET_MS) {
        closeRaceActiveRef.current = false;
      }
    }

    if (!candidates.length) return;
    candidates.sort((a, b) => b.priority - a.priority);
    enqueue(
      candidates.slice(0, 2).map((c, i) => ({
        id: `${Date.now()}-${i}`,
        text: c.text,
        layout: c.layout,
        subjects: c.subjects,
      }))
    );
  }, [entries, winnersCount, enqueue]);

  // DEBUG ONLY — see TODO above. Fires a random line every few seconds so
  // the widget can be tested without a live, moving leaderboard.
  useEffect(() => {
    if (!DEBUG_RANDOM_COMMENTS) return undefined;
    console.warn(
      "[LiveCommentator] DEBUG_RANDOM_COMMENTS is ON — firing random commentary with no real leaderboard activity. Turn this off before shipping."
    );
    let cancelled = false;
    let timer = null;
    const seedFor = (nameStr) => {
      const match = entries.find((e) => nameOf(e) === nameStr);
      return match ? seedOf(match) : nameStr;
    };
    const fireRandom = () => {
      if (cancelled) return;
      const names = entries.length >= 2 ? entries.map(nameOf) : DEBUG_NAMES;
      const a = names[Math.floor(Math.random() * names.length)];
      const rest = names.filter((x) => x !== a);
      const b = rest.length ? rest[Math.floor(Math.random() * rest.length)] : DEBUG_NAMES[0];
      const delta = Math.ceil(Math.random() * 6) + 2;
      const pool = pick(ALL_POOLS);
      const line = pick(pool.lines)(a, b, delta);
      const subjects = pool.layout === "vs" ? [seedFor(a), seedFor(b)] : [seedFor(a)];
      enqueue([{ id: `debug-${Date.now()}`, text: line, layout: pool.layout, subjects }]);
      timer = setTimeout(fireRandom, 3000 + Math.random() * 4000);
    };
    timer = setTimeout(fireRandom, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [entries, enqueue]);

  const toggleMute = () => {
    setMuted((was) => {
      const next = !was;
      try {
        localStorage.setItem(MUTE_STORAGE_KEY, next ? "1" : "0");
      } catch (_) {}
      if (next) {
        // Stop displaying, but keep the news pool intact — muting isn't
        // "forget everything that happened," just "stop showing it."
        clearTimeout(schedulerTimerRef.current);
        schedulerTimerRef.current = null;
        removalTimersRef.current.forEach((t) => clearTimeout(t));
        removalTimersRef.current.clear();
        setActiveItems([]);
      }
      return next;
    });
  };

  return (
    <>
      <div className="mb-4 flex items-center gap-2 text-xs text-neutral-500">
        <MessageSquareText className="h-3.5 w-3.5 text-orange-500" />
        <span>Live commentary {muted ? "muted" : "on"}</span>
        <button
          type="button"
          onClick={toggleMute}
          className="ml-auto text-neutral-400 hover:text-neutral-700 transition-colors"
          title={muted ? "Unmute live commentary" : "Mute live commentary"}
          aria-label={muted ? "Unmute live commentary" : "Mute live commentary"}
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>
      </div>

      {createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] h-10 overflow-hidden bg-gray-100">
          {!muted && activeItems.length === 0 && (
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center px-3">
              <span className="text-sm font-medium text-gray-400">Watching the leaderboard…</span>
            </div>
          )}
          <AnimatePresence>
            {!muted &&
              activeItems.map((item) => (
                <motion.div
                  key={item.activeId}
                  ref={(el) => {
                    if (el) nodeRefsRef.current.set(item.activeId, el);
                  }}
                  role="button"
                  tabIndex={0}
                  onClick={() => dismissItem(item.activeId)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && dismissItem(item.activeId)}
                  initial={{ x: "110vw" }}
                  animate={{ x: "-60vw" }}
                  exit={{ opacity: 0 }}
                  transition={{ x: { duration: DISPLAY_MS / 1000, ease: "linear" }, opacity: { duration: 0.25 } }}
                  className="pointer-events-auto absolute inset-y-0 left-0 flex w-max cursor-pointer select-none items-center gap-2 whitespace-nowrap px-3"
                >
                  {item.layout === "vs" ? (
                    <div className="flex shrink-0 items-center">
                      <BeanheadAvatar seed={item.subjects[0]} size={22} className="ring-1 ring-orange-300" />
                      <span className="z-10 -mx-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-orange-900 text-[7px] font-extrabold text-white">
                        VS
                      </span>
                      <BeanheadAvatar seed={item.subjects[1]} size={22} className="ring-1 ring-orange-300" />
                    </div>
                  ) : (
                    <BeanheadAvatar seed={item.subjects[0]} size={24} className="shrink-0 ring-1 ring-orange-300" />
                  )}
                  <span className="text-sm font-semibold leading-snug text-orange-950">{item.text}</span>
                </motion.div>
              ))}
          </AnimatePresence>
        </div>,
        document.body
      )}
    </>
  );
}
