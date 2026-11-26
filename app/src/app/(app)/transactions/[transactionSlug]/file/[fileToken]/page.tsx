"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import useSWR from "swr";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";

export default function TransactionFileViewerPage() {
  const { fileToken } = useParams<{ transactionSlug: string; fileToken: string }>();
  const { data } = useSWR<{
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
      <Card>
        <CardHeader
          title={data?.file.fileName ?? "Loading attachment..."}
          subtitle={data?.file.mimeType}
        />
        {data?.file.dataUrl ? (
          <div className="mt-4 overflow-hidden rounded-[var(--ea-radius-md)] border border-[var(--ea-border)]">
            {data.file.mimeType.startsWith("image/") ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={data.file.dataUrl} alt={data.file.fileName} className="max-h-[70dvh] w-full object-contain" />
            ) : (
              <iframe title={data.file.fileName} src={data.file.dataUrl} className="h-[70dvh] w-full" />
            )}
          </div>
        ) : null}
      </Card>
    </PageIntro>
  );
}
