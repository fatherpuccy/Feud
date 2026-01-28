import { memo, useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  AnimatePresence,
  motion,
  useAnimation,
  useMotionValue,
  useTransform,
} from "framer-motion";

export const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const IS_SERVER = typeof window === "undefined";

export function useMediaQuery(
  query,
  { defaultValue = false, initializeWithValue = true } = {}
) {
  const getMatches = (value) => {
    if (IS_SERVER) return defaultValue;
    return window.matchMedia(value).matches;
  };

  const [matches, setMatches] = useState(() => {
    if (initializeWithValue) return getMatches(query);
    return defaultValue;
  });

  const handleChange = () => {
    setMatches(getMatches(query));
  };

  useIsomorphicLayoutEffect(() => {
    const matchMedia = window.matchMedia(query);
    handleChange();
    matchMedia.addEventListener("change", handleChange);
    return () => matchMedia.removeEventListener("change", handleChange);
  }, [query]);

  return matches;
}

const duration = 0.15;
const transition = { duration, ease: [0.32, 0.72, 0, 1], filter: "blur(4px)" };
const transitionOverlay = { duration: 0.5, ease: [0.32, 0.72, 0, 1] };

const Carousel = memo(function Carousel({ handleClick, controls, items, isCarouselActive }) {
  const isScreenSizeSm = useMediaQuery("(max-width: 640px)");
  const cylinderWidth = isScreenSizeSm ? 1100 : 1800;
  const faceCount = items.length || 1;
  const faceWidth = cylinderWidth / faceCount;
  const radius = cylinderWidth / (2 * Math.PI);
  const rotation = useMotionValue(0);
  const transform = useTransform(rotation, (value) => `rotate3d(0, 1, 0, ${value}deg)`);

  return (
    <div
      className="flex h-full items-center justify-center bg-mauve-dark-2"
      style={{
        perspective: "1000px",
        transformStyle: "preserve-3d",
        willChange: "transform",
      }}
    >
      <motion.div
        drag={isCarouselActive ? "x" : false}
        className="relative flex h-full origin-center cursor-grab justify-center active:cursor-grabbing"
        style={{
          transform,
          rotateY: rotation,
          width: cylinderWidth,
          transformStyle: "preserve-3d",
        }}
        onDrag={(_, info) =>
          isCarouselActive && rotation.set(rotation.get() + info.offset.x * 0.05)
        }
        onDragEnd={(_, info) =>
          isCarouselActive &&
          (async () => {
            try {
              await controls.start({
                rotateY: rotation.get() + info.velocity.x * 0.05,
                transition: {
                  type: "spring",
                  stiffness: 100,
                  damping: 30,
                  mass: 0.1,
                },
              });
            } catch (_) {
              // ignore start errors if component not yet mounted
            }
          })()
        }
        animate={controls}
      >
        {items.map((item, i) => (
          <motion.div
            key={`key-${item.url}-${i}`}
            className="absolute flex h-full origin-center items-center justify-center rounded-xl bg-mauve-dark-2 p-2"
            style={{
              width: `${faceWidth}px`,
              transform: `rotateY(${i * (360 / faceCount)}deg) translateZ(${radius}px)`,
            }}
            onClick={() => handleClick(item, i)}
          >
            {item.isVideo ? (
              <motion.video
                src={item.url}
                layoutId={`media-${item.url}`}
                className="pointer-events-none w-full rounded-xl object-contain aspect-square bg-white/5"
                muted
                loop
                playsInline
                initial={{ filter: "blur(4px)" }}
                layout="position"
                animate={{ filter: "blur(0px)" }}
                transition={transition}
              />
            ) : (
              <motion.img
                src={item.url}
                alt={`carousel_${i}`}
                layoutId={`media-${item.url}`}
                className="pointer-events-none w-full rounded-xl object-contain aspect-square bg-white/5"
                initial={{ filter: "blur(4px)" }}
                layout="position"
                animate={{ filter: "blur(0px)" }}
                transition={transition}
              />
            )}
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
});

function ThreeDPhotoCarousel({ items = [], className = "" }) {
  const [activeItem, setActiveItem] = useState(null);
  const [isCarouselActive, setIsCarouselActive] = useState(true);
  const controls = useAnimation();
  const cards = useMemo(
    () => items.filter((item) => item && item.url),
    [items]
  );

  const handleClick = (item) => {
    setActiveItem(item);
    setIsCarouselActive(false);
    controls.stop();
  };

  const handleClose = () => {
    setActiveItem(null);
    setIsCarouselActive(true);
  };

  if (!cards.length) return null;

  return (
    <motion.div layout className={`relative ${className}`}>
      <AnimatePresence mode="sync">
        {activeItem && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            layoutId={`media-container-${activeItem.url}`}
            layout="position"
            onClick={handleClose}
            className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4 sm:p-8"
            style={{ willChange: "opacity" }}
            transition={transitionOverlay}
          >
            {activeItem.isVideo ? (
              <motion.video
                layoutId={`media-${activeItem.url}`}
                src={activeItem.url}
                className="max-w-full max-h-full rounded-2xl shadow-lg"
                autoPlay
                controls
                playsInline
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{
                  delay: 0.2,
                  duration: 0.5,
                  ease: [0.25, 0.1, 0.25, 1],
                }}
                style={{ willChange: "transform" }}
              />
            ) : (
              <motion.img
                layoutId={`media-${activeItem.url}`}
                src={activeItem.url}
                className="max-w-full max-h-full rounded-2xl shadow-lg"
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{
                  delay: 0.2,
                  duration: 0.5,
                  ease: [0.25, 0.1, 0.25, 1],
                }}
                style={{ willChange: "transform" }}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="relative h-[380px] sm:h-[460px] lg:h-[500px] w-full overflow-hidden">
        <Carousel
          handleClick={handleClick}
          controls={controls}
          items={cards}
          isCarouselActive={isCarouselActive}
        />
      </div>
    </motion.div>
  );
}

export { ThreeDPhotoCarousel };

export default ThreeDPhotoCarousel;
