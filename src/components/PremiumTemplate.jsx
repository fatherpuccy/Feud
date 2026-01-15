import { ChevronLeft, ChevronRight } from "lucide-react";
import SpinningText from "./SpinningText";

// Premium Template - Luxury layout with elegant spacing
export default function PremiumTemplate({
  feud,
  sellerProfile,
  mediaItems,
  activeMediaIndex,
  setActiveMediaIndex,
  formatDateTime,
  canConfirm,
}) {
  return (
    <div className="mt-6 space-y-16">
      <section className="max-w-7xl mx-auto px-8">
        {/* Elegant Header with Seller */}
        <div className="flex items-center justify-between mb-16 pb-8 border-b-2 border-gray-200">
          <div className="flex items-center gap-6">
            <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-orange-100 bg-gray-100 shadow-lg">
              <img
                src={sellerProfile.avatar || "/default-avatar.png"}
                alt={sellerProfile.name}
                onError={(e) => {
                  if (e.currentTarget.src !== "/default-avatar.png") {
                    e.currentTarget.src = "/default-avatar.png";
                  }
                }}
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <div className="text-sm uppercase tracking-widest text-orange-600 font-semibold mb-2">
                {sellerProfile.username || "Seller"}
              </div>
              <h1 className="text-5xl font-serif font-bold text-gray-900">{feud.title}</h1>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wider text-gray-400 mb-2">Status</div>
            <div className="text-lg font-semibold text-gray-900">{feud.status || "unknown"}</div>
            <div className="text-sm text-gray-500 mt-2">Ends {formatDateTime(feud.end_time)}</div>
          </div>
        </div>

        {/* Three Column Layout */}
        <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
          {/* Left: Main Media */}
          <div className="space-y-6">
            {mediaItems.length > 0 ? (
              <>
                <div className="relative overflow-hidden rounded-3xl shadow-2xl ring-1 ring-gray-200">
                  {mediaItems[activeMediaIndex]?.isVideo ? (
                    <video
                      key={mediaItems[activeMediaIndex].key}
                      src={mediaItems[activeMediaIndex].url}
                      className="w-full h-[500px] object-cover"
                      muted
                      loop
                      autoPlay
                      playsInline
                      controls
                    />
                  ) : (
                    <img
                      key={mediaItems[activeMediaIndex].key}
                      src={mediaItems[activeMediaIndex].url}
                      alt="Item media"
                      className="w-full h-[500px] object-cover"
                    />
                  )}
                  {mediaItems.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveMediaIndex(
                            activeMediaIndex === 0
                              ? mediaItems.length - 1
                              : activeMediaIndex - 1
                          )
                        }
                        className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-white hover:bg-gray-50 text-gray-900 p-3 rounded-full transition shadow-xl"
                        aria-label="Previous media"
                      >
                        <ChevronLeft size={24} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveMediaIndex(
                            activeMediaIndex === mediaItems.length - 1
                              ? 0
                              : activeMediaIndex + 1
                          )
                        }
                        className="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-white hover:bg-gray-50 text-gray-900 p-3 rounded-full transition shadow-xl"
                        aria-label="Next media"
                      >
                        <ChevronRight size={24} />
                      </button>
                    </>
                  )}
                </div>

                {/* Elegant Thumbnail Row */}
                {mediaItems.length > 1 && (
                  <div className="flex gap-4 overflow-x-auto pb-2">
                    {mediaItems.map((media, idx) => (
                      <button
                        type="button"
                        key={media.key || idx}
                        onClick={() => setActiveMediaIndex(idx)}
                        className={`relative flex-shrink-0 overflow-hidden rounded-2xl border-3 transition-all ${
                          idx === activeMediaIndex
                            ? "border-orange-500 ring-4 ring-orange-100"
                            : "border-gray-200 hover:border-orange-300 opacity-60 hover:opacity-100"
                        }`}
                      >
                        {media.isVideo ? (
                          <video
                            src={media.url}
                            className="w-32 h-32 object-cover"
                            muted
                            loop
                            playsInline
                          />
                        ) : (
                          <img src={media.url} alt="Thumbnail" className="w-32 h-32 object-cover" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="h-[500px] rounded-3xl border-2 border-dashed border-gray-300 flex items-center justify-center text-lg text-gray-400">
                No media uploaded yet.
              </div>
            )}
          </div>

          {/* Right: Description and Details */}
          <div className="space-y-10">
            {/* Description Card */}
            <div className="bg-gradient-to-br from-gray-50 to-white rounded-3xl p-8 shadow-lg ring-1 ring-gray-100">
              <h2 className="text-2xl font-serif font-bold text-gray-900 mb-4">Description</h2>
              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                {feud.description || "No description provided."}
              </p>
            </div>

            {/* Item Specifics Card */}
            {Array.isArray(feud.item_specifics) && feud.item_specifics.length > 0 && (
              <div className="bg-gradient-to-br from-orange-50 to-white rounded-3xl p-8 shadow-lg ring-1 ring-orange-100">
                <h3 className="text-xl font-serif font-bold text-gray-900 mb-6">Item Details</h3>
                <dl className="space-y-4">
                  {feud.item_specifics.map((item, idx) => (
                    <div key={item.id || idx} className="flex justify-between items-start py-3 border-b border-orange-100 last:border-0">
                      <dt className="text-sm font-medium text-gray-600">{item.label || "Label"}</dt>
                      <dd className="text-sm font-semibold text-gray-900 text-right">{item.value || "--"}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {/* Badge Section */}
            <div className="flex items-center justify-center">
              <SpinningText
                className="h-24 w-24 text-orange-500"
                fontSize={0.95}
                radius={5.5}
                duration={12}
              >
                BEST SCORE WINS IT!
              </SpinningText>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
