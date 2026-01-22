import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "../../lib/utils";

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function HorizontalImageStack({ items = [], className = "" }) {
  const cards = useMemo(
    () => items.filter((item) => item && item.url),
    [items]
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomItem, setZoomItem] = useState(null);

  if (!cards.length) return null;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + cards.length) % cards.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % cards.length);
  };

  const handleDragEnd = (_, info) => {
    const threshold = 60;
    if (info.offset.x > threshold) {
      handlePrev();
    } else if (info.offset.x < -threshold) {
      handleNext();
    }
  };

  return (
    <div className={cn("relative w-full", className)}>
      <div className="relative h-[360px] sm:h-[460px] lg:h-[560px]">
        <motion.div
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          onDragEnd={handleDragEnd}
          className="absolute inset-0 flex items-center justify-center cursor-grab active:cursor-grabbing"
        >
          {cards.map((item, index) => {
            const offset = index - activeIndex;
            const wrappedOffset =
              Math.abs(offset) > cards.length / 2
                ? offset > 0
                  ? offset - cards.length
                  : offset + cards.length
                : offset;
            const clampedOffset = clamp(wrappedOffset, -2, 2);
            const isVisible = Math.abs(clampedOffset) <= 2;
            if (!isVisible) return null;

            const translateX = clampedOffset * 240;
            const scale = 1 - Math.abs(clampedOffset) * 0.07;
            const opacity = 1 - Math.abs(clampedOffset) * 0.15;
            const zIndex = 20 - Math.abs(clampedOffset);

            return (
              <motion.button
                type="button"
                key={item.key || item.url || index}
                onClick={() => {
                  setActiveIndex(index);
                  if (index === activeIndex) setZoomItem(item);
                }}
                className="absolute"
                style={{ zIndex }}
                animate={{
                  x: translateX,
                  scale,
                  opacity,
                }}
                transition={{
                  type: "spring",
                  stiffness: 220,
                  damping: 30,
                }}
              >
                <div className="w-72 sm:w-80 lg:w-[26rem] h-72 sm:h-80 lg:h-[26rem] overflow-hidden flex items-center justify-center">
                  {item.isVideo ? (
                    <video
                      src={item.url}
                      className="w-full h-full object-contain"
                      muted
                      loop
                      playsInline
                    />
                  ) : (
                    <img
                      src={item.url}
                      alt="Feud media"
                      className="w-full h-full object-contain"
                    />
                  )}
                </div>
              </motion.button>
            );
          })}
        </motion.div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-3">
        <div className="text-sm text-gray-600">
          {String(activeIndex + 1).padStart(2, "0")} / {String(cards.length).padStart(2, "0")}
        </div>
        <div className="flex items-center gap-2">
          {cards.map((_, index) => (
            <span
              key={`dot-${index}`}
              className={cn(
                "h-2 w-2 rounded-full",
                index === activeIndex ? "bg-gray-800" : "bg-gray-300"
              )}
            />
          ))}
        </div>
      </div>
      <AnimatePresence>
        {zoomItem && (
          <motion.div
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomItem(null)}
          >
            <motion.div
              className="max-w-[95vw] max-h-[90vh]"
              initial={{ scale: 0.96 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
              onClick={(event) => event.stopPropagation()}
            >
              {zoomItem.isVideo ? (
                <video
                  src={zoomItem.url}
                  className="max-w-[95vw] max-h-[90vh] object-contain"
                  autoPlay
                  controls
                  playsInline
                />
              ) : (
                <img
                  src={zoomItem.url}
                  alt="Feud media"
                  className="max-w-[95vw] max-h-[90vh] object-contain"
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export { HorizontalImageStack };
export default HorizontalImageStack;
