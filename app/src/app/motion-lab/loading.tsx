import { RouteSkeleton } from "@/components/ui/Skeleton";

export default function RouteLoading() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <RouteSkeleton preset="kpis-cards" />
    </div>
  );
}
