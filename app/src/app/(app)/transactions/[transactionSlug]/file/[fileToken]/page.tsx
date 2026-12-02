"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import useSWR from "swr";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Skeleton } from "@/components/ui/Skeleton";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
import { MotionRouteReveal, RubberBand } from "@/components/motion";

export default function TransactionFileViewerPage() {
  const { fileToken } = useParams<{ transactionSlug: string; fileToken: string }>();
  const { data, isLoading, error, mutate } = useSWR<{
    file: { fileName: string; mimeType: string; dataUrl: string; createdAt: string };
  }>(`/api/files/${encodeURIComponent(fileToken)}`);

  return (
    <PageIntro className="max-w-3xl mx-auto space-y-8">
      <PageSection stage="header">
        <PageHeader
          eyebrow="Vault Receipt"
          title="Attachment Viewer"
          subtitle={data?.file.fileName ?? "Encrypted transaction file preview"}
          actions={
            <Link href="/transactions">
              <Button size="sm" variant="secondary" leftIcon={<MaterialIcon name="arrow_back" size={20} />}>
                Back to Ledger
              </Button>
            </Link>
          }
        />
      </PageSection>
      {isLoading && !data ? (
        <Skeleton className="h-72 w-full rounded-[var(--ea-radius-lg)]" />
      ) : error ? (
        <SurfaceErrorState
          message={error instanceof Error ? error.message : "Could not decrypt attachment"}
          onRetry={() => void mutate()}
        />
      ) : !data?.file.dataUrl ? (
        <EmptyState
          illustration="vault"
          title="Attachment unavailable"
          description="The requested receipt file could not be found."
        />
      ) : (
        <MotionRouteReveal principle="slow-in-slow-out">
          <PageSection stage="section">
            <RubberBand axis="y" maxStretch={20}>
              <Card>
                <CardHeader
                  title={data.file.fileName}
                  subtitle={data.file.mimeType}
                />
                <div className="mt-4 overflow-hidden rounded-[var(--ea-radius-md)] border border-[var(--ea-border)]">
                  {data.file.mimeType.startsWith("image/") ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={data.file.dataUrl} alt={data.file.fileName} className="max-h-[70dvh] w-full object-contain" />
                  ) : (
                    <iframe title={data.file.fileName} src={data.file.dataUrl} className="h-[70dvh] w-full" />
                  )}
                </div>
              </Card>
            </RubberBand>
          </PageSection>
        </MotionRouteReveal>
      )}
    </PageIntro>
  );
}
