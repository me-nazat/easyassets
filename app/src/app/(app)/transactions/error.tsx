"use client";

import dynamic from "next/dynamic";

const RouteErrorView = dynamic(() =>
  import("@/components/layout/RouteErrorView").then((m) => m.RouteErrorView)
);

export default function TransactionsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteErrorView error={error} reset={reset} routeLabel="Transactions ledger" />;
}
