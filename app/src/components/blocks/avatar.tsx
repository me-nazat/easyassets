import { cn } from "@/lib/utils";
import { Avatar, AvatarGroup } from "@/components/ui/Avatar";

export interface AvatarPerson {
  name: string;
  role?: string;
  src?: string;
  status?: "online" | "away" | "offline";
}

export interface AvatarBlockProps {
  name?: string;
  subtitle?: string;
  status?: "online" | "away" | "offline";
  size?: "sm" | "md" | "lg";
  group?: ReadonlyArray<AvatarPerson>;
  showGroup?: boolean;
  className?: string;
}

const DEFAULT_HOUSEHOLD: AvatarPerson[] = [
  { name: "Tariq Rahman", role: "Lead Ledger", status: "online" },
  { name: "Nadia Chowdhury", role: "Household Partner", status: "online" },
  { name: "Tanvir Hasan", role: "Tour Co-Lead", status: "away" },
  { name: "Farhana Karim", role: "Auditor", status: "offline" },
];

export function AvatarBlock({
  name = "Tariq Rahman",
  subtitle = "Dhaka Household Vault · Verified",
  status = "online",
  size = "md",
  group = DEFAULT_HOUSEHOLD,
  showGroup = true,
  className,
}: AvatarBlockProps) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-4", className)}>
      <div className="flex items-center gap-3 min-w-0">
        <Avatar name={name} size={size} status={status} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--ea-ink)]">{name}</p>
          {subtitle ? (
            <p className="truncate text-xs text-[var(--ea-ink-muted)]">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {showGroup && group.length > 0 ? (
        <AvatarGroup people={group} max={4} size="sm" />
      ) : null}
    </div>
  );
}
