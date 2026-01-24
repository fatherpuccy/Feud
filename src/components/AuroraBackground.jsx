import React from "react";
import { cn } from "../lib/utils";

/**
 * Aurora background overlay adapted for CRA/JS.
 * - Renders a non-interactive absolute overlay behind content.
 * - Uses Tailwind arbitrary properties and a custom `animate-aurora` keyframe.
 * - Requires CSS variables defined in :root (see src/index.css) and Tailwind keyframes in tailwind.config.js.
 */
export function AuroraBackground({ className, showRadialGradient = true, ...props }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)} {...props}>
      <div
        className={cn(
          `
          [--aurora:linear-gradient(180deg,var(--blue-500)_0%,var(--indigo-300)_25%,var(--blue-300)_50%,var(--violet-200)_75%,var(--blue-400)_100%)]
          [background-image:var(--aurora)]
          [background-size:cover]
          [background-position:center]
          absolute inset-0 will-change-transform
          opacity-90 filter blur-[22px]
          after:content-[""] after:absolute after:inset-0 after:[background-image:var(--aurora)] after:opacity-90 after:animate-aurora
        `,
          showRadialGradient && `[mask-image:radial-gradient(ellipse_at_100%_0%,black_8%,var(--transparent)_72%)]`
        )}
      />
    </div>
  );
}

export default AuroraBackground;
