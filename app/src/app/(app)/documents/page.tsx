"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { DocumentTextIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";

interface VaultDoc {
  id: number;
  fileName: string;
  mimeType: string;
  documentType: string;
  ocrText: string;
  driveFileId: string | null;
  createdAt: string;
}

export default function DocumentsVaultPage() {
  const { user } = useApp();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [documentType, setDocumentType] = useState("receipt");
  const [ocrText, setOcrText] = useState("");

  const { data, mutate } = useSWR<{ documents: VaultDoc[] }>(
    user ? `/api/documents?q=${encodeURIComponent(search)}` : null
  );
  const docs = data?.documents ?? [];

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    await apiFetch("/api/documents", {
      method: "POST",
      body: JSON.stringify({ fileName, documentType, ocrText }),
    });
    toast.success("Document indexed in vault");
    setFileName("");
    setOcrText("");
    setOpen(false);
    mutate();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            AI Document Vault
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            Store receipts, tax certificates, and warranties with instant full-text search.
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)} leftIcon={<PlusIcon className="h-4 w-4" />}>
          Add Document
        </Button>
      </div>

      {!user ? (
        <GuestGuard actionLabel="Sign in to access your encrypted document vault">
          <></>
        </GuestGuard>
      ) : null}

      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search document filenames, OCR notes, or type..."
      />

      {docs.length === 0 ? (
        <EmptyState
          icon={<DocumentTextIcon className="h-6 w-6" />}
          title="Document vault is empty"
          description="Index receipts and statements to query them from EasyAssets Coach."
          actionLabel="Index First Document"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {docs.map((doc) => (
            <Card key={doc.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-bold text-[var(--ea-ink)]">
                  {doc.fileName}
                </h3>
                <Badge tone={doc.driveFileId ? "emerald" : "neutral"}>
                  {doc.driveFileId ? "Drive Synced" : doc.documentType}
                </Badge>
              </div>
              <p className="text-xs text-[var(--ea-ink-secondary)] line-clamp-3">
                {doc.ocrText || "No extracted text preview."}
              </p>
              <p className="text-[11px] text-[var(--ea-ink-muted)]">{doc.createdAt.slice(0, 10)}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Index Vault Document">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Document Name" required value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="Tax-Certificate-2026.pdf" />
          <Input label="Type" value={documentType} onChange={(e) => setDocumentType(e.target.value)} />
          <Input label="Extracted Text / Notes" value={ocrText} onChange={(e) => setOcrText(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Document</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
