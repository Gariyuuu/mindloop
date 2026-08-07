import { cn } from "@/lib/utils";

/**
 * Mindloop's mark: two interlocking arcs forming a loop, with a spark at the
 * seam. Represents the study loop (content -> review -> test -> mastery ->
 * review again). Original geometry — not derived from any existing brand.
 */
export function LogoMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      role="img"
      aria-label="Mindloop logo"
    >
      <defs>
        <linearGradient id="mindloop-grad-a" x1="2" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
        <linearGradient id="mindloop-grad-b" x1="30" y1="28" x2="4" y2="4" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FB923C" />
        </linearGradient>
      </defs>
      <path
        d="M16 4C9.373 4 4 9.373 4 16c0 4.29 2.25 8.05 5.63 10.18a1.5 1.5 0 0 0 1.9-2.3C8.9 22.1 7 19.26 7 16c0-4.97 4.03-9 9-9 2.9 0 5.47 1.37 7.12 3.5"
        stroke="url(#mindloop-grad-a)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M16 28c6.627 0 12-5.373 12-12 0-4.29-2.25-8.05-5.63-10.18a1.5 1.5 0 0 0-1.9 2.3C23.1 9.9 25 12.74 25 16c0 4.97-4.03 9-9 9-2.9 0-5.47-1.37-7.12-3.5"
        stroke="url(#mindloop-grad-b)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="2.6" fill="url(#mindloop-grad-a)" />
    </svg>
  );
}

export function LogoWordmark({ className, iconSize = 26 }: { className?: string; iconSize?: number }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <LogoMark size={iconSize} />
      <span className="font-display text-lg font-semibold tracking-tight text-foreground">
        Mindloop
      </span>
    </div>
  );
}
