import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("ea-skeleton rounded-[var(--radius-control)]", className)}
    />
  );
}

export function CardGridSkeleton({ count = 4 }: { count?: number }) {
  if (count === 4) {
    return (
      <div className="space-y-5">
        {/* 12-Col Consolidated Net Worth Banner Skeleton */}
        <div className="ea-surface-elevated rounded-[var(--ea-radius-lg)] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-3 w-36" />
              <Skeleton className="h-5 w-28 rounded-full" />
            </div>
            <Skeleton className="h-10 w-56" />
            <Skeleton className="h-3 w-64 max-w-full" />
          </div>
          <div className="flex items-center gap-5">
            <Skeleton className="h-11 w-40" />
            <div className="space-y-1.5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-16" />
            </div>
          </div>
        </div>
        {/* 4-Up KPI Strip Skeleton */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="ea-surface rounded-[var(--ea-radius-lg)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-8 w-8" />
              </div>
              <Skeleton className="h-7 w-36" />
              <div className="flex items-center justify-between pt-2 border-t border-[var(--ea-divider)]">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-5 w-20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="lg:col-span-6 ea-surface-elevated rounded-[var(--ea-radius-lg)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-8 w-8" />
        </div>
        <Skeleton className="h-8 w-44" />
        <div className="flex items-center justify-between pt-2 border-t border-[var(--ea-divider)]">
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>
      {Array.from({ length: Math.max(0, count - 1) }).map((_, idx) => (
        <div
          key={idx}
          className={cn(
            "ea-surface rounded-[var(--ea-radius-lg)] p-5 space-y-4",
            count === 3 ? "lg:col-span-3" : "lg:col-span-3"
          )}
        >
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-8" />
          </div>
          <Skeleton className="h-7 w-32" />
          <div className="flex items-center justify-between pt-2 border-t border-[var(--ea-divider)]">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-4 w-12" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChartCardSkeleton({
  className,
  delayMs = 0,
}: {
  className?: string;
  delayMs?: number;
}) {
  return (
    <div
      style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
      className={cn(
        "ea-surface rounded-[var(--ea-radius-lg)] p-5 sm:p-6 space-y-5",
        delayMs > 0 && "ea-delayed-skeleton",
        className
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-3 w-64" />
        </div>
        <Skeleton className="h-8 w-28" />
      </div>
      <div className="h-[220px] rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/35 p-4 flex items-end justify-between gap-2">
        {[38, 62, 48, 74, 56, 84, 68, 92, 64, 78, 86, 95].map((h, i) => (
          <div
            key={i}
            style={{ height: `${h}%` }}
            className="flex-1 ea-skeleton rounded-t-[var(--ea-radius-sm)] opacity-75"
          />
        ))}
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="ea-surface rounded-[var(--ea-radius-lg)] overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--ea-divider)] bg-[var(--ea-surface-2)]/70 px-4 py-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-20" />
      </div>
      <div className="divide-y divide-[var(--ea-divider)]">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 px-4 py-3.5">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <Skeleton className="h-9 w-9 shrink-0" />
              <div className="space-y-1.5 flex-1 max-w-xs">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-2.5 w-20" />
              </div>
            </div>
            <Skeleton className="hidden sm:block h-5 w-16 rounded-full" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

function PageHeaderSkeleton() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--ea-divider)] pb-6">
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-3.5 w-80 max-w-full" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-10 w-28" />
        <Skeleton className="h-10 w-36" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading workspace">
      <PageHeaderSkeleton />
      <CardGridSkeleton count={4} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <ChartCardSkeleton className="lg:col-span-8" />
        <div className="lg:col-span-4 ea-surface rounded-[var(--ea-radius-lg)] p-5 sm:p-6 space-y-5">
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-32" />
          </div>
          <div className="flex justify-center py-2">
            <Skeleton className="h-32 w-32 rounded-full" />
          </div>
          <div className="space-y-2">
            {[0, 1, 2, 3, 4].map((r) => (
              <Skeleton key={r} className="h-8 w-full" />
            ))}
          </div>
        </div>
      </div>
      <TableSkeleton rows={5} />
    </div>
  );
}

export type RouteSkeletonPreset =
  | "dashboard"
  | "kpis-charts"
  | "kpis-table"
  | "kpis-cards"
  | "calendar"
  | "chat"
  | "split"
  | "list"
  | "profile"
  | "achievements";

export function RouteSkeleton({
  preset = "kpis-cards",
  delayMs = 150,
}: {
  preset?: RouteSkeletonPreset;
  delayMs?: number;
}) {
  const wrapClass = delayMs > 0 ? "ea-delayed-skeleton" : undefined;
  const wrapStyle = delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined;
  const body = (() => {
    if (preset === "dashboard") return <DashboardSkeleton />;

    if (preset === "kpis-charts") {
      return (
        <div className="space-y-8" aria-busy="true" aria-label="Loading analytics view">
          <PageHeaderSkeleton />
          <CardGridSkeleton count={3} />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <ChartCardSkeleton className="lg:col-span-7" />
            <ChartCardSkeleton className="lg:col-span-5" />
          </div>
        </div>
      );
    }

    if (preset === "kpis-table") {
      return (
        <div className="space-y-8" aria-busy="true" aria-label="Loading ledger">
          <PageHeaderSkeleton />
          <CardGridSkeleton count={3} />
          <div className="ea-surface rounded-[var(--ea-radius-lg)] p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <Skeleton className="h-10 w-28" />
              <Skeleton className="h-10 w-36" />
            </div>
            <Skeleton className="h-10 w-64" />
          </div>
          <TableSkeleton rows={6} />
        </div>
      );
    }

    if (preset === "calendar") {
      return (
        <div className="space-y-8" aria-busy="true" aria-label="Loading monthly calendar">
          <PageHeaderSkeleton />
          <CardGridSkeleton count={3} />
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-7 ea-surface rounded-[var(--ea-radius-lg)] p-5 space-y-3">
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 7 }).map((_, i) => (
                  <Skeleton key={i} className="h-3 w-full" />
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 35 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            </div>
            <div className="xl:col-span-5 space-y-5">
              <ChartCardSkeleton />
              <ChartCardSkeleton />
            </div>
          </div>
        </div>
      );
    }

    if (preset === "chat") {
      return (
        <div className="space-y-6" aria-busy="true" aria-label="Loading AI coach">
          <PageHeaderSkeleton />
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-9 w-24 rounded-full" />
            ))}
          </div>
          <div className="ea-surface rounded-[var(--ea-radius-lg)] p-6 space-y-5 min-h-[420px] flex flex-col justify-between">
            <div className="space-y-3">
              <Skeleton className="h-14 w-3/4" />
              <Skeleton className="h-12 w-1/2 ml-auto" />
              <Skeleton className="h-20 w-4/5" />
            </div>
            <div className="flex gap-2 pt-3 border-t border-[var(--ea-divider)]">
              <Skeleton className="h-12 w-12" />
              <Skeleton className="h-12 w-12" />
              <Skeleton className="h-12 flex-1" />
              <Skeleton className="h-12 w-24" />
            </div>
          </div>
        </div>
      );
    }

    if (preset === "split") {
      return (
        <div className="space-y-8" aria-busy="true" aria-label="Loading studio view">
          <PageHeaderSkeleton />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-5 ea-surface rounded-[var(--ea-radius-lg)] p-6 space-y-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-11 w-full" />
            </div>
            <ChartCardSkeleton className="lg:col-span-7" />
          </div>
        </div>
      );
    }

    if (preset === "list") {
      return (
        <div className="space-y-8" aria-busy="true" aria-label="Loading list">
          <PageHeaderSkeleton />
          <TableSkeleton rows={7} />
        </div>
      );
    }

    if (preset === "profile") {
      return (
        <div className="space-y-8" aria-busy="true" aria-label="Loading settings">
          <PageHeaderSkeleton />
          <div className="ea-surface rounded-[var(--ea-radius-lg)] p-6 space-y-4 max-w-2xl">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-12 w-full" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
            <Skeleton className="h-10 w-36" />
          </div>
        </div>
      );
    }

    if (preset === "achievements") {
      return (
        <div className="space-y-8" aria-busy="true" aria-label="Loading milestones">
          <PageHeaderSkeleton />
          <div className="ea-surface-elevated rounded-[var(--ea-radius-lg)] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
            <Skeleton className="h-2.5 w-full rounded-full" />
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  "ea-surface rounded-[var(--ea-radius-lg)] p-5 space-y-3",
                  i < 2 ? "md:col-span-6" : "md:col-span-4"
                )}
              >
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-48" />
                <Skeleton className="h-6 w-full" />
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading workspace">
        <PageHeaderSkeleton />
        <CardGridSkeleton count={3} />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="ea-surface rounded-[var(--ea-radius-lg)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
              <Skeleton className="h-7 w-40" />
              <Skeleton className="h-3 w-52" />
            </div>
          ))}
        </div>
      </div>
    );
  })();

  if (delayMs > 0) {
    return (
      <div className={wrapClass} style={wrapStyle}>
        {body}
      </div>
    );
  }
  return body;
}
