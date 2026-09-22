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
