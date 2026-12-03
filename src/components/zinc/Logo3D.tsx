import { cn } from "@/lib/utils";

export function LogoMark3D({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative grid shrink-0 place-items-center rounded-xl border border-border/80 bg-card/90 logo-3d-shell",
        className,
      )}
    >
      <svg viewBox="0 0 40 40" className="h-[82%] w-[82%]" aria-hidden="true">
        <defs>
          <linearGradient id="zincTop" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--zinc-3d-edge)" />
            <stop offset="100%" stopColor="var(--zinc-3d-top)" />
          </linearGradient>
          <linearGradient id="zincLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--zinc-3d-left)" />
            <stop offset="100%" stopColor="var(--primary)" />
          </linearGradient>
          <linearGradient id="zincRight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent)" />
            <stop offset="100%" stopColor="var(--zinc-3d-right)" />
          </linearGradient>
        </defs>
        {/* Isometric 3D metallic prism */}
        <polygon points="20,4 34,12 20,20 6,12" fill="url(#zincTop)" />
        <polygon points="6,12 20,20 20,36 6,28" fill="url(#zincLeft)" />
        <polygon points="34,12 20,20 20,36 34,28" fill="url(#zincRight)" />
        {/* Specular bevel ridges */}
        <polyline
          points="6,12 20,20 34,12"
          fill="none"
          stroke="var(--zinc-3d-edge)"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <line x1="20" y1="20" x2="20" y2="36" stroke="var(--zinc-3d-edge)" strokeOpacity="0.45" strokeWidth="1" />
        {/* Embossed Z emblem */}
        <path
          d="M14 14.5 H26 L15 26 H26.5"
          fill="none"
          stroke="var(--primary-foreground)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function ZincLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark3D className="h-9 w-9" />
      <span className="font-display text-lg font-bold tracking-tight text-foreground">
        Zinc<span className="text-zinc-accent">XL</span>
      </span>
    </div>
  );
}