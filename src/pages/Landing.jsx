/* eslint-disable unicode-bom */
import { useEffect, useState, useRef, useCallback, memo } from "react";
import { Link } from "react-router-dom";
// Landing page hero and sections
import { AnimatePresence, motion, useAnimation } from "framer-motion";
import {
  ArrowUpRight,
  DollarSign,
  Trophy,
  ShieldCheck,
  Plus,
  Minus,
  Cpu,
  Lock,
  Sparkles,
  PlusCircle,
  User,
  Mail,
  Info,
  LogOut,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/ui/accordion";
import { Footer } from "../components/ui/footer";
import { Button } from "../components/ui/button";
import { cn } from "../lib/utils";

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
  const mountedRef = useRef(false);
  const waitForFrame = useCallback(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => resolve());
      }),
    []
  );

  useEffect(() => {
    if (!containerSize?.width || !containerSize?.height) return undefined;
    mountedRef.current = true;
    let cancelled = false;
    let mounted = false;

    const animateProduct = async () => {
      // Wait for next frame to ensure DOM is ready
      await waitForFrame();
      // Mark as mounted after first frame
      mounted = true;
      
      // Additional wait to ensure component is fully mounted
      await new Promise((resolve) => setTimeout(resolve, 50));
      if (cancelled || !mounted) return;

      if (isKeyProduct) {
        const edges = ["top", "bottom", "left", "right"];
        const entryEdge = edges[Math.floor(Math.random() * edges.length)];

        const startPoint = getRandomEdgePoint(containerSize, entryEdge);
        const centerPoint = { x: containerSize.width / 2 - 40, y: containerSize.height / 2 - 40 };

        if (cancelled || !mounted) return;
        await controls.set({
          x: startPoint.x,
          y: startPoint.y,
          scale: 0.7,
          filter: "blur(4px)",
          opacity: 0.8,
        });
        if (cancelled || !mounted) return;

        if (!mountedRef.current) return;
        try {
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
        } catch (_) {
          // controls.start may throw if motion component not yet registered; ignore and continue
        }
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

        if (!mountedRef.current) return;
        try {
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
        } catch (_) {
          // ignore
        }
      } else {
        const animateLoop = async () => {
          while (!cancelled && mounted) {
            const edges = ["top", "bottom", "left", "right"];
            const entryEdge = edges[Math.floor(Math.random() * edges.length)];
            const exitEdge = edges[Math.floor(Math.random() * edges.length)];

            const startPoint = getRandomEdgePoint(containerSize, entryEdge);
            const endPoint = getRandomEdgePoint(containerSize, exitEdge);
            const path = createCurvedPath(startPoint, endPoint, containerSize);

            if (cancelled || !mounted) return;
            await controls.set({
              x: startPoint.x,
              y: startPoint.y,
              scale: 0.5 + Math.random() * 0.4,
              filter: "blur(2px)",
              opacity: 0.6 + Math.random() * 0.4,
            });
            if (cancelled || !mounted) return;

              for (let i = 1; i < path.length; i++) {
              if (!mountedRef.current) return;
                try {
                  await controls.start({
                x: path[i].x,
                y: path[i].y,
                transition: {
                  duration: 2 + Math.random() * 2,
                  ease: "linear",
                  type: "tween",
                },
                  });
                } catch (_) {
                  // ignore
                }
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
      mountedRef.current = false;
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
  const formatted = typeof value === "number" ? value.toLocaleString() : value ?? "ÔÇö";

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
    <section className="relative min-h-screen flex items-center overflow-hidden pt-28 pb-12 md:pt-12 md:pb-12">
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
              <Link to="/signup">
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
  const [isDarkMode, setIsDarkMode] = useState(false);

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

  return (
    <div className="relative overflow-hidden min-h-screen">
      <AuroraBackground isDarkMode={isDarkMode} />

      <div className="relative z-10">
        <AnimatedProductHero />
        <motion.section
        className="relative overflow-hidden bg-neutral-950 py-16 md:py-28"
        style={{ fontFamily: "'Inter', sans-serif" }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0e18] via-[#05070f] to-[#04050c]" />
        <div className="relative mx-auto max-w-6xl px-6 space-y-12 text-white">
          <div className="grid gap-6 md:grid-cols-[1.1fr_0.9fr] md:items-center">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-semibold leading-tight text-white">
              See how your FEUDs are performing, manage your business more efficiently
            </h2>
            <p className="text-base sm:text-lg text-neutral-300 md:text-right">
              Monitor FEUD count, revenue, per FEUD, total earnings, and traffic from one dashboard.
            </p>
          </div>

          <div className="relative rounded-[28px] bg-black/20 md:border md:border-white/10 md:shadow-[0_30px_120px_-40px_rgba(0,0,0,0.35)] overflow-hidden">

            <div className="relative grid min-h-0 md:min-h-[520px] lg:min-h-[560px] grid-cols-[78px_1fr] md:grid-cols-[110px_1fr] gap-0 md:border md:border-white/10 rounded-[24px] bg-black/20 text-white scale-[0.85] origin-top md:scale-100 w-[125%] -ml-[12.5%] md:w-full md:ml-0 overflow-hidden">
              {/* Sidebar */}
              <div className="flex w-full min-w-[78px] max-w-[100px] md:min-w-[110px] md:max-w-[130px] flex-col items-center border-b md:border-b-0 md:border-r border-white/10 bg-black/40">
                <div className="flex items-center justify-center px-5 py-5 border-b border-white/10">
                  <img src="/favicon.ico" alt="Feud icon" className="h-10 w-10" />
                </div>
                <div className="flex-1 overflow-hidden">
                  <ul className="space-y-2 px-2 py-3 text-[0.68rem] md:px-2 md:py-4 md:text-xs text-neutral-300">
                    {[
                      { label: "Create", icon: PlusCircle },
                      { label: "Profile", icon: User },
                      { label: "Winners", icon: Trophy },
                      { label: "Contact", icon: Mail },
                      { label: "Disclaimer", icon: Info },
                    ].map((item) => (
                    <li
                      key={item.label}
                      className={cn(
                        "flex flex-col items-center gap-2 rounded-xl px-2 py-2 transition text-center",
                        "hover:bg-white/5 text-white"
                      )}
                    >
                      <div className="flex h-8 w-8 md:h-10 md:w-10 items-center justify-center">
                        <item.icon className="h-5 w-5" />
                      </div>
                        <span className="font-semibold leading-tight">{item.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="border-t border-white/10 px-2 py-4 w-full">
                  <button
                    type="button"
                    className="flex w-full flex-col items-center gap-2 rounded-xl px-2 py-3 text-xs font-semibold text-neutral-200 hover:bg-white/5 transition text-center"
                  >
                    <div className="flex h-9 w-9 md:h-10 md:w-10 items-center justify-center">
                      <LogOut className="h-5 w-5" />
                    </div>
                    <span>Log out</span>
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="relative flex flex-col bg-black/10 text-white">
                <div className="border-b border-white/10 bg-black/30 px-4 py-4 md:px-6 md:py-6">
                  <div className="flex items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                      <div className="h-14 w-14 md:h-16 md:w-16 rounded-full overflow-hidden border-2 border-orange-200/80 bg-white/10 shadow-md">
                        <img src="/images/avatar.jpeg" alt="@seller" className="h-full w-full object-cover" />
                      </div>
                      <div>
                        <div className="text-xl md:text-2xl font-bold text-white">@fatherpuccy</div>
                        <div className="mt-1 text-xs md:text-sm text-neutral-300">Seller Dashboard</div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 md:mt-6 flex items-center gap-1 border-b border-white/15 overflow-x-auto">
                    {[
                      { id: "active", label: "Active" },
                      { id: "closed", label: "Closed" },
                      { id: "analytics", label: "Analytics" },
                    ].map((tab) => {
                      const isActive = tab.id === "analytics";
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          className={`px-4 py-3 text-sm font-semibold transition-all border-b-2 ${
                            isActive
                              ? "border-orange-400 text-orange-300"
                              : "border-transparent text-neutral-400 hover:text-white"
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex-1 overflow-auto px-4 py-4 md:px-6 md:py-6 space-y-4 md:space-y-6">
                  <div className="grid grid-cols-2 gap-2 md:gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl bg-white/5 p-4 md:p-6 shadow-sm border border-white/10">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold text-neutral-300 uppercase tracking-wide">Total FEUDs</div>
                          <div className="mt-3 text-3xl font-bold text-white">235</div>
                        </div>
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/5 p-4 md:p-6 shadow-sm border border-white/10">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold text-neutral-300 uppercase tracking-wide">Net Revenue</div>
                          <div className="mt-3 text-2xl md:text-3xl font-bold text-white text-right">$1,337,620</div>
                        </div>
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/5 p-4 md:p-6 shadow-sm border border-white/10">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold text-neutral-300 uppercase tracking-wide">Total Players</div>
                          <div className="mt-3 text-3xl font-bold text-white">89,140</div>
                        </div>
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/5 p-4 md:p-6 shadow-sm border border-white/10">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold text-neutral-300 uppercase tracking-wide">Total Visits</div>
                          <div className="mt-3 text-3xl font-bold text-white">112,785</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-white/5 p-4 md:p-6 shadow-sm border border-white/10">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-bold text-white">FEUD visits</div>
                      <div className="text-2xl font-bold text-white">112,785</div>
                    </div>
                    <div className="mt-1 text-xs text-neutral-300">Total visits recorded across all your feuds.</div>
                    <div className="mt-4">
                      <div className="text-xs font-semibold uppercase tracking-wide text-neutral-300 mb-2">By listing</div>
                      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/5">
                        <div className="grid grid-cols-[2fr_1fr] bg-white/10 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/90">
                          <span>Feud</span>
                          <span className="text-right">Visits</span>
                        </div>
                        {[
                          { title: "Carbon Framed Electric Bike", visits: 21347 },
                          { title: "Carbon Framed Electric Bike", visits: 22891 },
                          { title: "IPHONE 17 PRO", visits: 23456 },
                          { title: "Lightweight Drone", visits: 22119 },
                          { title: "Vintage Camera Lens", visits: 23172 },
                        ].map((feud, idx) => (
                          <div
                            key={feud.title + idx}
                            className="grid grid-cols-[2fr_1fr] items-center px-4 py-3 text-sm text-white border-t border-white/10"
                          >
                            <span>{feud.title}</span>
                            <span className="text-right text-white/90">{feud.visits}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-6 shadow-sm">
                    <div className="flex items-center gap-4">
                      <div className="text-sm font-semibold text-white">View Period</div>
                      <div className="flex items-center gap-2">
                        <button className="rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold text-white">Monthly</button>
                        <button className="rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold text-white">Weekly</button>
                      </div>
                    </div>
                    {/* Break-even display removed (no analytics data) */}
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-white/5 p-6 shadow-sm">
                      <div className="mb-4">
                        <div className="text-sm font-bold text-white">Revenue Over Time</div>
                        <div className="text-xs text-neutral-300">Demo trend (mock data)</div>
                      </div>
                      <div className="h-48 w-full">
                        <svg viewBox="0 0 320 160" className="h-full w-full">
                          <defs>
                            <linearGradient id="revGradient" x1="0" x2="0" y1="0" y2="1">
                              <stop offset="0%" stopColor="#fb923c" stopOpacity="0.35" />
                              <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          <path
                            d="M10 120 Q 50 60, 90 90 T 170 70 T 250 110 T 310 60"
                            fill="none"
                            stroke="#fb923c"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M10 120 Q 50 60, 90 90 T 170 70 T 250 110 T 310 60 L 310 160 L 10 160 Z"
                            fill="url(#revGradient)"
                            stroke="none"
                          />
                        </svg>
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/5 p-6 shadow-sm">
                      <div className="mb-4">
                        <div className="text-sm font-bold text-white">Players per Period</div>
                        <div className="text-xs text-neutral-300">Demo breakdown (mock data)</div>
                      </div>
                      <div className="h-48 w-full">
                        <svg viewBox="0 0 320 160" className="h-full w-full">
                          <defs>
                            <linearGradient id="playerGradient" x1="0" x2="0" y1="0" y2="1">
                              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
                              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          <path
                            d="M10 130 Q 60 80, 110 95 T 190 70 T 250 100 T 310 85"
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M10 130 Q 60 80, 110 95 T 190 70 T 250 100 T 310 85 L 310 160 L 10 160 Z"
                            fill="url(#playerGradient)"
                            stroke="none"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="rounded-xl bg-white/5 p-6 shadow-sm border border-white/10">
                      <div className="text-xs font-semibold text-white/80 uppercase tracking-wide">Avg Profit per FEUD</div>
                      <div className="mt-3 text-2xl font-bold text-white">$15,456.00</div>
                    </div>
                    <div className="rounded-xl bg-white/5 p-6 shadow-sm border border-white/10">
                      <div className="text-xs font-semibold text-white/80 uppercase tracking-wide">Avg Players per FEUD</div>
                      <div className="mt-3 text-2xl font-bold text-white">2,589</div>
                    </div>
                    <div className="rounded-xl bg-white/5 p-6 shadow-sm border border-white/10">
                      <div className="text-xs font-semibold text-white/80 uppercase tracking-wide">FEUDs Completed</div>
                      <div className="mt-3 text-2xl font-bold text-white">201</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative mt-10 grid grid-cols-1 gap-6 text-sm text-neutral-200 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: Sparkles, title: "Fast", text: "Launch, track, and manage FEUDs without friction from setup to payout" },
                { icon: ShieldCheck, title: "Powerful", text: "Get clear insights on FEUD volume, revenue per FEUD, players, and traffic" },
                { icon: Lock, title: "Security", text: "Built with secure payments, protected data, and reliable payout flows." },
                { icon: Cpu, title: "Scalable", text: "Built to handle growth from a single FEUD to thousands of players" },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <div className="mt-1 rounded-full bg-white/10 p-2 text-white">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-white">{item.title}</div>
                    <p className="text-neutral-300 text-sm leading-relaxed">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>


      <motion.section
        className="relative w-full bg-white dark:bg-neutral-900 py-16 sm:py-24"
        style={{ fontFamily: "'Inter', sans-serif" }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
            <div className="text-[0.65rem] sm:text-xs uppercase tracking-[0.25em] text-neutral-500 dark:text-neutral-400">Terms &amp; Conditions</div>
            <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-700" />
          </div>
          
          <div className="w-full">
            <Accordion type="single" defaultValue="item-0" collapsible className="w-full">
              {[
                {
                  title: "Skill-based games only",
                  body: "All games on Feud are entirely skill-based, ensuring a fair and competitive environment for every participant. Every player begins on equal footing, with the exact same conditions, tools, and opportunities from the start. There are no pay-to-win mechanics, no hidden boosts, and no stat-based advantages. Success is determined solely by a player’s ability, precision, and performance.",
                },
                {
                  title: "Win by best completion time",
                  body: "Each game is structured as a time-based competition where players race to achieve the fastest possible completion. Every attempt is measured with precision, and only valid completions are taken into account. At the end of the competition, the player who records the fastest valid completion time is declared the winner.",
                },
                {
                  title: "Seller shipping responsibility",
                  body: "Sellers are fully and solely responsible for shipping the prize item to the designated winner. This responsibility includes all aspects of handling, packaging, and delivery arrangements, ensuring the item is properly prepared and successfully delivered to the winner in a timely manner.",
                },
                {
                  title: "Funds held until receipt",
                  body: "All funds are securely held in escrow until the winner confirms successful receipt of the prize item. Payouts to the seller are released only after this confirmation is completed, ensuring protection and transparency for all parties involved.",
                },
                {
                  title: "Cancellation and refunds",
                  body: "Feuds may be cancelled at any time at the platform’s discretion. In the event of a cancellation, all players who purchased a game pass for that feud will automatically receive a full refund, ensuring that no participant is financially disadvantaged.",
                },
                {
                  title: "Immediate start, seller-set end time",
                  body: "Feuds become live immediately upon creation and are accessible to players right away. Sellers select the end time when setting up a feud and retain the ability to adjust this end time while the feud remains active, allowing flexibility in how the competition is managed.",
                },
                {
                  title: "Editing active feuds",
                  body: "While a feud is active, sellers are permitted to edit key listing details, including the title, description, item specifics, images, videos, and the scheduled end time. Feuds do not have an “upcoming” or pre-launch phase—once created, they are immediately live and available to players.",
                },
                {
                  title: "Cloning feuds",
                  body: "Cloning a feud creates an entirely new feud using the same information and configuration as the original. This action does not restore, reopen, or revert any previous feud, and the cloned feud functions independently as a new listing.",
                },
                {
                  title: "Prohibited items",
                  body: "Items must be legal and ethical. Sellers offering items such as pornography, human trafficking, organ trafficking, gambling, or food will be permanently banned without appeal.",
                },
                {
                  title: "Not gambling",
                  body: "Feud is a skill-based competition platform and is not a gambling company. All games on the platform are 100% skill-based and are designed so that outcomes are determined solely by player ability, performance, and execution. No game includes elements of chance, luck, or randomness—results are entirely driven by skill.",
                },
                {
                  title: "Platform commission",
                  body: "A 6% commission is taken from all feuds to cover platform services and operations.",
                },
              ].map((item, index) => (
                <AccordionItem value={`item-${index}`} key={index}>
                  <AccordionTrigger className="group">
                    <div className="flex flex-1 items-center gap-6">
                      <div className="relative h-6 w-6 shrink-0">
                        <Plus
                          className={cn(
                            "absolute inset-0 h-6 w-6 text-neutral-400 transition-all duration-300",
                            "group-data-[state=open]:opacity-0 group-data-[state=open]:rotate-90 group-data-[state=closed]:opacity-100"
                          )}
                        />
                        <Minus
                          className={cn(
                            "absolute inset-0 h-6 w-6 text-neutral-900 dark:text-neutral-100 transition-all duration-300",
                            "group-data-[state=closed]:opacity-0 group-data-[state=closed]:-rotate-90 group-data-[state=open]:opacity-100"
                          )}
                        />
                      </div>
                      <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100 group-hover:text-neutral-600 dark:group-hover:text-neutral-300 transition-colors text-left">
                        {item.title}
                      </h3>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="ml-12 border-t border-dashed border-neutral-200 dark:border-neutral-800 mt-2">
                    <div className="grid pb-6 pt-4 relative gap-6 md:grid-cols-2">
                      <div>
                        <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                          {item.body}
                        </p>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>

            <div className="mt-8 rounded-lg sm:rounded-xl border border-neutral-200 bg-red-50/50 p-4 sm:p-5 lg:p-6 dark:border-neutral-700 dark:bg-red-500/5">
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


      

      <Footer
        logo={<img src="/favicon.ico" alt="Feud favicon" className="h-20 w-auto" />}
        brandName="FEUD"
        socialLinks={[]}
        mainLinks={[
          { href: "/dashboard", label: "Dashboard" },
        ]}
        legalLinks={[]}
        copyright={{
          text: "┬® 2026 FEUD",
          license: "All rights reserved",
        }}
      />
    </div>
    </div>
  );
}
 
