import {
  BanknotesIcon,
  BriefcaseIcon,
  BuildingLibraryIcon,
  FilmIcon,
  HeartIcon,
  HomeModernIcon,
  ShoppingBagIcon,
  SparklesIcon,
  TruckIcon,
  AcademicCapIcon,
  BoltIcon,
  TagIcon,
} from "@heroicons/react/24/outline";
import { cn } from "@/lib/utils";

const CATEGORY_STYLES: Record<string, { icon: typeof TagIcon; tone: string }> = {
  food: { icon: ShoppingBagIcon, tone: "bg-accent-amber/15 text-accent-amber" },
  groceries: { icon: ShoppingBagIcon, tone: "bg-accent-amber/15 text-accent-amber" },
  transport: { icon: TruckIcon, tone: "bg-primary/15 text-primary" },
  housing: { icon: HomeModernIcon, tone: "bg-indigo-500/15 text-indigo-400" },
  utilities: { icon: BoltIcon, tone: "bg-cyan-500/15 text-cyan-400" },
  entertainment: { icon: FilmIcon, tone: "bg-purple-500/15 text-purple-400" },
  shopping: { icon: ShoppingBagIcon, tone: "bg-pink-500/15 text-pink-400" },
  health: { icon: HeartIcon, tone: "bg-accent-rose/15 text-accent-rose" },
  education: { icon: AcademicCapIcon, tone: "bg-sky-500/15 text-sky-400" },
  business: { icon: BriefcaseIcon, tone: "bg-slate-500/15 text-slate-400" },
  salary: { icon: BanknotesIcon, tone: "bg-accent-emerald/15 text-accent-emerald" },
  freelance: { icon: SparklesIcon, tone: "bg-accent-emerald/15 text-accent-emerald" },
  investment: { icon: BuildingLibraryIcon, tone: "bg-accent-emerald/15 text-accent-emerald" },
  savings: { icon: BuildingLibraryIcon, tone: "bg-accent-emerald/15 text-accent-emerald" },
};

export function CategoryIcon({
  category,
  className,
}: {
  category: string;
  className?: string;
}) {
  const key = category.trim().toLowerCase();
  const entry = CATEGORY_STYLES[key] ?? {
    icon: TagIcon,
    tone: "bg-primary/12 text-primary",
  };
  const Icon = entry.icon;

  return (
    <span
      className={cn(
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
        entry.tone,
        className
      )}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}
