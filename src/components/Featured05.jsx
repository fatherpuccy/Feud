import React from "react";
import CobeGlobe from "./CobeGlobe";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function Featured05() {
  return (
    <section className="relative w-full mx-auto overflow-hidden rounded-3xl bg-white border border-gray-200 shadow-lg dark:bg-[#020203] dark:border-[#0b1220] px-6 py-16 md:px-16 md:py-24 mt-0">
      <div className="flex flex-col-reverse items-center justify-between gap-10 md:flex-row">
        <div className="z-10 max-w-xl text-left">
          <h1 className="text-3xl font-normal text-gray-900 dark:text-gray-50">
            <span className="text-orange-500">Feud</span> accepts <span className="text-orange-500">players</span> from every country and ensures payouts are processed securely and delivered <span className="text-orange-500">globally</span>. It's a fair, borderless platform built to give everyone a chance to earn through skill and speed.
          </h1>
          <Link
            to="/games"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-orange-500 hover:bg-orange-600 px-5 py-2 text-sm font-semibold text-white transition"
          >
            Browse this week's Feuds <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="relative h-[180px] w-full max-w-xl">
          <Globe className="absolute -bottom-20 -right-40 scale-150" />
        </div>
      </div>
    </section>
  );
}

export function Globe({ className = "" }) {
  const cls = [
    "absolute inset-0 mx-auto aspect-[1/1] w-full max-w-[600px]",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cls}>
      <div className="relative size-full opacity-100 [contain:layout_paint_size]">
        {/* soft glow backdrop */}
        <div className="absolute inset-0 blur-3xl opacity-70 bg-[radial-gradient(circle_at_50%_50%,rgba(255,138,76,0.18),transparent_60%)]" />
        {/* COBE canvas globe */}
        <div className="absolute inset-0 m-auto h-[70%] w-[70%] rounded-full overflow-hidden">
          <CobeGlobe className="h-full w-full" />
        </div>
      </div>
    </div>
  );
}
