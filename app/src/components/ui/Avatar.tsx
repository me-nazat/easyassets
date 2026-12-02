import { cn } from "@/lib/utils";

export interface AvatarProps {
  name: string;
  src?: string;
  size?: "sm" | "md" | "lg";
  status?: "online" | "away" | "offline";
  className?: string;
}

const SIZE_MAP = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-10 w-10 text-xs",
  lg: "h-12 w-12 text-sm",
} as const;

const STATUS_COLOR = {
  online: "bg-accent-emerald",
  away: "bg-accent-amber",
  offline: "bg-[var(--ea-ink-muted)]",
} as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "EA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ name, src, size = "md", status, className }: AvatarProps) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)] font-heading font-bold text-[var(--ea-ink)] select-none",
        SIZE_MAP[size],
        className
      )}
      aria-label={name}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} className="h-full w-full rounded-full object-cover" />
      ) : (
        <span>{getInitials(name)}</span>
      )}
      {status ? (
        <span
          aria-hidden="true"
          className={cn(
            "absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-[var(--ea-surface)]",
            STATUS_COLOR[status]
          )}
        />
      ) : null}
    </span>
  );
}

export function AvatarGroup({
  people,
  max = 4,
  size = "sm",
  className,
}: {
  people: ReadonlyArray<{ name: string; src?: string }>;
  max?: number;
  size?: "sm" | "md";
  className?: string;
}) {
  const visible = people.slice(0, max);
  const overflow = people.length - visible.length;

  return (
    <div className={cn("inline-flex items-center -space-x-2", className)}>
      {visible.map((p) => (
        <Avatar
          key={p.name}
          name={p.name}
          src={p.src}
          size={size}
          className="ring-2 ring-[var(--ea-surface)]"
        />
      ))}
      {overflow > 0 ? (
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-full border border-[var(--ea-border)] bg-[var(--ea-surface)] font-heading font-semibold text-[var(--ea-ink-muted)] ring-2 ring-[var(--ea-surface)]",
            SIZE_MAP[size]
          )}
        >
          +{overflow}
        </span>
      ) : null}
    </div>
  );
}
