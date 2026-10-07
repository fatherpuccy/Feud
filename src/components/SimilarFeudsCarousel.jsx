import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Card as MarketplaceCard, toItem as toMarketplaceItem } from "../pages/FeudMarketplace";

// `50% - 50vw` is exactly the distance from this element's containing block to
// the edge of the window, so the rail pulls itself out to the screen edges
// without having to know what padding the section around it carries. The max()
// caps the pull at the widest gutter we use, so on a desktop -- where the
// section is narrower than the window -- the rail stops at the section's edge
// instead of running the full width of the screen.
export const RAIL_BLEED = "max(calc(50% - 50vw), -1.5rem)";

// Extracted so that FeudPublic does not have to eagerly import the entire
// FeudMarketplace page module. This component is loaded via React.lazy from
// FeudPublic, deferring marketplace JS until the suggested-feuds carousel is
// actually rendered.
//
// The scroll track runs edge to edge; `contentClassName` is the caller's own
// section padding, put back on the row inside so the first and last card sit
// off the edge rather than touching it. That gutter belongs on the row and not
// on the scroll container because iOS Safari drops a scroll container's end
// padding from its scrollable width, which would lose the gap on the right.
// Leads the rail: sends people to the home page to see every live FEUD. Same
// size, corners and hover lift as the compact marketplace cards that follow it.
function ExploreHomeCard() {
  return (
    <Link to="/home-preview" target="_blank" rel="noopener noreferrer" className="group block focus:outline-none">
      <motion.article
        whileHover={{ y: -5, scale: 1.02 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className="relative flex h-56 flex-col justify-between overflow-hidden rounded-2xl border border-neutral-800 bg-[#0b0e0f] p-5 shadow-lg group-focus-visible:ring-2 group-focus-visible:ring-orange-500 sm:h-64"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#ff5a1f]/30 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-[#ff5a1f]/15 blur-3xl" aria-hidden="true" />

        <div className="relative flex items-center justify-between">
          {/* Same crop as the home page header logo: trims the image's white margins. */}
          <span className="relative block aspect-[1070/430] w-[92px] select-none overflow-hidden rounded-md">
            <img
              src="/feud-logo.png"
              alt="FEUD"
              className="absolute max-w-none"
              style={{ width: "143.55%", left: "-20.56%", top: "-62.79%" }}
            />
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#53fc18]" aria-hidden="true" />
            Live now
          </span>
        </div>

        <div className="relative">
          <h3 className="text-[22px] font-bold leading-tight text-white">Explore every live FEUD</h3>
          <p className="mt-1.5 text-[13px] leading-snug text-white/70">
            Browse all categories, top hosts and live leaderboards on the FEUD home page.
          </p>
          <span className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#ff5a1f] px-3.5 py-2 text-sm font-bold text-black transition-colors group-hover:bg-[#ff7a45]">
            Go to home
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </motion.article>
    </Link>
  );
}

export default function SimilarFeudsCarousel({ similarFeuds, copy, contentClassName = "", bleed = RAIL_BLEED }) {
  const now = Date.now();
  return (
    <div
      id="suggested-feuds-scroll"
      className="overflow-x-auto pb-4 pt-1 scroll-smooth"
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
          const item = toMarketplaceItem(raw);
          if (!item) return null;
          return (
            <div key={item.id} className="w-[78vw] max-w-[280px] shrink-0 sm:w-[320px]">
              <MarketplaceCard item={item} now={now} compact copy={copy} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
