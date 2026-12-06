import { useId } from "react";
import { cn } from "@/lib/cn";

export function Logo({
  size = 30,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <div
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-[10px] border border-white/10 bg-white/[0.055] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_20px_rgba(0,0,0,0.28)]",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(110,231,249,0.22),transparent_65%)]" />
      <svg
        viewBox="0 0 32 32"
        width={size * 0.86}
        height={size * 0.86}
        className="relative"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#6ee7f9" />
            <stop offset="1" stopColor="#a78bfa" />
          </linearGradient>
        </defs>
        <circle
          cx="16"
          cy="16"
          r="11"
          fill="none"
          stroke={`url(#${id}-g)`}
          strokeOpacity="0.3"
          strokeWidth="0.9"
        />
        <circle
          cx="16"
          cy="16"
          r="6.4"
          fill="none"
          stroke={`url(#${id}-g)`}
          strokeOpacity="0.55"
          strokeWidth="0.9"
          strokeDasharray="2 3"
        />
        <path
          d="M16 6.4 18.2 13.1 24 15.4v1.8l-5.8-.8-.4 5.6 2.8 1.8v1.4L16 23.9l-4.6 1.3v-1.4l2.8-1.8-.4-5.6-5.8.8v-1.8l5.8-2.3Z"
          fill={`url(#${id}-g)`}
        />
        <circle cx="16" cy="16" r="1.1" fill="#eafcff" />
      </svg>
    </div>
  );
}
