"use client";

import { useEffect } from "react";

export default function RootGlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[EasyAssets GlobalError]", error.message);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-dvh flex items-center justify-center bg-[#FAF6EC] text-[#18130C] p-6 antialiased">
        <div className="max-w-md w-full rounded-[16px] border border-[#D4A43C]/40 bg-[#FFFDF8] p-8 text-center shadow-sm space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BA173F]">
            Session Protected · Recovery Mode
          </p>
          <h1 className="text-xl font-bold tracking-tight">
            EasyAssets encountered an unexpected error
          </h1>
          <p className="text-sm text-[#473D30]">
            Your encrypted ledger and account balances are safe. Reload the application to continue.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-10 items-center justify-center rounded-[10px] bg-[#966008] px-5 text-sm font-semibold text-white hover:brightness-110 cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
