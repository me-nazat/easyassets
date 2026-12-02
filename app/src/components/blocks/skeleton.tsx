import { cn } from "@/lib/utils";
import { CardGridSkeleton, ChartCardSkeleton, Skeleton, TableSkeleton } from "@/components/ui/Skeleton";

export interface SkeletonBlockProps {
  preset?: "card" | "kpis" | "chart" | "table";
  rows?: number;
  className?: string;
}

export function SkeletonBlock({
  preset = "kpis",
  rows = 4,
  className,
}: SkeletonBlockProps) {
  return (
    <div className={cn("w-full", className)} aria-busy="true" aria-label="Loading content">
      {preset === "kpis" ? (
        <CardGridSkeleton count={rows} />
      ) : preset === "chart" ? (
        <ChartCardSkeleton />
      ) : preset === "table" ? (
        <TableSkeleton rows={rows} />
      ) : (
        <div className="ea-surface rounded-[var(--ea-radius-lg)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-3/4" />
        </div>
      )}
    </div>
  );
}
