import { ChevronLeft, ChevronRight } from "lucide-react";
import SpinningText from "./SpinningText";

// Minimal Template - Text-forward, clean and sophisticated
export default function MinimalTemplate({
  feud,
  sellerProfile,
  mediaItems,
  activeMediaIndex,
  setActiveMediaIndex,
  formatDateTime,
  canConfirm,
}) {
  return (
    <div className="mt-6 space-y-12">
      <section className="max-w-4xl mx-auto px-6">
        {/* Seller and Title - Clean, centered */}
        <div className="flex flex-col items-center text-center gap-6 mb-12">
          <div className="h-20 w-20 overflow-hidden rounded-full border border-gray-300 bg-gray-100">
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
          {sellerProfile.username && (
            <div className="text-xs uppercase tracking-widest text-gray-500">{sellerProfile.username}</div>
          )}
          <h1 className="text-5xl sm:text-6xl font-light text-gray-900 tracking-tight">{feud.title}</h1>
          <div className="flex gap-6 text-xs uppercase tracking-wider text-gray-400">
            <span>{feud.status || "unknown"}</span>
            <span>•</span>
            <span>Ends {formatDateTime(feud.end_time)}</span>
          </div>
        </div>

        {/* Description First - Text Forward */}
        <div className="prose prose-lg max-w-2xl mx-auto mb-12">
          <p className="text-gray-600 leading-relaxed text-center font-light">
            {feud.description || "No description provided."}
          </p>
        </div>

        {/* Compact Media Gallery */}
        {mediaItems.length > 0 ? (
          <div className="space-y-4 mb-12">
            <div className="relative overflow-hidden rounded-lg">
              {mediaItems[activeMediaIndex]?.isVideo ? (
                <video
                  key={mediaItems[activeMediaIndex].key}
                  src={mediaItems[activeMediaIndex].url}
                  className="w-full h-[400px] object-cover"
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
                  className="w-full h-[400px] object-cover"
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
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-white text-gray-900 p-2 rounded-full transition shadow-md"
                    aria-label="Previous media"
                  >
                    <ChevronLeft size={20} />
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-white text-gray-900 p-2 rounded-full transition shadow-md"
                    aria-label="Next media"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>
            {mediaItems.length > 1 && (
              <div className="flex gap-2 justify-center">
                {mediaItems.map((media, idx) => (
                  <button
                    type="button"
                    key={media.key || idx}
                    onClick={() => setActiveMediaIndex(idx)}
                    className={`h-1.5 transition-all ${
                      idx === activeMediaIndex
                        ? "w-8 bg-gray-900"
                        : "w-1.5 bg-gray-300 hover:bg-gray-400"
                    } rounded-full`}
                    aria-label={`View image ${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="h-[400px] rounded-lg border border-dashed border-gray-200 flex items-center justify-center text-sm text-gray-400">
            No media uploaded yet.
          </div>
        )}

        {/* Item Specifics - Simple Table */}
        {Array.isArray(feud.item_specifics) && feud.item_specifics.length > 0 && (
          <div className="mt-12 max-w-xl mx-auto">
            <h3 className="text-xs uppercase tracking-widest text-gray-400 mb-6 text-center">Specifications</h3>
            <dl className="divide-y divide-gray-100">
              {feud.item_specifics.map((item, idx) => (
                <div key={item.id || idx} className="flex justify-between py-4">
                  <dt className="text-sm text-gray-500 font-light">{item.label || "Label"}</dt>
                  <dd className="text-sm text-gray-900 font-normal">{item.value || "--"}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </section>
    </div>
  );
}
