"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  CheckIcon,
  ClipboardDocumentIcon,
  ComputerDesktopIcon,
  DevicePhoneMobileIcon,
  DeviceTabletIcon,
} from "@heroicons/react/24/outline";
import {
  BLOCK_CATEGORIES,
  BLOCK_MANIFEST,
  buildBlockCopySnippet,
  getBlockPageUsage,
  type BlockCategory,
  type BlockStatus,
  type PropSpec,
} from "@/blocks";
import en from "@/locales/en.json";
import { cn } from "@/lib/utils";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { SmoothScroll } from "@/components/ui/SmoothScroll";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";

type ViewportFrame = "desktop" | "tablet" | "mobile";

const VIEWPORT_WIDTHS: Record<ViewportFrame, { label: string; sizeText: string; className: string }> = {
  desktop: { label: "Desktop", sizeText: "1440", className: "w-full" },
  tablet: { label: "Tablet", sizeText: "834", className: "w-full max-w-3xl mx-auto" },
  mobile: { label: "Mobile", sizeText: "390", className: "w-full max-w-sm mx-auto" },
};

const STATUS_FILTERS: ReadonlyArray<"all" | BlockStatus> = ["all", "live", "preview", "planned"];

const STATUS_BADGE_TONE: Record<BlockStatus, "emerald" | "primary" | "neutral"> = {
  live: "emerald",
  preview: "primary",
  planned: "neutral",
};

export default function BlocksCataloguePage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | BlockCategory>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | BlockStatus>("all");
  const [selectedId, setSelectedId] = useState<string>(BLOCK_MANIFEST[0]?.meta.id ?? "button");
  const [viewport, setViewport] = useState<ViewportFrame>("desktop");
  const [propOverrides, setPropOverrides] = useState<Record<string, Record<string, unknown>>>({});
  const [jsonErrors, setJsonErrors] = useState<Record<string, string>>({});
  const [jsonDrafts, setJsonDrafts] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const idParam = params.get("id");
    if (idParam && BLOCK_MANIFEST.some((item) => item.meta.id === idParam)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedId(idParam);
    }
  }, []);

  const selectBlock = (id: string) => {
    setSelectedId(id);
    setJsonErrors({});
    setJsonDrafts({});
    if (typeof window !== "undefined") {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set("id", id);
      window.history.replaceState({}, "", nextUrl.toString());
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BLOCK_MANIFEST.filter((entry) => {
      if (category !== "all" && entry.meta.category !== category) return false;
      if (statusFilter !== "all" && entry.meta.status !== statusFilter) return false;
      if (!q) return true;
      return (
        entry.meta.id.toLowerCase().includes(q) ||
        entry.meta.name.toLowerCase().includes(q) ||
        entry.meta.summary.toLowerCase().includes(q) ||
        entry.meta.keywords.some((kw) => kw.toLowerCase().includes(q))
      );
    });
  }, [query, category, statusFilter]);

  const selectedEntry = useMemo(
    () =>
      BLOCK_MANIFEST.find((entry) => entry.meta.id === selectedId) ??
      filtered[0] ??
      BLOCK_MANIFEST[0],
    [selectedId, filtered]
  );

  const activeProps = useMemo(() => {
    if (!selectedEntry) return {};
    return {
      ...selectedEntry.meta.defaultProps,
      ...(propOverrides[selectedEntry.meta.id] ?? {}),
    };
  }, [selectedEntry, propOverrides]);

  const statusCounts = useMemo(() => {
    const counts: Record<BlockStatus, number> = { live: 0, preview: 0, planned: 0 };
    for (const item of BLOCK_MANIFEST) {
      counts[item.meta.status] += 1;
    }
    return counts;
  }, []);

  const codeSnippet = useMemo(() => {
    if (!selectedEntry) return "";
    return buildBlockCopySnippet(selectedEntry.meta, selectedEntry.importName, activeProps);
  }, [selectedEntry, activeProps]);

  const updateProp = (propName: string, nextValue: unknown) => {
    if (!selectedEntry) return;
    const id = selectedEntry.meta.id;
    setPropOverrides((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] ?? {}),
        [propName]: nextValue,
      },
    }));
  };

  const loadPreset = (preset: Record<string, unknown>) => {
    if (!selectedEntry) return;
    setJsonErrors({});
    setJsonDrafts({});
    setPropOverrides((prev) => ({
      ...prev,
      [selectedEntry.meta.id]: { ...preset },
    }));
  };

  const handleCopyCode = async () => {
    if (!selectedEntry || typeof navigator === "undefined" || !navigator.clipboard) return;
    await navigator.clipboard.writeText(codeSnippet);
    setCopiedId(selectedEntry.meta.id);
    toast.success(`${en.blocks.copied}: ${selectedEntry.meta.name}`);
    window.setTimeout(() => setCopiedId((prev) => (prev === selectedEntry.meta.id ? null : prev)), 1600);
  };

  const activeUsage = selectedEntry ? getBlockPageUsage(selectedEntry.meta.id) : [];

  return (
    <SmoothScroll strategy="native">
      <div className="relative min-h-dvh bg-[var(--ea-bg)] text-[var(--ea-ink)]">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 h-[360px] opacity-40"
          style={{
            background:
              "radial-gradient(65% 100% at 50% 0%, var(--ea-gold-glow), transparent 75%)",
          }}
        />
        <header
          data-app-header="true"
          className="sticky top-0 z-30 h-16 border-b border-[var(--ea-gold-border)] bg-[var(--ea-surface)] px-4 sm:px-6 flex items-center justify-between gap-4 shadow-[var(--ea-elev-1)]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" aria-label="EasyAssets Home" className="shrink-0">
              <EasyAssetsLogo size={28} />
            </Link>
            <Badge tone="primary" dot>
              {BLOCK_MANIFEST.length} registered blocks
            </Badge>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/motion-lab">
              <Button size="sm" variant="ghost">
                Motion Lab
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="sm" variant="secondary">
                Open App
              </Button>
            </Link>
          </div>
        </header>

        <main id="blocks-main" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="space-y-1.5 max-w-2xl">
              <p className="ea-eyebrow text-[var(--ea-primary-text)]">
                {en.blocks.catalogueEyebrow}
              </p>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight">
                {en.blocks.catalogueHeadline}
              </h1>
              <p className="text-sm text-[var(--ea-ink-secondary)]">
                {en.blocks.catalogueSubtitle} · {statusCounts.live} live in product routes,{" "}
                {filtered.length} visible below.
              </p>
            </div>
            <div className="w-full md:w-80">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                clearable
                onClear={() => setQuery("")}
                placeholder={en.blocks.searchPlaceholder}
                leftAdornment={<AppIcon name="search" size={16} />}
              />
            </div>
          </div>

          {/* Filter strips */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
              {(["all", ...BLOCK_CATEGORIES] as const).map((cat) => {
                const active = category === cat;
                const count =
                  cat === "all"
                    ? BLOCK_MANIFEST.length
                    : BLOCK_MANIFEST.filter((b) => b.meta.category === cat).length;
                if (cat !== "all" && count === 0) return null;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(cat)}
                    className={cn(
                      "ea-focus-outline rounded-[var(--radius-pill)] border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                      active
                        ? "border-primary bg-primary text-white"
                        : "border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)]"
                    )}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
              {STATUS_FILTERS.map((st) => {
                const active = statusFilter === st;
                const count = st === "all" ? BLOCK_MANIFEST.length : statusCounts[st];
                return (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(st)}
                    className={cn(
                      "ea-focus-outline rounded-[var(--radius-pill)] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "border-[var(--ea-border-interactive)] bg-primary/10 text-[var(--ea-primary-text)]"
                        : "border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)]"
                    )}
                  >
                    {st} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Catalogue directory + single active workbench */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[310px_1fr] lg:items-start">
            <aside aria-label="Block index" className="lg:sticky lg:top-20">
              <Card className="p-2 max-h-[72dvh] overflow-y-auto space-y-1">
                {filtered.length === 0 ? (
                  <p className="p-4 text-center text-xs text-[var(--ea-ink-muted)]">
                    No blocks match &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  filtered.map((entry) => {
                    const isSelected = selectedEntry?.meta.id === entry.meta.id;
                    const usageCount = getBlockPageUsage(entry.meta.id).length;
                    return (
                      <button
                        key={entry.meta.id}
                        type="button"
                        onClick={() => selectBlock(entry.meta.id)}
                        aria-current={isSelected ? "true" : undefined}
                        className={cn(
                          "ea-focus-outline flex w-full items-start justify-between gap-2 rounded-[var(--ea-radius-md)] px-3 py-2.5 text-left transition-colors cursor-pointer",
                          isSelected
                            ? "bg-primary/10 text-[var(--ea-ink)] ring-1 ring-primary/35"
                            : "hover:bg-[var(--ea-surface-hover)] text-[var(--ea-ink-secondary)]"
                        )}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-[var(--ea-ink)]">
                              {entry.meta.name}
                            </span>
                            <span className="font-mono text-[length:var(--text-caption)] text-[var(--ea-ink-muted)]">
                              #{entry.meta.id}
                            </span>
                          </div>
                          <p className="truncate text-xs text-[var(--ea-ink-muted)]">
                            {entry.meta.category} · {usageCount}{" "}
                            {usageCount === 1 ? "route" : "routes"}
                          </p>
                        </div>
                        <Badge tone={STATUS_BADGE_TONE[entry.meta.status]}>
                          {entry.meta.status}
                        </Badge>
                      </button>
                    );
                  })
                )}
              </Card>
            </aside>

            {selectedEntry ? (
              <section aria-label={`Workbench for ${selectedEntry.meta.name}`} className="space-y-5 min-w-0">
                <Card className="p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--ea-divider)] pb-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-heading text-xl font-bold text-[var(--ea-ink)]">
                          {selectedEntry.meta.name}
                        </h2>
                        <Badge tone={STATUS_BADGE_TONE[selectedEntry.meta.status]}>
                          {selectedEntry.meta.status}
                        </Badge>
                        <Badge tone="neutral">{selectedEntry.meta.frame}</Badge>
                        <Badge tone="primary">{selectedEntry.meta.category}</Badge>
                      </div>
                      <p className="text-sm text-[var(--ea-ink-secondary)]">
                        {selectedEntry.meta.summary}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[var(--ea-ink-muted)]">
                        <span className="font-semibold text-[var(--ea-ink-secondary)]">
                          {en.blocks.usedByPages.replace("{count}", String(activeUsage.length))}:
                        </span>
                        {activeUsage.length > 0 ? (
                          activeUsage.map((u) => (
                            <Link
                              key={u.route}
                              href={u.route}
                              className="rounded-full border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-2.5 py-0.5 text-xs font-medium text-[var(--ea-primary-text)] hover:underline"
                            >
                              {u.label} ({u.route})
                            </Link>
                          ))
                        ) : (
                          <span>Catalogue showcase only</span>
                        )}
                      </div>
                    </div>

                    {/* Viewport width switcher */}
                    <div
                      role="group"
                      aria-label="Preview viewport width"
                      className="inline-flex items-center gap-1 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] p-1 shrink-0"
                    >
                      {(
                        [
                          { key: "desktop", Icon: ComputerDesktopIcon },
                          { key: "tablet", Icon: DeviceTabletIcon },
                          { key: "mobile", Icon: DevicePhoneMobileIcon },
                        ] as const
                      ).map(({ key, Icon }) => {
                        const active = viewport === key;
                        const preset = VIEWPORT_WIDTHS[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setViewport(key)}
                            className={cn(
                              "ea-focus-outline inline-flex items-center gap-1 rounded-[var(--ea-radius-sm)] px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                              active
                                ? "bg-primary text-white"
                                : "text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)]"
                            )}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{preset.sizeText}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Single live block preview frame */}
                  <div className="rounded-[var(--ea-radius-lg)] border border-[var(--ea-border)] bg-[var(--ea-bg)] p-4 sm:p-6 overflow-x-auto">
                    <div
                      data-preview-viewport={viewport}
                      className={cn("transition-all duration-200", VIEWPORT_WIDTHS[viewport].className)}
                    >
                      <BlockRenderer
                        descriptor={{ id: selectedEntry.meta.id, props: activeProps }}
                        preview
                      />
                    </div>
                  </div>
                </Card>

                {/* Auto-generated PropSpec playground + copy-paste snippet */}
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                  <Card className="p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ea-divider)] pb-3">
                      <div>
                        <h3 className="font-heading text-sm font-bold text-[var(--ea-ink)]">
                          Props Playground
                        </h3>
                        <p className="text-xs text-[var(--ea-ink-muted)]">
                          Generated directly from <code className="font-mono">{selectedEntry.meta.id}.meta.ts</code>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => loadPreset(selectedEntry.meta.defaultProps)}
                        >
                          Reset
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => loadPreset(selectedEntry.meta.example)}
                        >
                          Load Example
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {selectedEntry.meta.props.map((spec) => (
                        <PropSpecControl
                          key={spec.name}
                          spec={spec}
                          value={activeProps[spec.name]}
                          draft={jsonDrafts[spec.name]}
                          error={jsonErrors[spec.name]}
                          onChange={(next) => updateProp(spec.name, next)}
                          onJsonChange={(raw) => {
                            setJsonDrafts((prev) => ({ ...prev, [spec.name]: raw }));
                            try {
                              const parsed = JSON.parse(raw);
                              setJsonErrors((prev) => {
                                const copy = { ...prev };
                                delete copy[spec.name];
                                return copy;
                              });
                              updateProp(spec.name, parsed);
                            } catch {
                              setJsonErrors((prev) => ({
                                ...prev,
                                [spec.name]: "Invalid JSON syntax",
                              }));
                            }
                          }}
                        />
                      ))}
                    </div>
                  </Card>

                  <Card className="p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 border-b border-[var(--ea-divider)] pb-3">
                        <div>
                          <h3 className="font-heading text-sm font-bold text-[var(--ea-ink)]">
                            Copy-Paste TSX
                          </h3>
                          <p className="text-xs text-[var(--ea-ink-muted)]">
                            Import path: <code className="font-mono">@/components/blocks/{selectedEntry.meta.id}</code>
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={handleCopyCode}
                          leftIcon={
                            copiedId === selectedEntry.meta.id ? (
                              <CheckIcon className="h-4 w-4" />
                            ) : (
                              <ClipboardDocumentIcon className="h-4 w-4" />
                            )
                          }
                        >
                          {copiedId === selectedEntry.meta.id ? en.blocks.copied : en.blocks.copyCode}
                        </Button>
                      </div>
                      <pre className="max-h-96 overflow-auto rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-sunken)] p-4 text-xs font-mono leading-relaxed text-[var(--ea-ink-secondary)]">
                        <code>{codeSnippet}</code>
                      </pre>
                    </div>
                    <p className="text-xs text-[var(--ea-ink-muted)]">
                      Since v{selectedEntry.meta.since} · Keywords:{" "}
                      {selectedEntry.meta.keywords.join(", ")}
                    </p>
                  </Card>
                </div>
              </section>
            ) : null}
          </div>
        </main>
      </div>
    </SmoothScroll>
  );
}

function PropSpecControl({
  spec,
  value,
  draft,
  error,
  onChange,
  onJsonChange,
}: {
  spec: PropSpec;
  value: unknown;
  draft?: string;
  error?: string;
  onChange: (next: unknown) => void;
  onJsonChange: (raw: string) => void;
}) {
  if (spec.kind === "boolean") {
    return (
      <Toggle
        label={spec.label}
        checked={Boolean(value ?? spec.default)}
        onChange={(checked) => onChange(checked)}
      />
    );
  }

  if (spec.kind === "select") {
    const current = String(value ?? spec.default);
    return (
      <label className="block space-y-1.5">
        <span className="block text-xs font-semibold text-[var(--ea-ink-secondary)]">
          {spec.label}
        </span>
        <select
          value={current}
          onChange={(e) => onChange(e.target.value)}
          className="ea-focus-outline h-10 w-full rounded-[var(--radius-control)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)] px-3 text-sm text-[var(--ea-ink)]"
        >
          {spec.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  if (spec.kind === "number") {
    const numVal = typeof value === "number" ? value : spec.default;
    const min = spec.min ?? 0;
    const max = spec.max ?? 100;
    const step = spec.step ?? 1;
    return (
      <label className="block space-y-1.5">
        <span className="flex items-center justify-between text-xs font-semibold text-[var(--ea-ink-secondary)]">
          <span>{spec.label}</span>
          <span className="font-mono text-[var(--ea-ink)]">{numVal.toLocaleString()}</span>
        </span>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={numVal}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full accent-primary cursor-pointer"
        />
      </label>
    );
  }

  if (spec.kind === "json") {
    const textValue = draft ?? JSON.stringify(value ?? spec.default, null, 2);
    return (
      <label className="block space-y-1.5">
        <span className="flex items-center justify-between text-xs font-semibold text-[var(--ea-ink-secondary)]">
          <span>{spec.label}</span>
          {error ? <span className="text-[var(--ea-rose-text)]">{error}</span> : null}
        </span>
        <textarea
          rows={5}
          value={textValue}
          onChange={(e) => onJsonChange(e.target.value)}
          className="ea-focus-outline w-full rounded-[var(--radius-control)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)] p-2.5 font-mono text-xs text-[var(--ea-ink)]"
        />
      </label>
    );
  }

  return (
    <Input
      label={spec.label}
      value={String(value ?? spec.default)}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
