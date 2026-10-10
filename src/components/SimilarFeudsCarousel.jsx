import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { FeudCard, toFeud } from "../pages/FeudHome";

// `50% - 50vw` is exactly the distance from this element's containing block to
// the edge of the window, so the rail pulls itself out to the screen edges
// without having to know what padding the section around it carries. The max()
// caps the pull at the widest gutter we use, so on a desktop -- where the
// section is narrower than the window -- the rail stops at the section's edge
// instead of running the full width of the screen.
export const RAIL_BLEED = "max(calc(50% - 50vw), -1.5rem)";

// Loaded via React.lazy from FeudPublic. The FEUD cards are the home page's
// own cards (wide image, then host, game and chips below), so the rail looks
// like the home rows the visitor came from.
//
// The scroll track runs edge to edge; `contentClassName` is the caller's own
// section padding, put back on the row inside so the first and last card sit
// off the edge rather than touching it. That gutter belongs on the row and not
// on the scroll container because iOS Safari drops a scroll container's end
// padding from its scrollable width, which would lose the gap on the right.
// Leads the rail: sends people to the home page to see every live FEUD. It
// stretches to the height of the FEUD cards that follow it.
// FEUD pages render inside the home layout, so this and the cards open in place,
// with the home page's orange offset shadow on hover.
function ExploreHomeCard() {
  return (
    <Link to="/" className="group block h-full focus:outline-none">
      <motion.article
        whileHover={{ y: -5, scale: 1.02 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className="flex h-full min-h-56 flex-col items-center justify-center overflow-hidden rounded-lg border border-neutral-200 bg-white p-5 text-center shadow-lg transition-shadow group-hover:shadow-[-6px_6px_0_#ff5a1f] group-focus-visible:ring-2 group-focus-visible:ring-orange-500"
      >
        {/* Same rainbow trail as the marketplace host CTA (see .c-rainbow in index.css). */}
        <h3 className="c-rainbow text-[22px] font-bold leading-tight">
          <span className="c-rainbow__layer c-rainbow__layer--top">Explore every live FEUD</span>
          {["orange", "red", "violet", "blue", "green", "yellow"].map((color) => (
            <span key={color} aria-hidden="true" className={`c-rainbow__layer c-rainbow__layer--${color}`}>
              Explore every live FEUD
            </span>
          ))}
        </h3>
        <p className="mt-1.5 text-[13px] leading-snug text-neutral-600">
          Browse all categories, top hosts and live leaderboards on the FEUD home page.
        </p>
        <span className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#ff5a1f] px-3.5 py-2 text-sm font-bold text-black transition-colors group-hover:bg-[#ff7a45]">
          Go to home
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </motion.article>
    </Link>
  );
}

export default function SimilarFeudsCarousel({ similarFeuds, contentClassName = "", bleed = RAIL_BLEED }) {
  return (
    <div
      id="suggested-feuds-scroll"
      // Vertical padding leaves room for the hover lift and offset shadow,
      // which the scroll container would otherwise clip.
      className="overflow-x-auto pb-5 pt-3 scroll-smooth"
      style={{
        scrollbarWidth: "none",
        msOverflowStyle: "none",
        marginLeft: bleed,
        marginRight: bleed,
      }}
    >
      <div className={`flex min-w-max gap-5 ${contentClassName}`}>
        <div className="w-[78vw] max-w-[280px] shrink-0 sm:w-[320px]">
          <ExploreHomeCard />
        </div>
        {similarFeuds.map((raw) => {
          const feud = toFeud(raw);
          if (!feud) return null;
          return (
            <div key={feud.id} className="w-[78vw] max-w-[280px] shrink-0 sm:w-[320px]">
              <FeudCard feud={feud} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
