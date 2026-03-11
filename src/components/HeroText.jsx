"use client";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function HeroText({
  text = "Welcome to Feud",
  className = "",
}) {
  const [count, setCount] = useState(0);
  const characters = text.split("");

  // Periodically re-trigger the animation so it stays alive
  useEffect(() => {
    const interval = setInterval(() => {
      setCount((prev) => prev + 1);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className={`relative flex flex-col items-center justify-center h-full w-full bg-transparent transition-colors duration-700 ${className}`}
    >
      {/* Main Text Container */}
      <div className="relative z-10 flex w-full flex-col items-center md:items-start justify-center px-3 sm:px-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={count}
            className="flex w-full flex-wrap items-center justify-center md:justify-start gap-y-2 gap-x-3 text-center md:text-left"
          >
            {text.split(" ").map((word, wIdx) => (
              <div key={wIdx} className="flex whitespace-nowrap">
                {word.split("").map((char, i) => {
                  const globalIndex = wIdx * 100 + i;
                  return (
                    <div
                      key={globalIndex}
                      className="relative px-[1px] overflow-hidden group"
                    >
                      {/* Main Character - Using standard tailwind text sizing for better bounds control */}
                      <motion.span
                        initial={{ opacity: 0, filter: "blur(10px)" }}
                        animate={{ opacity: 1, filter: "blur(0px)" }}
                        transition={{ delay: (globalIndex) * 0.04 + 0.3, duration: 0.8 }}
                        className="text-4xl xs:text-5xl sm:text-6xl md:text-7xl lg:text-8xl leading-none font-black tracking-tighter text-orange-500 block"
                      >
                        {char}
                      </motion.span>

                      {/* Top Slice Layer */}
                      <motion.span
                        initial={{ x: "-100%", opacity: 0 }}
                        animate={{ x: "100%", opacity: [0, 1, 0] }}
                        transition={{
                          duration: 0.7,
                          delay: globalIndex * 0.04,
                          ease: "easeInOut",
                        }}
                        className="absolute inset-0 z-10 text-4xl xs:text-5xl sm:text-6xl md:text-7xl lg:text-8xl leading-none font-black text-orange-400 pointer-events-none block"
                        style={{ clipPath: "polygon(0 0, 100% 0, 100% 35%, 0 35%)" }}
                      >
                        {char}
                      </motion.span>

                      {/* Middle Slice Layer */}
                      <motion.span
                        initial={{ x: "100%", opacity: 0 }}
                        animate={{ x: "-100%", opacity: [0, 1, 0] }}
                        transition={{
                          duration: 0.7,
                          delay: globalIndex * 0.04 + 0.1,
                          ease: "easeInOut",
                        }}
                        className="absolute inset-0 z-10 text-4xl xs:text-5xl sm:text-6xl md:text-7xl lg:text-8xl leading-none font-black text-white pointer-events-none block"
                        style={{
                          clipPath: "polygon(0 35%, 100% 35%, 100% 65%, 0 65%)",
                        }}
                      >
                        {char}
                      </motion.span>

                      {/* Bottom Slice Layer */}
                      <motion.span
                        initial={{ x: "-100%", opacity: 0 }}
                        animate={{ x: "100%", opacity: [0, 1, 0] }}
                        transition={{
                          duration: 0.7,
                          delay: globalIndex * 0.04 + 0.2,
                          ease: "easeInOut",
                        }}
                        className="absolute inset-0 z-10 text-4xl xs:text-5xl sm:text-6xl md:text-7xl lg:text-8xl leading-none font-black text-orange-600 pointer-events-none block"
                        style={{
                          clipPath: "polygon(0 65%, 100% 65%, 100% 100%, 0 100%)",
                        }}
                      >
                        {char}
                      </motion.span>
                    </div>
                  );
                })}
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
