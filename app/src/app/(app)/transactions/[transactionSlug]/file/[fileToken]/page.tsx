"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import useSWR from "swr";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";

export default function TransactionFileViewerPage() {
  const { fileToken } = useParams<{ transactionSlug: string; fileToken: string }>();
  const { data } = useSWR<{
    file: { fileName: string; mimeType: string; dataUrl: string; createdAt: string };
  }>(`/api/files/${encodeURIComponent(fileToken)}`);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-xl font-bold text-[var(--ea-ink)]">
          Attachment Viewer
        </h1>
        <Link href="/transactions">
          <Button size="sm" variant="secondary">Back to Ledger</Button>
        </Link>
      </div>
      <Card>
        <CardHeader
          title={data?.file.fileName ?? "Loading attachment..."}
          subtitle={data?.file.mimeType}
        />
        {data?.file.dataUrl ? (
          <div className="mt-4 overflow-hidden rounded-xl border border-[var(--ea-border)]">
            {data.file.mimeType.startsWith("image/") ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={data.file.dataUrl} alt={data.file.fileName} className="max-h-[70dvh] w-full object-contain" />
            ) : (
              <iframe title={data.file.fileName} src={data.file.dataUrl} className="h-[70dvh] w-full" />
            )}
          </div>
        ) : null}
      </Card>
    </div>
  );
}
