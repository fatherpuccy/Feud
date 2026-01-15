import { ChevronLeft, ChevronRight } from "lucide-react";
import SpinningText from "./SpinningText";

// Showcase Template - Hero media at top, bold presentation
export default function ShowcaseTemplate({
  feud,
  sellerProfile,
  mediaItems,
  activeMediaIndex,
  setActiveMediaIndex,
  formatDateTime,
  canConfirm,
}) {
  return (
    <div className="mt-6 space-y-8">
      {/* Hero Media Section */}
      <section className="p-6">
        <div className="flex flex-col gap-6">
          {/* Title and Seller Info */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-orange-200 bg-gray-100">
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
                {sellerProfile.username && (
                  <div className="text-sm font-semibold text-orange-600">{sellerProfile.username}</div>
                )}
                <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mt-1">{feud.title}</h1>
              </div>
            </div>
            <SpinningText
              className="h-20 w-20 text-orange-500"
              fontSize={0.9}
              radius={5}
              duration={12}
            >
              BEST SCORE WINS IT!
            </SpinningText>
          </div>

          {/* Large Hero Media */}
          {mediaItems.length > 0 ? (
            <div className="relative overflow-hidden rounded-2xl shadow-2xl">
              {mediaItems[activeMediaIndex]?.isVideo ? (
                <video
                  key={mediaItems[activeMediaIndex].key}
                  src={mediaItems[activeMediaIndex].url}
                  className="w-full h-[600px] object-cover"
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
                  className="w-full h-[600px] object-cover"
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
                    className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full transition"
                    aria-label="Previous media"
                  >
                    <ChevronLeft size={28} />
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
                    className="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full transition"
                    aria-label="Next media"
                  >
                    <ChevronRight size={28} />
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="h-[600px] rounded-2xl border-2 border-dashed border-gray-300 flex items-center justify-center text-lg text-gray-500">
              No media uploaded yet.
            </div>
          )}

          {/* Thumbnail Strip */}
          {mediaItems.length > 1 && (
            <div className="grid grid-cols-6 gap-4">
              {mediaItems.map((media, idx) => (
                <button
                  type="button"
                  key={media.key || idx}
                  onClick={() => setActiveMediaIndex(idx)}
                  className={`relative overflow-hidden rounded-xl border-2 transition-all ${
                    idx === activeMediaIndex
                      ? "border-orange-500 ring-4 ring-orange-200 scale-105"
                      : "border-gray-200 hover:border-orange-300"
                  }`}
                >
                  {media.isVideo ? (
                    <video
                      src={media.url}
                      className="w-full h-24 object-cover"
                      muted
                      loop
                      playsInline
                    />
                  ) : (
                    <img src={media.url} alt="Thumbnail" className="w-full h-24 object-cover" />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Description and Details in Two Columns */}
          <div className="grid gap-8 lg:grid-cols-2 mt-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">About this item</h2>
              <p className="text-lg text-gray-700 whitespace-pre-wrap leading-relaxed">
                {feud.description || "No description provided."}
              </p>
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">Details</h3>
              <div className="space-y-3">
                <div className="flex justify-between py-2 border-b border-gray-200">
                  <span className="text-sm font-medium text-gray-500">Status</span>
                  <span className="text-sm font-semibold text-gray-900">{feud.status || "unknown"}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-200">
                  <span className="text-sm font-medium text-gray-500">Ends</span>
                  <span className="text-sm font-semibold text-gray-900">{formatDateTime(feud.end_time)}</span>
                </div>
              </div>
              
              {Array.isArray(feud.item_specifics) && feud.item_specifics.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Item specifics</h3>
                  <dl className="space-y-2">
                    {feud.item_specifics.map((item, idx) => (
                      <div key={item.id || idx} className="flex justify-between py-2 border-b border-gray-100">
                        <dt className="text-sm font-medium text-gray-500">{item.label || "Label"}</dt>
                        <dd className="text-sm font-semibold text-gray-900">{item.value || "--"}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
