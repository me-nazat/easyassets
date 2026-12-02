import en from "@/locales/en.json";
import { Badge, type BadgeTone } from "@/components/ui/Badge";

export interface BadgeBlockProps {
  label?: string;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

export function BadgeBlock({
  label = en.blocks.badgeLabel,
  tone = "emerald",
  dot = true,
  className,
}: BadgeBlockProps) {
  return (
    <Badge tone={tone} dot={dot} className={className}>
      {label}
    </Badge>
  );
}
