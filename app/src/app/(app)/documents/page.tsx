"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { MOTION } from "@/lib/motion";
import { AnticipationButton, MotionRouteReveal } from "@/components/motion";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { FlowDiagram } from "@/components/illustrations/FlowDiagram";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Skeleton } from "@/components/ui/Skeleton";
import { SurfaceState } from "@/components/ui/SurfaceState";
import { toast } from "@/components/ui/Toast";

interface VaultDoc {
  id: number;
  fileName: string;
  mimeType: string;
  documentType: string;
  ocrText: string;
  driveFileId: string | null;
  createdAt: string;
  matchReason?: string;
}

export default function DocumentsVaultPage() {
  const { user } = useApp();
  const [search, setSearch] = useState("");
  const [aiSearchMode, setAiSearchMode] = useState(false);
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [documentType, setDocumentType] = useState("receipt");
  const [ocrText, setOcrText] = useState("");
  const [mimeType, setMimeType] = useState("application/pdf");
  const [base64Content, setBase64Content] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  const queryUrl = user
    ? `/api/documents?q=${encodeURIComponent(search)}${aiSearchMode ? "&mode=ai" : ""}`
    : null;
  const { data, isLoading, error, mutate } = useSWR<{ documents: VaultDoc[]; aiSearchUsed?: boolean }>(
    queryUrl,
    { keepPreviousData: true }
  );
  const docs = useMemo(() => {
    const rawDocs = data?.documents ?? [];
    const q = search.trim().toLowerCase();
    if (!q || aiSearchMode) return rawDocs;
    const filtered = rawDocs.filter(
      (d) =>
        d.fileName.toLowerCase().includes(q) ||
        d.documentType.toLowerCase().includes(q) ||
        (d.ocrText?.toLowerCase().includes(q) ?? false)
    );
    return filtered.length > 0 || !isLoading ? filtered : rawDocs;
  }, [data?.documents, search, aiSearchMode, isLoading]);

  function handlePickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4_000_000) {
      toast.error("File size exceeds 4 MB limit.");
      return;
    }
    setFileName(file.name);
    setMimeType(file.type || "application/octet-stream");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setBase64Content(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/documents", {
        method: "POST",
        body: JSON.stringify({ fileName, mimeType, documentType, ocrText, base64Content }),
      });
      toast.success("Document indexed in vault");
      setFileName("");
      setOcrText("");
      setBase64Content(undefined);
      setOpen(false);
      mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not index document");
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Automation & Vault"
          title="AI Document Vault"
          subtitle="Upload receipts, certificates, and warranties for natural-language search."
          actions={
            <Button
              size="sm"
              sheen
              onClick={() => setOpen(true)}
              leftIcon={<MaterialIcon name="add" size={20} />}
            >
              Add Document
            </Button>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to access your encrypted document vault">
          <></>
        </GuestGuard>
      ) : null}

      <MotionRouteReveal principle="slow-in-slow-out">
        <FlowDiagram
          title="Encrypted Document Vault Pipeline"
          nodes={[
            { id: "scan", label: "Receipt / Tax PDF", sublabel: "Upload or transaction scan", tone: "primary" },
            { id: "ocr", label: "OCR & Indexing", sublabel: "AI semantic keyword tag", tone: "amber" },
            { id: "vault", label: "Vault & Drive", sublabel: "Encrypted sync storage", tone: "emerald" },
          ]}
        />
      </MotionRouteReveal>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="flex-1">
          <Input
            value={search}
            leftAdornment={<MaterialIcon name="search" size={20} />}
            onChange={(e) => {
              setSearch(e.target.value);
              if (!e.target.value.trim()) setAiSearchMode(false);
            }}
            placeholder='Try natural language: "Laptop receipt from last month" or invoice keywords...'
          />
        </div>
        <AnticipationButton
          onAction={() => {
            setAiSearchMode((prev) => !prev);
            mutate();
          }}
          className={
            aiSearchMode
              ? "inline-flex h-12 items-center gap-2 rounded-[var(--radius-control)] bg-[var(--ea-gold)] px-4 text-sm font-semibold text-[var(--ea-accent-ink)]"
              : "inline-flex h-12 items-center gap-2 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-4 text-sm font-semibold text-[var(--ea-ink)] hover:border-primary/40"
          }
        >
          <MaterialIcon name="auto_awesome" size={20} />
          AI Search
        </AnticipationButton>
      </div>

      <SurfaceState
        loading={isLoading && docs.length === 0}
        error={error}
        isEmpty={docs.length === 0}
        onRetry={() => void mutate()}
        skeleton={
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Skeleton className="h-32 w-full rounded-[var(--ea-radius-lg)]" />
            <Skeleton className="h-32 w-full rounded-[var(--ea-radius-lg)]" />
          </div>
        }
        emptyProps={{
          illustration: "documents",
          icon: <MaterialIcon name="folder" size={20} />,
          title: search ? "No matching vault documents" : "Document vault is empty",
          description: "Scanned transaction receipts auto-collect here, or upload statements to query with AI Search.",
          actionLabel: "Index First Document",
          onAction: () => setOpen(true),
        }}
      >
        <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-12" stagger={MOTION.stagger.cards} layout="position">
          {docs.map((doc, idx) => {
            const span = idx === 0 && docs.length > 1 ? "md:col-span-7" : idx === 1 ? "md:col-span-5" : "md:col-span-6";
            return (
              <MotionListItem key={doc.id} index={idx} stagger={MOTION.stagger.cards} layout="position" className={span}>
                <Card tier={idx === 0 ? "hero" : "standard"} className="space-y-2.5 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-base font-semibold text-[var(--ea-ink)] truncate">
                      {doc.fileName}
                    </h3>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {doc.matchReason ? <Badge tone="primary">{doc.matchReason}</Badge> : null}
                      <Badge tone={doc.driveFileId ? "emerald" : "neutral"}>
                        {doc.driveFileId ? "Drive Synced" : doc.documentType}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--ea-ink-secondary)] line-clamp-3">
                    {doc.ocrText || "No extracted text preview."}
                  </p>
                  <p className="text-[11px] text-[var(--ea-ink-muted)] tabular-nums">{doc.createdAt.slice(0, 10)}</p>
                </Card>
              </MotionListItem>
            );
          })}
        </MotionList>
      </SurfaceState>

      <Modal open={open} onClose={() => setOpen(false)} title="Index Vault Document">
        <form onSubmit={handleCreate} className="space-y-4">
          <label className="block text-xs font-semibold text-[var(--ea-ink-secondary)]">
            Attach File (Optional, syncs to Drive if configured)
            <input
              type="file"
              accept="image/*,application/pdf,.txt,.csv"
              onChange={handlePickFile}
              className="mt-1.5 block w-full text-xs text-[var(--ea-ink-muted)] file:mr-3 file:rounded-[var(--radius-control)] file:border-0 file:bg-primary/15 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[var(--ea-primary-text)] cursor-pointer"
            />
          </label>
          <Input label="Document Name" required value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="Tax-Certificate-2026.pdf" />
          <Input label="Type" value={documentType} onChange={(e) => setDocumentType(e.target.value)} />
          <Input label="Extracted Text / Notes" value={ocrText} onChange={(e) => setOcrText(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Document</Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
