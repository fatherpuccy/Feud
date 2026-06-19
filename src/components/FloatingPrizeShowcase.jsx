import { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

// Real prize photos (already used elsewhere in the app — no new external source).
// Each card carries a `z` depth so it parallaxes under the container's 3D tilt,
// plus a base `rotate` and an idle float for a lively, premium feel.
const CARDS = [
  {
    src: "/images/prizes/vision-pro.jpg",
    alt: "Apple Vision Pro prize",
    style: { left: "0%", top: "4%", width: 168, height: 128 },
    z: -60,
    rotate: -8,
    float: 5.5,
  },
  {
    src: "/images/prizes/airpods-max.jpg",
    alt: "AirPods Max prize",
    style: { left: "53%", top: "0%", width: 148, height: 168 },
    z: 20,
    rotate: 7,
    float: 6.5,
  },
  {
    src: "/images/prizes/ps5.jpg",
    alt: "PlayStation 5 prize",
    style: { left: "28%", top: "30%", width: 150, height: 178 },
    z: 80,
    rotate: -3,
    float: 4.5,
  },
  {
    src: "/images/prizes/goyard-bag.jpg",
    alt: "Goyard bag prize",
    style: { left: "0%", top: "52%", width: 150, height: 162 },
    z: 0,
    rotate: 5,
    float: 7,
  },
  {
    src: "/images/prizes/prize-w2.jpg",
    alt: "Prize item",
    style: { left: "54%", top: "50%", width: 166, height: 132 },
    z: 40,
    rotate: 8,
    float: 6,
  },
];

const SPRING = { stiffness: 120, damping: 18, mass: 0.6 };

export default function FloatingPrizeShowcase() {
  const ref = useRef(null);
  const px = useMotionValue(0); // -0.5 .. 0.5
  const py = useMotionValue(0);

  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [12, -12]), SPRING);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-16, 16]), SPRING);

  const handleMove = (e) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    px.set((e.clientX - rect.left) / rect.width - 0.5);
    py.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative h-full min-h-[380px] w-full select-none"
      style={{ perspective: 1100 }}
      aria-hidden="true"
    >
      {/* Soft ambient glow behind the cards */}
      <div className="pointer-events-none absolute inset-6 rounded-[2rem] bg-[radial-gradient(circle_at_50%_40%,rgba(249,115,22,0.18),transparent_70%)] blur-xl" />

      <motion.div
        className="absolute inset-0"
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
      >
        {CARDS.map((card) => (
          <motion.div
            key={card.alt}
            className="absolute overflow-hidden rounded-2xl border border-white/60 bg-white shadow-[0_18px_40px_-12px_rgba(0,0,0,0.35)] ring-1 ring-black/5"
            style={{
              ...card.style,
              z: card.z,
              rotate: card.rotate,
              transformStyle: "preserve-3d",
            }}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1, y: [0, -10, 0] }}
            transition={{
              opacity: { duration: 0.5 },
              scale: { duration: 0.5 },
              y: { duration: card.float, repeat: Infinity, ease: "easeInOut" },
            }}
          >
            <img
              src={card.src}
              alt={card.alt}
              loading="lazy"
              className="h-full w-full object-cover"
              draggable="false"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/15 to-transparent" />
            {card.badge && (
              <span className="absolute left-2 top-2 rounded-full bg-orange-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-md">
                {card.badge}
              </span>
            )}
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
