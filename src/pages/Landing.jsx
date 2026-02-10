/* eslint-disable unicode-bom */
import { useEffect, useState, useRef, useCallback, memo } from "react";
import { Link } from "react-router-dom";
// Landing page hero and sections
import { AnimatePresence, motion, useAnimation, useScroll, useTransform } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  DollarSign,
  ShieldCheck,
  Plus,
  Minus,
  Cpu,
  Lock,
  Sparkles,
  PlusCircle,
  X,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/ui/accordion";
import { Button } from "../components/ui/button";
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "../components/ui/stepper";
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

const ContainerScroll = ({ titleComponent, children }) => {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
  });
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);

    return () => {
      window.removeEventListener("resize", checkMobile);
    };
  }, []);

  const scaleDimensions = isMobile ? [0.7, 0.9] : [1.05, 1];
  const rotate = useTransform(scrollYProgress, [0, 1], [20, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], scaleDimensions);
  const translate = useTransform(scrollYProgress, [0, 1], [0, -100]);

  return (
    <div
      ref={containerRef}
      className="min-h-[60rem] md:min-h-[80rem] flex items-start justify-center relative p-2 md:p-20"
    >
      <div
        className="py-6 md:py-24 w-full relative"
        style={{
          perspective: "1000px",
        }}
      >
        <ContainerScrollHeader translate={translate} titleComponent={titleComponent} />
        <ContainerScrollCard rotate={rotate} scale={scale}>
          {children}
        </ContainerScrollCard>
      </div>
    </div>
  );
};

const ContainerScrollHeader = ({ translate, titleComponent }) => (
  <motion.div
    style={{
      translateY: translate,
    }}
    className="max-w-5xl mx-auto text-center"
  >
    {titleComponent}
  </motion.div>
);

const ContainerScrollCard = ({ rotate, scale, children }) => (
  <motion.div
    style={{
      rotateX: rotate,
      scale,
      boxShadow:
        "0 0 #0000004d, 0 9px 20px #0000004a, 0 37px 37px #00000042, 0 84px 50px #00000026, 0 149px 60px #0000000a, 0 233px 65px #00000003",
    }}
    className="max-w-5xl -mt-12 mx-auto w-full border-4 border-[#6C6C6C] p-2 md:p-6 bg-[#222222] rounded-[30px] shadow-2xl"
  >
    <div className="w-full overflow-hidden rounded-2xl bg-gray-100 dark:bg-zinc-900 md:rounded-2xl md:p-4">
      {children}
    </div>
  </motion.div>
);

function CreateFeudStepOneSection() {
  const steps = [
    { id: 1, label: "Listing", description: "Item details + media" },
    { id: 2, label: "Game selection", description: "Choose a game" },
    { id: 3, label: "Schedule & entry fee", description: "Set timing + fee" },
  ];
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const itemSpecificIdRef = useRef(1);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [itemSpecifics, setItemSpecifics] = useState([{ id: 1, label: "", value: "" }]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [videoPreviews, setVideoPreviews] = useState([]);

  const addItemSpecific = useCallback(() => {
    itemSpecificIdRef.current += 1;
    setItemSpecifics((prev) => [...prev, { id: itemSpecificIdRef.current, label: "", value: "" }]);
  }, []);

  const updateItemSpecific = useCallback((index, key, value) => {
    setItemSpecifics((prev) =>
      prev.map((item, itemIndex) => (itemIndex === index ? { ...item, [key]: value } : item))
    );
  }, []);

  const removeItemSpecific = useCallback((index) => {
    setItemSpecifics((prev) => {
      if (prev.length === 1) return prev;
      return prev.filter((_, itemIndex) => itemIndex !== index);
    });
  }, []);

  const handleImageFiles = useCallback((event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const next = files.map((file, index) => ({
      id: `image-${Date.now()}-${index}`,
      file,
      url: URL.createObjectURL(file),
    }));

    setImagePreviews((prev) => [...prev, ...next]);
    event.target.value = "";
  }, []);

  const handleVideoFiles = useCallback((event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const next = files.map((file, index) => ({
      id: `video-${Date.now()}-${index}`,
      file,
      url: URL.createObjectURL(file),
    }));

    setVideoPreviews((prev) => [...prev, ...next]);
    event.target.value = "";
  }, []);

  const removeImage = useCallback((index) => {
    setImagePreviews((prev) => {
      const target = prev[index];
      if (target?.url) URL.revokeObjectURL(target.url);
      return prev.filter((_, itemIndex) => itemIndex !== index);
    });
  }, []);

  const removeVideo = useCallback((index) => {
    setVideoPreviews((prev) => {
      const target = prev[index];
      if (target?.url) URL.revokeObjectURL(target.url);
      return prev.filter((_, itemIndex) => itemIndex !== index);
    });
  }, []);

  useEffect(
    () => () => {
      imagePreviews.forEach((preview) => {
        if (preview?.url) URL.revokeObjectURL(preview.url);
      });
    },
    [imagePreviews]
  );

  useEffect(
    () => () => {
      videoPreviews.forEach((preview) => {
        if (preview?.url) URL.revokeObjectURL(preview.url);
      });
    },
    [videoPreviews]
  );

  return (
    <section
      className="relative w-full bg-white py-16 sm:py-24"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mt-8 grid gap-10 lg:grid-cols-[260px_minmax(0,1fr)]">
          <div>
            <div className="lg:hidden">
              <Stepper orientation="horizontal" value={1} className="w-full">
                <StepperNav className="w-full gap-1 items-start">
                  {steps.map((item, index) => {
                    const stepNumber = index + 1;
                    const isCompleted = stepNumber < 1;
                    const isDisabled = stepNumber > 1;

                    return (
                      <StepperItem
                        key={`mobile-${item.id}`}
                        step={stepNumber}
                        completed={isCompleted}
                        disabled={isDisabled}
                        className="items-center"
                      >
                        <StepperTrigger className="flex-col items-center gap-1 rounded-lg px-1 py-1 min-w-0">
                          <StepperIndicator className="size-5 bg-white text-[10px] text-gray-500 data-[state=active]:bg-neutral-900 data-[state=active]:text-white data-[state=completed]:bg-emerald-500 data-[state=completed]:text-white">
                            {isCompleted ? <Check className="h-3 w-3" /> : stepNumber}
                          </StepperIndicator>
                          <div className="space-y-0.5 min-w-0 text-center">
                            <StepperTitle className="text-[11px] leading-tight text-gray-900 data-[state=inactive]:text-gray-700 data-[state=completed]:text-gray-900">
                              {item.label}
                            </StepperTitle>
                            <StepperDescription className="text-[10px] leading-tight text-gray-500">
                              {item.description}
                            </StepperDescription>
                          </div>
                        </StepperTrigger>
                        {index < steps.length - 1 && (
                          <StepperSeparator className="mx-1 data-[state=active]:bg-emerald-500 data-[state=completed]:bg-emerald-500 data-[state=inactive]:bg-white" />
                        )}
                      </StepperItem>
                    );
                  })}
                </StepperNav>
              </Stepper>
            </div>

            <div className="hidden lg:block">
              <Stepper orientation="vertical" value={1} className="sticky top-24">
                <StepperNav className="gap-7">
                  {steps.map((item, index) => {
                    const stepNumber = index + 1;
                    const isCompleted = stepNumber < 1;
                    const isDisabled = stepNumber > 1;

                    return (
                      <StepperItem
                        key={item.id}
                        step={stepNumber}
                        completed={isCompleted}
                        disabled={isDisabled}
                        className="items-start"
                      >
                        <StepperTrigger className="items-start gap-3">
                          <StepperIndicator className="bg-white text-gray-500 data-[state=active]:bg-neutral-900 data-[state=active]:text-white data-[state=completed]:bg-emerald-500 data-[state=completed]:text-white">
                            {isCompleted ? <Check className="h-4 w-4" /> : stepNumber}
                          </StepperIndicator>
                          <div className="space-y-1">
                            <StepperTitle className="text-gray-900 data-[state=inactive]:text-gray-700 data-[state=completed]:text-gray-900">
                              {item.label}
                            </StepperTitle>
                            <StepperDescription className="text-gray-500">{item.description}</StepperDescription>
                          </div>
                        </StepperTrigger>
                        {index < steps.length - 1 && (
                          <StepperSeparator className="ml-[11px] data-[state=active]:bg-emerald-500 data-[state=completed]:bg-emerald-500 data-[state=inactive]:bg-white" />
                        )}
                      </StepperItem>
                    );
                  })}
                </StepperNav>
              </Stepper>
            </div>
          </div>

          <div>
            <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-orange-600">
              <span>Create a</span>
              <img src="/feud-logo.png" alt="Feud" className="h-24 w-auto" />
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Complete each step to publish your Feud. All listing details and media are required before you can choose a game.
            </p>

            <div className="mt-8 rounded-2xl bg-white p-5 sm:p-6 lg:p-8">
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Item title</label>
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                    placeholder="PlayStation 5 bundle"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Item description</label>
                  <textarea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Describe condition, included items, and delivery details."
                    className="mt-2 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                    rows={6}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium text-gray-700">Item specifics</label>
                    <button
                      type="button"
                      onClick={addItemSpecific}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-orange-600 hover:bg-orange-50"
                      aria-label="Add another item specific"
                    >
                      <PlusCircle className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="mt-3 space-y-3">
                    {itemSpecifics.map((item, index) => (
                      <div key={item.id} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                        <input
                          value={item.label}
                          onChange={(event) => updateItemSpecific(index, "label", event.target.value)}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                          placeholder="Condition"
                        />
                        <input
                          value={item.value}
                          onChange={(event) => updateItemSpecific(index, "value", event.target.value)}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                          placeholder="Like new"
                        />
                        <button
                          type="button"
                          onClick={() => removeItemSpecific(index)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 disabled:opacity-40"
                          disabled={itemSpecifics.length === 1}
                          aria-label="Remove item specific"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Item photos</label>
                  <div className="mt-2 rounded-md border border-gray-300 px-3 py-6">
                    <div className="flex flex-col items-center justify-center gap-3 text-center">
                      <button
                        type="button"
                        onClick={() => imageInputRef.current?.click()}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-orange-500 text-white shadow-sm hover:bg-orange-600"
                        aria-label="Add pictures"
                      >
                        <PlusCircle className="h-5 w-5" />
                      </button>
                      <p className="text-xs text-gray-500">PNG, JPG, or GIF. At least one image is required.</p>
                    </div>
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageFiles}
                      className="hidden"
                    />
                    {imagePreviews.length > 0 && (
                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {imagePreviews.map((preview, index) => (
                          <div key={preview.id} className="relative overflow-hidden rounded-lg border border-gray-200">
                            <img src={preview.url} alt={preview.file.name} className="h-24 w-full object-cover" />
                            <button
                              type="button"
                              onClick={() => removeImage(index)}
                              className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow hover:bg-white"
                              aria-label={`Remove ${preview.file.name}`}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Item videos</label>
                  <div className="mt-2 rounded-md border border-gray-300 px-3 py-6">
                    <div className="flex flex-col items-center justify-center gap-3 text-center">
                      <button
                        type="button"
                        onClick={() => videoInputRef.current?.click()}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-orange-200 text-orange-600 hover:bg-orange-50"
                        aria-label="Add videos"
                      >
                        <PlusCircle className="h-5 w-5" />
                      </button>
                      <p className="text-xs text-gray-500">MP4 or MOV (optional).</p>
                    </div>
                    <input
                      ref={videoInputRef}
                      type="file"
                      accept="video/*"
                      multiple
                      onChange={handleVideoFiles}
                      className="hidden"
                    />
                    {videoPreviews.length > 0 && (
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {videoPreviews.map((preview, index) => (
                          <div key={preview.id} className="relative overflow-hidden rounded-lg border border-gray-200">
                            <video
                              src={preview.url}
                              className="h-28 w-full object-cover"
                              muted
                              playsInline
                              loop
                              autoPlay
                              controls
                              preload="metadata"
                            />
                            <button
                              type="button"
                              onClick={() => removeVideo(index)}
                              className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow hover:bg-white"
                              aria-label={`Remove ${preview.file.name}`}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end">
                  <Link
                    to="/signup"
                    className="inline-flex items-center rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
                  >
                    Next
                  </Link>
                </div>
              </div>
            </div>
          </div>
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
        <section className="relative bg-white">
          <ContainerScroll
            titleComponent={
              <>
                <h2 className="mt-4 text-4xl sm:text-5xl lg:text-7xl font-semibold tracking-tight text-neutral-900">
                  <span className="text-neutral-900">Turn Your Product Into a</span>
                  <br />
                  <motion.span
                    className="inline-block bg-gradient-to-r from-orange-500 via-amber-400 to-orange-500 bg-clip-text text-transparent"
                    style={{ backgroundSize: "200% 200%" }}
                    animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
                    transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                  >
                    High-Engagement FEUD.
                  </motion.span>
                </h2>
              </>
            }
          >
            <img
              src="/images/FULLPAGESCREENFP.png"
              alt="FEUD platform preview"
              className="block h-auto w-full bg-neutral-900"
              loading="lazy"
            />
          </ContainerScroll>
        </section>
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

          <div className="relative mt-2 rounded-[28px] overflow-hidden border border-white/10 bg-black/20 md:shadow-[0_30px_120px_-40px_rgba(0,0,0,0.35)]">
            <img
              src="/images/DASHBOARDMOCKUP.png"
              alt="FEUD seller dashboard analytics mockup"
              className="block w-full h-auto"
              loading="lazy"
            />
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
                  body: "A 10% commission is taken from all feuds to cover platform services and operations.",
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

      <CreateFeudStepOneSection />


      
    </div>
    </div>
  );
}
 
