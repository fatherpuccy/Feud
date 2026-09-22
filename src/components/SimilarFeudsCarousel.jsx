import { Card as MarketplaceCard, toItem as toMarketplaceItem } from "../pages/FeudMarketplace";

// Extracted so that FeudPublic does not have to eagerly import the entire
// FeudMarketplace page module. This component is loaded via React.lazy from
// FeudPublic, deferring marketplace JS until the suggested-feuds carousel is
// actually rendered.
//
// `className` is where the caller cancels its own container padding with
// negative margins (e.g. "-mx-6" inside a "px-6" wrapper) so the scroll track
// runs edge to edge instead of stopping short on both sides.
export default function SimilarFeudsCarousel({ similarFeuds, copy, className = "" }) {
  const now = Date.now();
  return (
    <div
      id="suggested-feuds-scroll"
      className={`overflow-x-auto pb-4 pt-1 scroll-smooth ${className}`}
      style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
    >
      <div className="flex min-w-max gap-5">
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
