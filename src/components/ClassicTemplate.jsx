import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import SpinningText from "./SpinningText";

// Classic Template - Current default balanced gallery layout
export default function ClassicTemplate({
  feud,
  sellerProfile,
  mediaItems,
  activeMediaIndex,
  setActiveMediaIndex,
  formatDateTime,
  canConfirm,
  onPlayNow,
  canPlayGame,
}) {
  const playCtaLabel = canPlayGame ? "Open Game" : "Play Now";
  return (
    <div className="mt-6 space-y-10">
      {/* Item listing */}
      <section className="p-6 bg-white rounded-2xl shadow-sm w-full h-full">
        <div className="flex flex-col gap-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <div className="h-14 w-14 overflow-hidden rounded-full border border-gray-200 bg-gray-100">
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
                  <div className="text-sm font-semibold text-gray-700">{sellerProfile.username}</div>
                )}
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">{feud.title}</h1>
              <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                <span>Status: {feud.status || "unknown"}</span>
                <span>Start: {formatDateTime(feud.start_time)}</span>
                <span>End: {formatDateTime(feud.end_time)}</span>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <SpinningText
                className="h-16 w-16 text-orange-500"
                fontSize={0.85}
                radius={4.5}
                duration={12}
              >
                BEST SCORE WINS IT!
              </SpinningText>
              <div className="flex flex-col items-end gap-2">
                {onPlayNow && (
                  <button
                    type="button"
                    onClick={onPlayNow}
                    className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-orange-600 transition"
                  >
                    {playCtaLabel}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                {canConfirm && (
                  <Link
                    to={`/feud/${feud.id}/confirm`}
                    className="inline-flex items-center rounded-lg border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                  >
                    Confirm receipt
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-4">
              {mediaItems.length > 0 ? (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:gap-4">
                    <div className="relative w-full md:flex-1 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm aspect-[4/3] md:aspect-auto">
                      {mediaItems[activeMediaIndex]?.isVideo ? (
                        <video
                          key={mediaItems[activeMediaIndex].key}
                          src={mediaItems[activeMediaIndex].url}
                          className="w-full h-full object-contain max-h-[28rem]"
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
                          className="w-full h-full object-contain max-h-[28rem]"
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
                            className="absolute left-3 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition"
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
                            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition"
                            aria-label="Next media"
                          >
                            <ChevronRight size={20} />
                          </button>
                        </>
                      )}
                    </div>

                    {mediaItems.length > 1 && (
                      <div className="flex w-full gap-3 overflow-x-auto pb-1 md:w-24 md:flex-col md:gap-3 md:overflow-visible">
                        {mediaItems.map((media, idx) => (
                          <button
                            type="button"
                            key={media.key || idx}
                            onClick={() => setActiveMediaIndex(idx)}
                            className={`relative overflow-hidden rounded-xl border transition aspect-[3/4] min-w-[88px] md:min-w-0 ${
                              idx === activeMediaIndex
                                ? "border-orange-400 ring-2 ring-orange-200"
                                : "border-gray-200 hover:border-orange-300"
                            }`}
                          >
                            {media.isVideo ? (
                              <video
                                src={media.url}
                                className="h-full w-full object-cover"
                                muted
                                loop
                                playsInline
                              />
                            ) : (
                              <img src={media.url} alt="Thumbnail" className="h-full w-full object-cover" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-60 rounded-xl border border-dashed border-gray-300 flex items-center justify-center text-sm text-gray-500">
                  No media uploaded yet.
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">{feud.title}</h2>
                <p className="mt-3 text-gray-700 whitespace-pre-wrap leading-relaxed">
                  {feud.description || "No description provided."}
                </p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <div>
                    <div className="text-xs uppercase tracking-wide text-gray-500">Status</div>
                    <div className="text-sm font-semibold text-gray-900">{feud.status || "unknown"}</div>
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wide text-gray-500">Ends</div>
                    <div className="text-sm font-semibold text-gray-900">{formatDateTime(feud.end_time)}</div>
                  </div>
                </div>
                <div className="mt-8" />
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">Item specifics</h3>
                {Array.isArray(feud.item_specifics) && feud.item_specifics.length > 0 ? (
                  <dl className="grid gap-2 sm:grid-cols-2">
                    {feud.item_specifics.map((item, idx) => (
                      <div key={item.id || idx}>
                        <dt className="text-xs uppercase tracking-wide text-gray-500">{item.label || "Label"}</dt>
                        <dd className="text-sm font-medium text-gray-900">{item.value || "--"}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="text-sm text-gray-500">No item specifics provided.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
