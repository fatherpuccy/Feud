import { useEffect, useMemo, useState, useRef, useCallback, memo } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useAnimation } from "framer-motion";
import { ArrowUpRight, DollarSign } from "lucide-react";
import { gameLibraryGetById } from "../api/feudMarketplaceService";
import resolveImageUrl from "../lib/resolveImageUrl";
import { Footer } from "../components/ui/footer";
import { Button } from "../components/ui/button";
import { cn } from "../lib/utils";

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

const ButtonColorful = ({ className, label = "Explore Components", ...props }) => (
  <Button
    className={cn(
      "relative h-10 px-4 overflow-hidden",
      "bg-zinc-900 dark:bg-zinc-100",
      "transition-all duration-200",
      "group",
      className
    )}
    {...props}
  >
    <span
      className={cn(
        "absolute inset-0",
        "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500",
        "opacity-40 group-hover:opacity-80",
        "blur transition-opacity duration-500"
      )}
    />
    <span className="relative flex items-center justify-center gap-2">
      <span className="text-white dark:text-zinc-900">{label}</span>
      <ArrowUpRight className="w-3.5 h-3.5 text-white/90 dark:text-zinc-900/90" />
    </span>
  </Button>
);

const resolveVideoUrl = (video) => {
  if (!video) return null;
  if (typeof video === "string") return resolveImageUrl(video);
  return resolveImageUrl(video?.url || video?.path || video?.src);
};

const AuroraBackground = ({ isDarkMode }) => {
  const lightGradient = `
    radial-gradient(ellipse 85% 65% at 8% 8%, rgba(175, 109, 255, 0.42), transparent 60%),
    radial-gradient(ellipse 75% 60% at 75% 35%, rgba(255, 235, 170, 0.55), transparent 62%),
    radial-gradient(ellipse 70% 60% at 15% 80%, rgba(255, 100, 180, 0.40), transparent 62%),
    radial-gradient(ellipse 70% 60% at 92% 92%, rgba(120, 190, 255, 0.45), transparent 62%),
    linear-gradient(180deg, #f7eaff 0%, #fde2ea 100%)
  `;

  const darkGradient = `
    radial-gradient(ellipse 85% 65% at 8% 8%, rgba(100, 60, 180, 0.35), transparent 60%),
    radial-gradient(ellipse 75% 60% at 75% 35%, rgba(200, 150, 80, 0.30), transparent 62%),
    radial-gradient(ellipse 70% 60% at 15% 80%, rgba(200, 60, 120, 0.28), transparent 62%),
    radial-gradient(ellipse 70% 60% at 92% 92%, rgba(80, 140, 200, 0.32), transparent 62%),
    linear-gradient(180deg, #1a1a2e 0%, #16213e 100%)
  `;

  return (
    <div
      className="absolute inset-0 z-0"
      style={{
        background: isDarkMode ? darkGradient : lightGradient,
      }}
    />
  );
};

const sampleProducts = [
  {
    id: 1,
    name: "Rayban Sunglasses",
    profit: "$14,500.00",
    players: 3420,
    image:
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 2,
    name: "Airpods Pro",
    profit: "$12,300.00",
    players: 2850,
    image:
      "https://images.unsplash.com/photo-1656068566049-67e3c04fd4ce?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 3,
    name: "Acrylic Handmade Bracelet",
    profit: "$18,750.00",
    players: 3680,
    image:
      "https://images.unsplash.com/photo-1689397136362-dce64e557fcc?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 4,
    name: "JBL Bluetooth Speaker",
    profit: "$11,420.00",
    players: 2760,
    image:
      "https://images.unsplash.com/photo-1588131153911-a4ea5189fe19?q=80&w=1762&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 5,
    name: "Andoor Essential Backpack",
    profit: "$16,980.00",
    players: 3125,
    image:
      "https://images.unsplash.com/photo-1546938576-6e6a64f317cc?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 6,
    name: "Automatic Soap Dispenser",
    profit: "$10,860.00",
    players: 2410,
    image:
      "https://images.unsplash.com/photo-1605034313761-73ea4a0cfbf3?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 7,
    name: "Foot Massage Roller",
    profit: "$10,230.00",
    players: 2590,
    image:
      "https://images.unsplash.com/photo-1672330427989-7676be4a34bc?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 8,
    name: "Collapsible Water Bottle",
    profit: "$12,940.00",
    players: 2940,
    image:
      "https://images.unsplash.com/photo-1588959570984-9f1e0e9a91a6?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 9,
    name: "Multi-Angle Phone Stand",
    profit: "$10,480.00",
    players: 2280,
    image:
      "https://images.unsplash.com/photo-1738721796968-bc0c4a55960d?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 10,
    name: "Wireless Charging Pad",
    profit: "$14,210.00",
    players: 2710,
    image:
      "https://images.unsplash.com/photo-1562157705-52df57a5883b?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 11,
    name: "Kids LED Night Light",
    profit: "$11,760.00",
    players: 2360,
    image:
      "https://images.unsplash.com/photo-1598032895397-b9472444bf93?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 12,
    name: "Portable Blender Bottle",
    profit: "$19,300.00",
    players: 3530,
    image:
      "https://images.unsplash.com/photo-1691256676359-20e5c6d4bc92?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 13,
    name: "Car Scratch Remover Pen",
    profit: "$10,120.00",
    players: 2140,
    image:
      "https://images.unsplash.com/photo-1729146768776-8356708e907d?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 14,
    name: "Stretch Lid Set (6pcs)",
    profit: "$12,670.00",
    players: 2480,
    image:
      "https://images.unsplash.com/photo-1598443053960-0e8608b282fd?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 15,
    name: "Pet Water Dispenser",
    profit: "$13,890.00",
    players: 2890,
    image:
      "https://images.unsplash.com/photo-1570841398833-43e352b440ca?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 16,
    name: "Magnetic Lashes Kit",
    profit: "$10,540.00",
    players: 2230,
    image:
      "https://images.unsplash.com/photo-1664216294573-b28282de564b?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 17,
    name: "Silicone Sink Organizer",
    profit: "$11,150.00",
    players: 2350,
    image:
      "https://images.unsplash.com/photo-1489423561257-34e31d8836b2?q=80&w=1801&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 18,
    name: "Electric Lint Remover",
    profit: "$10,780.00",
    players: 2190,
    image:
      "https://images.unsplash.com/photo-1561808843-7adeb9606939?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 19,
    name: "Foldable Laptop Stand",
    profit: "$15,600.00",
    players: 3010,
    image:
      "https://images.unsplash.com/photo-1622818425825-1dcdb3a39c30?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    id: 20,
    name: "Reusable Food Storage Bags",
    profit: "$10,920.00",
    players: 2460,
    image:
      "https://images.unsplash.com/photo-1580130281320-0ef0754f2bf7?q=80&w=1760&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
];

const keyProducts = sampleProducts.slice(0, 5);
const backgroundProducts = sampleProducts.slice(5);

function getRandomEdgePoint(containerSize, edge) {
  const margin = 100;
  switch (edge) {
    case "top":
      return { x: Math.random() * containerSize.width, y: -margin };
    case "bottom":
      return { x: Math.random() * containerSize.width, y: containerSize.height + margin };
    case "left":
      return { x: -margin, y: Math.random() * containerSize.height };
    case "right":
    default:
      return { x: containerSize.width + margin, y: Math.random() * containerSize.height };
  }
}

function createCurvedPath(start, end, containerSize) {
  const curveVariation = 30 + Math.random() * 60;
  const midX = (start.x + end.x) / 2 + (Math.random() - 0.5) * curveVariation;
  const midY = (start.y + end.y) / 2 + (Math.random() - 0.5) * curveVariation;

  return [start, { x: midX, y: midY }, end];
}

function AnimatedProduct({ product, isKeyProduct = false, containerSize, onReachCenter, onComplete }) {
  const controls = useAnimation();
  const waitForFrame = useCallback(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => resolve());
      }),
    []
  );

  useEffect(() => {
    if (!containerSize?.width || !containerSize?.height) return undefined;
    let cancelled = false;
    let mounted = true;

    const animateProduct = async () => {
      await waitForFrame();
      if (cancelled || !mounted) return;

      if (isKeyProduct) {
        const edges = ["top", "bottom", "left", "right"];
        const entryEdge = edges[Math.floor(Math.random() * edges.length)];

        const startPoint = getRandomEdgePoint(containerSize, entryEdge);
        const centerPoint = { x: containerSize.width / 2 - 40, y: containerSize.height / 2 - 40 };

        await controls.set({
          x: startPoint.x,
          y: startPoint.y,
          scale: 0.7,
          filter: "blur(4px)",
          opacity: 0.8,
        });
        if (cancelled || !mounted) return;

        await controls.start({
          x: centerPoint.x,
          y: centerPoint.y,
          scale: 1.8,
          filter: "blur(0px)",
          opacity: 1,
          transition: {
            duration: 3 + Math.random() * 2,
            ease: "easeInOut",
            type: "tween",
          },
        });
        if (cancelled || !mounted) return;

        onReachCenter?.({
          name: product.name,
          profit: product.profit,
          players: product.players,
        });

        await new Promise((resolve) => setTimeout(resolve, 3000));
        if (cancelled || !mounted) return;

        const exitEdges = ["top", "bottom", "left", "right"];
        const randomExitEdge = exitEdges[Math.floor(Math.random() * exitEdges.length)];
        const randomExitPoint = getRandomEdgePoint(containerSize, randomExitEdge);

        await controls.start({
          x: randomExitPoint.x,
          y: randomExitPoint.y,
          scale: 0.7,
          filter: "blur(4px)",
          opacity: 0.5,
          transition: {
            duration: 2.5 + Math.random() * 1,
            ease: "easeInOut",
            type: "tween",
          },
        });
      } else {
        const animateLoop = async () => {
          while (!cancelled) {
            const edges = ["top", "bottom", "left", "right"];
            const entryEdge = edges[Math.floor(Math.random() * edges.length)];
            const exitEdge = edges[Math.floor(Math.random() * edges.length)];

            const startPoint = getRandomEdgePoint(containerSize, entryEdge);
            const endPoint = getRandomEdgePoint(containerSize, exitEdge);
            const path = createCurvedPath(startPoint, endPoint, containerSize);

            await controls.set({
              x: startPoint.x,
              y: startPoint.y,
              scale: 0.5 + Math.random() * 0.4,
              filter: "blur(2px)",
              opacity: 0.6 + Math.random() * 0.4,
            });
            if (cancelled || !mounted) return;

            for (let i = 1; i < path.length; i++) {
              await controls.start({
                x: path[i].x,
                y: path[i].y,
                transition: {
                  duration: 2 + Math.random() * 2,
                  ease: "linear",
                  type: "tween",
                },
              });
              if (cancelled || !mounted) return;
            }

            await new Promise((resolve) => setTimeout(resolve, 100));
          }
        };

        await animateLoop();
      }

      if (isKeyProduct && !cancelled) {
        onComplete?.();
      }
    };

    animateProduct();

    return () => {
      cancelled = true;
      mounted = false;
      controls.stop();
    };
  }, [containerSize, controls, isKeyProduct, onComplete, onReachCenter, product, waitForFrame]);

  return (
    <motion.div
      className="absolute w-16 h-16 md:w-20 md:h-20"
      animate={controls}
      initial={{
        scale: 0.5 + Math.random() * 0.4,
        filter: "blur(2px)",
        opacity: 0.6 + Math.random() * 0.4,
      }}
      style={{ willChange: "transform, opacity, filter" }}
    >
      <div className="relative w-full h-full rounded-lg overflow-hidden border border-neutral-200/60 shadow-lg dark:border-neutral-700/60">
        <img
          src={product.image}
          alt={product.name}
          className="absolute inset-0 h-full w-full object-cover"
          loading={isKeyProduct ? "eager" : "lazy"}
        />
        <div className="absolute inset-0 bg-black/20" />
      </div>
    </motion.div>
  );
}

function PlayerBadge({ value, className }) {
  const formatted = typeof value === "number" ? value.toLocaleString() : value ?? "—";

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center dark:bg-emerald-900/40 dark:text-emerald-200">
        {formatted}
      </div>
      <div>
        <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Players</div>
        <div className="text-sm font-bold text-green-600 dark:text-green-400">{formatted}</div>
      </div>
    </div>
  );
}

const MetadataDisplay = memo(function MetadataDisplay({ metadata }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
      style={{ willChange: "transform, opacity" }}
    >
      <div className="relative w-20 h-20 md:w-24 md:h-24">
        <motion.div
          initial={{ opacity: 0, scale: 0.5, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.3 }}
          className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-full bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border border-gray-200/30 dark:border-gray-700/30 rounded-lg p-3 shadow-lg min-w-[200px] max-w-[260px]"
        >
          <div className="text-sm font-semibold text-gray-900 dark:text-white text-center leading-tight">
            {metadata.name}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.5, x: -12, y: 8 }}
          animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
          transition={{ delay: 0.15, duration: 0.3 }}
          className="absolute left-0 bottom-0 transform -translate-x-full translate-y-1/2 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border border-gray-200/30 dark:border-gray-700/30 rounded-lg p-2.5 shadow-lg"
        >
          <PlayerBadge value={metadata.players} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.5, x: 12, y: 8 }}
          animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
          transition={{ delay: 0.2, duration: 0.3 }}
          className="absolute right-0 bottom-0 transform translate-x-full translate-y-1/2 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border border-gray-200/30 dark:border-gray-700/30 rounded-lg p-2.5 shadow-lg"
        >
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
              <DollarSign className="w-3 h-3 text-white" />
            </div>
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Profit</div>
              <div className="text-sm font-bold text-gray-900 dark:text-white">{metadata.profit}</div>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
});

function AnimatedProductHero() {
  const containerRef = useRef(null);
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });
  const [currentMetadata, setCurrentMetadata] = useState(null);
  const [keyProductIndex, setKeyProductIndex] = useState(0);
  const [isKeyProductAnimating, setIsKeyProductAnimating] = useState(true);
  const [backgroundProductInstances] = useState(() =>
    Array.from({ length: 15 }, (_, index) => ({
      id: `bg-stable-${index}`,
      product: backgroundProducts[index % backgroundProducts.length],
    }))
  );
  const isDarkMode =
    typeof document !== "undefined" &&
    (document.documentElement.classList.contains("dark-mode") ||
      document.documentElement.classList.contains("dark"));
  const containerBackground = isDarkMode
    ? `
        radial-gradient(circle at 30% 20%, rgba(59, 130, 246, 0.12), transparent 55%),
        radial-gradient(circle at 70% 80%, rgba(251, 92, 34, 0.12), transparent 55%),
        linear-gradient(135deg, #0b0b0d, #11131a)
      `
    : `
        radial-gradient(circle at 30% 20%, rgba(59, 130, 246, 0.08), transparent 55%),
        radial-gradient(circle at 70% 80%, rgba(251, 92, 34, 0.08), transparent 55%),
        linear-gradient(135deg, #f9f5ed, #f6f1e7)
      `;
  const containerShadow = isDarkMode
    ? "inset 0 0 60px rgba(255,255,255,0.03), 0 30px 80px rgba(0,0,0,0.35)"
    : "inset 0 0 60px rgba(0,0,0,0.04), 0 30px 80px rgba(0,0,0,0.12)";

  useEffect(() => {
    let timeout = null;
    const updateSize = () => {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => {
        if (containerRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          setContainerSize({ width: rect.width, height: rect.height });
        }
      }, 100);
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => {
      window.removeEventListener("resize", updateSize);
      if (timeout) clearTimeout(timeout);
    };
  }, []);

  const handleKeyProductComplete = useCallback(() => {
    setIsKeyProductAnimating(false);
    setTimeout(() => {
      setKeyProductIndex((prev) => (prev + 1) % keyProducts.length);
      setIsKeyProductAnimating(true);
    }, 120);
  }, []);

  const handleProductReachCenter = useCallback((metadata) => {
    setCurrentMetadata(metadata);
    const timeout = setTimeout(() => {
      setCurrentMetadata(null);
    }, 3000);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <section className="relative min-h-screen flex items-center py-12 overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center min-h-[80vh]">
          <motion.div
            className="space-y-6 text-center lg:text-left order-2 lg:order-1"
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <motion.h1
              className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <span className="bg-gradient-to-r from-neutral-900 to-neutral-700 bg-clip-text text-transparent">
                List an item,
              </span>{" "}
              <span className="bg-gradient-to-r from-orange-600 to-orange-400 bg-clip-text text-transparent">
                Run a skill-based competition,
              </span>{" "}
              <span className="bg-gradient-to-r from-orange-600 to-orange-400 bg-clip-text text-transparent">
                Crown a winner
              </span>
            </motion.h1>

            <motion.p
              className="text-lg md:text-xl text-neutral-600 dark:text-neutral-300 max-w-2xl mx-auto lg:mx-0"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
            >
              FEUD is a skill-based selling platform for creators: list your item, choose a curated game, let players compete, and funds stay in escrow until your winner confirms delivery.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
            >
              <Link to="/login">
                <ButtonColorful label="Try It Free" className="text-lg h-auto px-8 py-3 font-semibold shadow-lg hover:shadow-xl" />
              </Link>
            </motion.div>
          </motion.div>

          <motion.div
            className="relative order-1 lg:order-2"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <div
              ref={containerRef}
              className="relative w-full h-96 md:h-[500px] lg:h-[600px] rounded-2xl overflow-hidden shadow-2xl"
              style={{
                background: containerBackground,
                boxShadow: containerShadow,
                willChange: "transform",
                transform: "translate3d(0, 0, 0)",
              }}
            >
              {backgroundProductInstances.map((item) => (
                <AnimatedProduct
                  key={item.id}
                  product={item.product}
                  isKeyProduct={false}
                  containerSize={containerSize}
                />
              ))}
              {isKeyProductAnimating && (
                <AnimatedProduct
                  key={`key-${keyProducts[keyProductIndex].id}-${keyProductIndex}`}
                  product={keyProducts[keyProductIndex]}
                  isKeyProduct
                  containerSize={containerSize}
                  onReachCenter={handleProductReachCenter}
                  onComplete={handleKeyProductComplete}
                />
              )}
              <AnimatePresence mode="wait">
                {currentMetadata && <MetadataDisplay metadata={currentMetadata} />}
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-t from-white/10 via-transparent to-white/10 pointer-events-none" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [mockGame, setMockGame] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadGame() {
      try {
        const game = await gameLibraryGetById(1);
        if (!cancelled) setMockGame(game || null);
      } catch (_) {
        if (!cancelled) setMockGame(null);
      }
    }
    loadGame();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const checkDark = () =>
      typeof document !== "undefined" &&
      (document.documentElement.classList.contains("dark-mode") ||
        document.documentElement.classList.contains("dark"));

    setIsDarkMode(checkDark());

    const observer =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => setIsDarkMode(checkDark()))
        : null;

    if (observer && typeof document !== "undefined") {
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    }

    return () => observer?.disconnect();
  }, []);

  const mockMedia = useMemo(
    () => [
      { type: "image", label: "Main", src: "/images/BIKE1.PNG" },
      { type: "image", label: "Side", src: "/images/BIKE2.PNG" },
      { type: "image", label: "Detail", src: "/images/BIKE3.PNG" },
      { type: "image", label: "Accessories", src: "/images/BIKE4.PNG" },
    ],
    []
  );
  const activeMedia = mockMedia[activeMediaIndex] ?? mockMedia[0];
  const previewVideoUrl = useMemo(
    () => resolveVideoUrl(mockGame?.preview_video),
    [mockGame?.preview_video]
  );

  return (
    <div className="relative overflow-hidden min-h-screen">
      <AuroraBackground isDarkMode={isDarkMode} />

      <div className="relative z-10">
        <AnimatedProductHero />

        <motion.section
          className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20"
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: false, amount: 0.2 }}
        >
          <motion.div
            className="rounded-3xl bg-white/80 p-6 shadow-xl backdrop-blur dark:bg-neutral-900/80"
            style={{ fontFamily: "'Inter', sans-serif" }}
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: false, amount: 0.2 }}
          >
            <div className="space-y-8">
              <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] items-stretch">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
                      <img src="/images/avatar.jpeg" alt="@trackvault" className="h-full w-full object-cover" />
                    </div>
                    <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">@fatherpuccy</div>
                  </div>
                  <div className="mt-4 flex gap-4">
                    <div className="w-20 space-y-3">
                      {mockMedia.map((item, index) => {
                        const isActive = index === activeMediaIndex;
                        return (
                          <button
                            key={`${item.type}-${item.label}-${index}`}
                            type="button"
                            onClick={() => setActiveMediaIndex(index)}
                            className={`h-16 w-20 overflow-hidden rounded-xl border transition ${
                              isActive
                                ? "border-orange-500 bg-orange-50 dark:bg-orange-500/20"
                                : "border-neutral-200 bg-neutral-100 hover:border-neutral-300 dark:border-neutral-700 dark:bg-neutral-800 dark:hover:border-neutral-500"
                            }`}
                          >
                            {item.src ? (
                              <img src={item.src} alt={item.label} className="h-full w-full object-cover" />
                            ) : (
                              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400">
                                {item.type === "video" ? "Video" : "Image"}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex-1 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800">
                      {activeMedia?.type === "video" && activeMedia?.src ? (
                        <video
                          src={activeMedia.src}
                          className="h-72 w-full object-cover"
                          autoPlay
                          loop
                          muted
                          playsInline
                        />
                      ) : activeMedia?.src ? (
                        <img src={activeMedia.src} alt={activeMedia.label} className="h-72 w-full object-cover" />
                      ) : (
                        <div className="h-72 bg-gradient-to-br from-neutral-200 via-neutral-300 to-neutral-100" />
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-14 flex flex-col">
                  <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100" style={{ fontFamily: "'Vollkorn', serif" }}>
                    Carbon Frame Electric Bike
                  </h2>
                  <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
                    Lightweight commuter e-bike with 80 mile range, hydraulic brakes, and a fast charger included.
                    This preview shows how a real Feud listing will appear for players.
                  </p>
                  <div className="mt-5">
                    <div className="text-xs uppercase tracking-[0.25em] text-neutral-500 dark:text-neutral-400">Item specifics</div>
                    <ul className="mt-3 grid gap-2 text-sm text-neutral-600 dark:text-neutral-300">
                      <li className="flex items-center justify-between border-b border-neutral-200 pb-2 dark:border-neutral-700">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">Condition</span>
                        <span>Excellent</span>
                      </li>
                      <li className="flex items-center justify-between border-b border-neutral-200 pb-2 dark:border-neutral-700">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">Range</span>
                        <span>Up to 80 miles</span>
                      </li>
                      <li className="flex items-center justify-between border-b border-neutral-200 pb-2 dark:border-neutral-700">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">Motor</span>
                        <span>750W hub</span>
                      </li>
                      <li className="flex items-center justify-between border-b border-neutral-200 pb-2 dark:border-neutral-700">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">Battery</span>
                        <span>48V 14Ah</span>
                      </li>
                      <li className="flex items-center justify-between">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">Delivery</span>
                        <span>Seller arranged</span>
                      </li>
                    </ul>
                  </div>
                  <div className="flex-1" />
                </div>
              </div>
            </div>

            <div className="pt-6">
              <div className="flex items-center gap-4">
                <div className="text-xs uppercase tracking-[0.25em] text-neutral-500 dark:text-neutral-400">Game</div>
                <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-700" />
              </div>
              <div className="mt-4 grid gap-4 lg:grid-cols-[220px_1fr] lg:items-start">
                <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-900 dark:border-neutral-700">
                  {previewVideoUrl ? (
                    <video
                      src={previewVideoUrl}
                      className="h-40 w-full object-cover"
                      autoPlay
                      loop
                      muted
                      playsInline
                    />
                  ) : (
                    <div className="flex h-40 items-center justify-center text-xs font-semibold uppercase tracking-[0.3em] text-neutral-200">
                      Video
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                    {mockGame?.title || "ASTRAY"}
                  </div>
                  {/* Game description directly under the title */}
                  {mockGame?.description ? (
                    <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
                      {mockGame.description}
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
                      A minimalist puzzle platformer with short, replayable levels.
                    </p>
                  )}
                  {/* Join button beneath description */}
                  <Link to="/login" className="mt-4 inline-block w-full">
                    <ButtonColorful
                      label="Join the Feud - $6"
                      className="w-full h-auto px-6 py-3 text-sm font-semibold shadow-md"
                    />
                  </Link>
                  <div className="mt-4 flex flex-wrap gap-4 text-sm text-neutral-600 dark:text-neutral-300">
                    <div className="flex items-center gap-2">
                      <span className="text-neutral-900 font-semibold dark:text-neutral-100">Levels</span>
                      <span>{mockGame?.levels_count ?? 12}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-neutral-900 font-semibold dark:text-neutral-100">Avg duration</span>
                      <span>{mockGame?.avg_duration_minutes ?? 8} min</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="text-sm text-neutral-600 dark:text-neutral-300">
              <span className="text-neutral-900 font-semibold dark:text-neutral-100">Number of players</span>
              <span className="ml-2">3000</span>
            </div>
          </motion.div>
        </motion.section>

      <motion.section
        className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16"
        style={{ fontFamily: "'Inter', sans-serif" }}
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: false, amount: 0.2 }}
      >
        <div className="flex items-center gap-4">
          <div className="text-xs uppercase tracking-[0.25em] text-neutral-500 dark:text-neutral-400">Referrals</div>
          <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-700" />
        </div>
          <div className="mt-6 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/10 dark:text-emerald-200">
                Free retry reward
              </div>
              <h2 className="text-3xl sm:text-4xl font-semibold text-neutral-900 dark:text-neutral-100" style={{ fontFamily: "'Vollkorn', serif" }}>
                Turn invites into real entry credit.
              </h2>
              <p className="mt-4 text-base sm:text-lg text-neutral-600 dark:text-neutral-300 leading-relaxed">
                Every member gets a personalized referral link. When someone joins through your link and completes their
                first paid entry, the system records a verified referral. Each successful referral grants a free retry so
                you can keep playing after paid attempts. You can follow each invite from click to signup, and your rewards
                unlock as soon as the entry is confirmed.
              </p>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Share your link",
                  text: "Send a unique URL from your dashboard or invite straight from a Feud page.",
                },
                {
                  step: "02",
                  title: "Friends compete",
                  text: "Referrals count once they verify their account and enter their first Feud.",
                },
                {
                  step: "03",
                  title: "Credits unlock",
                  text: "Successful referrals grant a free retry so players can keep pushing after paid attempts.",
                },
              ].map((item) => (
                <div key={item.step} className="rounded-xl sm:rounded-2xl border border-neutral-200 bg-neutral-50 p-3 sm:p-4 shadow-sm dark:border-neutral-700 dark:bg-neutral-900/60">
                  <div className="text-xs font-semibold tracking-[0.3em] text-neutral-500 dark:text-neutral-400">{item.step}</div>
                  <div className="mt-2 sm:mt-3 text-sm sm:text-base font-semibold text-neutral-900 dark:text-neutral-100">{item.title}</div>
                  <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-8 sm:mt-10 lg:mt-16 border-l border-neutral-300/70 pl-4 sm:pl-6 text-neutral-900 dark:border-neutral-700 dark:text-neutral-100">
            <div className="text-xs sm:text-sm uppercase tracking-[0.3em] text-neutral-500 dark:text-neutral-400">How it works</div>
            <ul className="mt-3 sm:mt-4 space-y-4 sm:space-y-5 lg:space-y-7 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300">
                <li className="flex gap-3">
                  <span className="mt-1 h-2 w-2 rounded-full bg-orange-400" />
                  <span>Track every referral in your dashboard with a live status timeline.</span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-1 h-2 w-2 rounded-full bg-emerald-400" />
                  <span>Rewards trigger after the first verified entry to keep the system fair.</span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-1 h-2 w-2 rounded-full bg-amber-400" />
                  <span>Each successful referral adds a free retry after paid attempts, usable any time before the creator-specified end date.</span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-1 h-2 w-2 rounded-full bg-orange-400" />
                  <span>FEUDs are live immediately upon creation, and players can compete anytime until the end date set by the Feud creator.</span>
                </li>
              </ul>
              <div className="mt-4 sm:mt-5 lg:mt-6 rounded-lg sm:rounded-xl border border-neutral-200 bg-white/80 p-3 sm:p-4 text-xs sm:text-sm text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-200">
                Share responsibly: referrals should be personal invites to players who will actually compete.
              </div>
          </div>
        </div>
      </motion.section>

      <motion.section
        className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16 lg:pb-20"
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: false, amount: 0.2 }}
        style={{ fontFamily: "'Inter', sans-serif" }}
      >
        <div className="flex items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div className="text-[0.65rem] sm:text-xs uppercase tracking-[0.25em] text-neutral-500 dark:text-neutral-400">Terms &amp; Conditions</div>
          <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-700" />
        </div>
        <div className="rounded-2xl sm:rounded-3xl bg-white/80 p-4 sm:p-6 lg:p-8 shadow-lg sm:shadow-xl backdrop-blur dark:bg-neutral-900/80">
          <div className="space-y-4 sm:space-y-5 lg:space-y-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <img src="/feud-logo.png" alt="FEUD" className="h-8 sm:h-10 lg:h-12 w-auto" />
              <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-neutral-900 dark:text-neutral-100">Platform Rules &amp; Guidelines</h3>
            </div>
            
            <div className="grid gap-3 sm:gap-4 md:gap-6 md:grid-cols-2">
              {[
                {
                  title: "Skill-based games only",
                  body: "All games on Feud are 100% skill-based. Every player starts with the same level and conditions—no pay-to-win, no stat advantages.",
                },
                {
                  title: "Win by best completion time",
                  body: "Each game is a race for the best completion time. The player with the fastest valid completion is declared the winner.",
                },
                {
                  title: "Seller shipping responsibility",
                  body: "Sellers are solely responsible for shipping the prize item to the winner, including any handling and delivery arrangements.",
                },
                {
                  title: "Funds held until receipt",
                  body: "All funds are held in escrow until the winner confirms receipt of the item. Payouts occur only after confirmation.",
                },
                {
                  title: "Cancellation and refunds",
                  body: "Feuds can be cancelled at any time. All players who purchased a game pass will receive a refund if a feud is cancelled.",
                },
                {
                  title: "Immediate start, seller-set end time",
                  body: "Feuds go live the moment they are created. Sellers choose the end time and can adjust it while the feud is active.",
                },
                {
                  title: "Editing active feuds",
                  body: "Active feuds allow edits to title, description, item specifics, images, videos, and the end time. There is no upcoming mode.",
                },
                {
                  title: "Cloning feuds",
                  body: "Cloning creates a new feud with the same information. It does not restore or revert a previous feud.",
                },
                {
                  title: "Prohibited items",
                  body: "Items must be legal and ethical. Sellers offering items such as pornography, human trafficking, organ trafficking, gambling, or food will be permanently banned without appeal.",
                },
                {
                  title: "Not gambling",
                  body: "Feud is a skill-based competition platform, not a gambling company.",
                },
                {
                  title: "Platform commission",
                  body: "A 6% commission is taken from all feuds to cover platform services and operations.",
                },
              ].map((section) => (
                <div key={section.title} className="space-y-1.5 sm:space-y-2 rounded-lg sm:rounded-xl border border-neutral-200 bg-neutral-50 p-3 sm:p-4 dark:border-neutral-700 dark:bg-neutral-900/60">
                  <div className="text-sm sm:text-base font-semibold text-neutral-900 dark:text-neutral-100">{section.title}</div>
                  <p className="text-xs sm:text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">{section.body}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 sm:mt-8 rounded-lg sm:rounded-xl border border-neutral-200 bg-red-50/50 p-4 sm:p-5 lg:p-6 dark:border-neutral-700 dark:bg-red-500/5">
              <p className="text-xs sm:text-sm font-semibold text-red-900 dark:text-red-200">
                All FEUD games are 100% skill-based; outcomes do not depend on randomness, chance, or gambling.
              </p>
              <p className="mt-2 sm:mt-3 text-xs sm:text-sm text-red-800 dark:text-red-300">
                FEUD maintains strict standards for acceptable content. Any listing that contains unlawful, abusive, hateful, sexually explicit, exploitative, or otherwise unethical material will be removed. Users who post such content may have their accounts suspended or permanently banned.
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      <motion.section
        className="relative mx-auto mt-4 sm:mt-6 max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24 lg:pb-32"
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: false, amount: 0.2 }}
      >
        <div className="mt-6 sm:mt-8 flex flex-col items-center text-center">
          <p className="mb-5 sm:mb-6 max-w-2xl text-lg sm:text-xl lg:text-2xl text-neutral-700 dark:text-neutral-200">
            Players, jump into amazing challenges. Sellers, put your best items on a Feud and let the competition begin !
          </p>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
            <Link to="/login">
              <ButtonColorful
                label="Get started"
                className="px-8 sm:px-12 lg:px-14 py-3 sm:py-4 lg:py-5 text-base sm:text-lg font-semibold shadow-lg sm:shadow-xl"
              />
            </Link>
          </motion.div>
        </div>
      </motion.section>


      <Footer
        logo={<img src="/favicon.ico" alt="Feud favicon" className="h-20 w-auto" />}
        brandName="FEUD"
        socialLinks={[]}
        mainLinks={[
          { href: "/dashboard", label: "Dashboard" },
        ]}
        legalLinks={[]}
        copyright={{
          text: "© 2026 FEUD",
          license: "All rights reserved",
        }}
      />
    </div>
    </div>
  );
}










