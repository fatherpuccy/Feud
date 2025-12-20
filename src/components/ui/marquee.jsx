import React, { forwardRef } from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";

const fontSizeClasses = {
  sm: "text-5xl sm:text-6xl md:text-7xl",
  md: "text-6xl sm:text-7xl md:text-8xl",
  lg: "text-7xl sm:text-8xl md:text-9xl",
  xl: "text-8xl sm:text-9xl md:text-[10rem]",
  "2xl": "text-9xl sm:text-[10rem] md:text-[11rem]",
  "3xl": "text-[10rem] sm:text-[11rem] md:text-[12rem]",
};

const Marquee = forwardRef(function Marquee(
  {
    className = "",
    text = "",
    repeat = 4,
    duration = 20,
    fontSize = "lg",
    strokeWidth = "1px",
    ...props
  },
  ref
) {
  const items = Array.from({ length: repeat });

  return (
    <div
      ref={ref}
      className={cn("relative w-full overflow-hidden py-16", className)}
      {...props}
    >
      <motion.div
        className="flex whitespace-nowrap"
        animate={{ x: ["0%", "-50%"] }}
        transition={{
          repeat: Number.POSITIVE_INFINITY,
          ease: "linear",
          duration,
        }}
      >
        {items.map((_, index) => (
          <div key={index} className="flex items-center mx-4">
            <span
              className={cn(
                fontSizeClasses[fontSize],
                "font-semibold tracking-tight text-gray-400 px-4"
              )}
              style={{
                fontFamily: "'Vollkorn', 'Inter', 'Instrument Sans', system-ui, -apple-system, serif",
                color: "rgb(156 163 175)",
                WebkitTextStroke: `${strokeWidth} rgb(156 163 175)`,
              }}
            >
              {text}
            </span>
          </div>
        ))}
      </motion.div>
    </div>
  );
});

export default Marquee;
