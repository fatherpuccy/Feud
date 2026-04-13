import { useEffect, useRef, useCallback } from "react";
import confetti from "canvas-confetti";

export function ConfettiZone({ children, className = "", interval = 10000, options = {} }) {
  const ref = useRef(null);
  const visibleRef = useRef(false);
  const timerRef = useRef(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const fire = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (rect.left + rect.width / 2) / window.innerWidth;
    const y = (rect.top + rect.height / 2) / window.innerHeight;
    confetti({ particleCount: 100, spread: 70, origin: { x, y }, ...optionsRef.current });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !visibleRef.current) {
          visibleRef.current = true;
          fire();
          timerRef.current = setInterval(fire, interval);
        } else if (!entry.isIntersecting && visibleRef.current) {
          visibleRef.current = false;
          clearInterval(timerRef.current);
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      clearInterval(timerRef.current);
    };
  }, [interval, fire]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
