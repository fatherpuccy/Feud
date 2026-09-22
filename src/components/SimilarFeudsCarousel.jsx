import { Card as MarketplaceCard, toItem as toMarketplaceItem } from "../pages/FeudMarketplace";

// Extracted so that FeudPublic does not have to eagerly import the entire
// FeudMarketplace page module. This component is loaded via React.lazy from
// FeudPublic, deferring marketplace JS until the suggested-feuds carousel is
// actually rendered.
//
// The caller passes two things: `className` cancels its own container padding
// with negative margins so the scroll track runs the full width of the screen,
// and `contentClassName` puts that padding back on the row inside, so the
// first and last card still sit off the edge instead of touching it. The
// gutter lives on the row rather than on the scroller because iOS Safari
// drops a scroll container's end padding from its scrollable width.
export default function SimilarFeudsCarousel({ similarFeuds, copy, className = "", contentClassName = "" }) {
  const now = Date.now();
  return (
    <div
      id="suggested-feuds-scroll"
      className={`overflow-x-auto pb-4 pt-1 scroll-smooth ${className}`}
      style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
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
