import { cn } from "../../lib/utils";

export function Card({ className, children, ...props }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-neutral-200 bg-white/80 p-6 text-neutral-900 shadow-sm",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
