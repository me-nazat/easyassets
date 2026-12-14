"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import useSWR from "swr";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { useVoiceRecognition } from "@/hooks/useVoiceRecognition";
import { apiFetch } from "@/lib/client-api";
import { toMonthKey } from "@/lib/dateUtils";
import { INSTANT_TRANSITION, MOTION, popoverOriginVariants, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { EmptyIllustration } from "@/components/illustrations/EmptyIllustrations";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { MicroBurst, RubberBandScroll, useTactileProps } from "@/components/ui/motion-primitives";
import { MotionTabPanel } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { PeakCompletionBanner } from "@/components/ui/PeakSuccess";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
import { toast } from "@/components/ui/Toast";

interface ChatMessageItem {
  id: number;
  role: "user" | "assistant" | "system";
  content: string;
}

interface ProposedAction {
  action: "log_transaction" | "set_budget" | "contribute_goal";
  label: string;
  payload: Record<string, unknown>;
}

const STARTER_TONE_CLASSES: Record<BadgeTone, string> = {
  primary: "border-primary/20 bg-primary/10 text-[var(--ea-primary-text)]",
  ink: "border-[var(--ea-border-strong)] bg-[var(--ea-ink)] text-[var(--ea-surface)]",
  emerald: "border-accent-emerald/25 bg-accent-emerald/10 text-[var(--ea-emerald-text)]",
  rose: "border-accent-rose/25 bg-accent-rose/10 text-[var(--ea-rose-text)]",
  amber: "border-accent-amber/25 bg-accent-amber/10 text-[var(--ea-amber-text)]",
  neutral: "border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)]",
};

const CAPABILITY_STARTERS: Array<{
  label: string;
  title: string;
  icon: string;
  tone: BadgeTone;
  prompt: string;
}> = [
    {
      label: "Summary",
      title: "Monthly cash-flow summary",
      icon: "monitoring",
      tone: "emerald",
      prompt: "Give me an executive summary of my current month cash flow, savings rate, and Health Score.",
    },
    {
      label: "Where money goes",
      title: "Category burn breakdown",
      icon: "pie_chart",
      tone: "rose",
      prompt: "Analyze my top expense categories this month and propose concrete adjustments.",
    },
    {
      label: "Budget check",
      title: "Health Score & budget pacing",
      icon: "verified",
      tone: "amber",
      prompt: "Break down my 5 Financial Health Score pillars and identify the fastest way to improve my score.",
    },
    {
      label: "Monthly report",
      title: "Draft full wealth brief",
      icon: "summarize",
      tone: "primary",
      prompt: "Draft a concise monthly wealth report covering net worth, goals, recurring commitments, and FIRE progress.",
    },
  ];

function extractProposedAction(rawContent: string): {
  cleanText: string;
  proposal: ProposedAction | null;
} {
  const match = rawContent.match(/<easyassets_action>([\s\S]*?)<\/easyassets_action>/);
  if (!match) return { cleanText: rawContent, proposal: null };
  const cleanText = rawContent.replace(match[0], "").trim();
  try {
    const parsed = JSON.parse(match[1].trim()) as ProposedAction;
    if (parsed && parsed.action && parsed.payload) {
      return { cleanText, proposal: parsed };
    }
  } catch {
    // Ignore malformed action tag
  }
  return { cleanText, proposal: null };
}

function deriveGroundedChips(text: string): string[] {
  const chips: string[] = [];
  if (/budget|cap|limit/i.test(text)) chips.push("Budgets Cited");
  if (/transaction|spend|expense|inflow|৳|bdt|usd/i.test(text)) chips.push("Ledger Figures");
  if (/health|score|runway|pillar/i.test(text)) chips.push("Health Score");
  if (/fire|retirement|compounding/i.test(text)) chips.push("FIRE Trajectory");
  return chips;
}

export default function ChatCoachPage() {
  const { enabled } = useMotionSafe();
  const chipMotion = useTactileProps("chip");
  const { user, currency, locale, t } = useApp();
  const [composerFocused, setComposerFocused] = useState(false);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"interactive" | "silent">("interactive");
  const [streamingReply, setStreamingReply] = useState("");
  const [sending, setSending] = useState(false);
  const [aiOffline, setAiOffline] = useState(false);
  const [chatError, setChatError] = useState<{ message: string; prompt: string } | null>(null);
  const [retryFailures, setRetryFailures] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [attachmentContext, setAttachmentContext] = useState<{
    name: string;
    summary: string;
  } | null>(null);
  const [pendingSilentProposal, setPendingSilentProposal] = useState<ProposedAction | null>(null);
  const [handledMessageIds, setHandledMessageIds] = useState<Set<number>>(new Set());
  const [confirmingKey, setConfirmingKey] = useState<string | null>(null);
  const [confirmBurstSeq, setConfirmBurstSeq] = useState(0);
  const [confirmedActionNote, setConfirmedActionNote] = useState<string | null>(null);
  const [clearingThread, setClearingThread] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollBottomRef = useRef<HTMLDivElement>(null);
  const headerMenuRef = useRef<HTMLDivElement>(null);
  const optimisticIdRef = useRef(-1);

  const { data, isLoading, error, mutate } = useSWR<{ messages: ChatMessageItem[]; aiConfigured: boolean }>(
    user ? "/api/chat/history?sessionId=default" : null
  );

  const voice = useVoiceRecognition((transcript) => {
    setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  const messages = data?.messages ?? [];

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  useEffect(() => {
    if (!headerMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (headerMenuRef.current && !headerMenuRef.current.contains(e.target as Node)) {
        setHeaderMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", onOutside);
    return () => window.removeEventListener("mousedown", onOutside);
  }, [headerMenuOpen]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      scrollBottomRef.current?.scrollIntoView({
        behavior: enabled ? "smooth" : "auto",
        block: "end",
      });
    });
    return () => window.cancelAnimationFrame(id);
  }, [messages.length, streamingReply, pendingSilentProposal, enabled]);

  function stopStreaming() {
    abortRef.current?.abort();
    abortRef.current = null;
    setSending(false);
  }

  async function handleConfirmProposal(proposal: ProposedAction, msgId?: number) {
    const busyKey = msgId !== undefined ? String(msgId) : "silent";
    if (confirmingKey) return;
    setConfirmingKey(busyKey);
    try {
      const payload =
        proposal.action === "set_budget"
          ? { month: Number(toMonthKey().split("-")[1]), year: Number(toMonthKey().split("-")[0]), currency, ...proposal.payload }
          : proposal.payload;

      await apiFetch("/api/chat/confirm", {
        method: "POST",
        body: JSON.stringify({
          action: proposal.action,
          payload,
        }),
      });
      const okMsg =
        proposal.action === "log_transaction"
          ? "Confirmed & logged transaction"
          : proposal.action === "set_budget"
            ? "Confirmed & saved budget guardrail"
            : "Confirmed goal contribution";
      setConfirmBurstSeq((k) => k + 1);
      setConfirmedActionNote(okMsg);
      toast.success(okMsg);
      if (msgId !== undefined) {
        setHandledMessageIds((prev) => new Set(prev).add(msgId));
      } else {
        setPendingSilentProposal(null);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not execute action");
    } finally {
      setConfirmingKey(null);
    }
  }

  async function sendPrompt(promptText: string, clearInput = false) {
    if (!user || !promptText.trim() || sending) return;

    const fullPrompt = attachmentContext
      ? `${promptText}\n\n<attachment_data name="${attachmentContext.name}">${attachmentContext.summary}</attachment_data>`
      : promptText;

    setChatError(null);

    if (mode === "silent") {
      setSending(true);
      try {
        const parsed = await apiFetch<{
          parsed: {
            type: "expense" | "earning";
            amount: number;
            currency: string;
            category: string;
            description: string;
            date: string;
          };
        }>("/api/transactions/nlp", {
          method: "POST",
          body: JSON.stringify({ text: promptText }),
        });
        setPendingSilentProposal({
          action: "log_transaction",
          label: `Store ${parsed.parsed.type}: ${parsed.parsed.currency} ${parsed.parsed.amount} (${parsed.parsed.category})`,
          payload: parsed.parsed,
        });
        setAiOffline(false);
        setRetryFailures(0);
        setCooldownSec(0);
        if (clearInput) setInput("");
        toast.info("Parsed in Silent mode — confirm below to store.");
      } catch (err) {
        const nextFails = retryFailures + 1;
        setRetryFailures(nextFails);
        setCooldownSec(nextFails === 1 ? 10 : 30);
        setAiOffline(true);
        setChatError({
          message: err instanceof Error ? err.message : "Could not reach the AI model right now.",
          prompt: promptText,
        });
        setInput(promptText);
      } finally {
        setAttachmentContext(null);
        setSending(false);
      }
      return;
    }

    setSending(true);
    setStreamingReply("");
    const controller = new AbortController();
    abortRef.current = controller;

    const nextId = optimisticIdRef.current--;
    const userMsg: ChatMessageItem = { id: nextId, role: "user", content: promptText };
    await mutate(
      (prev) => ({
        aiConfigured: prev?.aiConfigured ?? true,
        messages: [...(prev?.messages ?? []), userMsg],
      }),
      false
    );

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        signal: controller.signal,
        body: JSON.stringify({ sessionId: "default", message: fullPrompt }),
      });

      if (!res.ok || !res.body) {
        let errMessage = "Could not reach the AI model right now.";
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson?.error) errMessage = errJson.error;
        } catch {
          // ignore non-JSON error body
        }
        throw new Error(errMessage);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setStreamingReply(accumulated);
      }

      if (!accumulated.trim()) {
        throw new Error("Empty response received from AI Coach.");
      }

      setAiOffline(false);
      setChatError(null);
      setRetryFailures(0);
      setCooldownSec(0);
      if (clearInput) setInput("");
      setAttachmentContext(null);
      await mutate();
      setStreamingReply("");
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        toast.info("Stopped generation");
      } else {
        const nextFails = retryFailures + 1;
        setRetryFailures(nextFails);
        setCooldownSec(nextFails === 1 ? 10 : 30);
        setAiOffline(true);
        setStreamingReply("");
        setChatError({
          message: err instanceof Error ? err.message : "Could not reach the AI model right now.",
          prompt: promptText,
        });
        setInput(promptText);
        // Roll back optimistic bubble cleanly so failed attempts never duplicate messages
        await mutate();
      }
    } finally {
      abortRef.current = null;
      setSending(false);
    }
  }

  async function handleAttachFile(file: File | undefined) {
    if (!file) return;
    if (file.type.startsWith("image/")) {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read image"));
        reader.readAsDataURL(file);
      });
      try {
        const res = await apiFetch<{
          configured: boolean;
          extracted?: { merchant: string; amount: number; currency: string; category: string; date: string };
        }>("/api/transactions/scan", {
          method: "POST",
          body: JSON.stringify({ imageBase64: base64, mimeType: file.type }),
        });
        setAttachmentContext({
          name: file.name,
          summary: res.extracted
            ? JSON.stringify(res.extracted)
            : "Receipt image attached (vision not configured or unstructured).",
        });
        toast.success(`Attached "${file.name}"`);
      } catch {
        setAttachmentContext({ name: file.name, summary: "Image file attached." });
      }
    } else {
      const text = (await file.text()).slice(0, 1500);
      setAttachmentContext({ name: file.name, summary: text });
      toast.success(`Attached "${file.name}"`);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    await sendPrompt(text, true);
  }

  async function handleClear() {
    setHeaderMenuOpen(false);
    setChatError(null);
    setClearingThread(true);
    try {
      await apiFetch("/api/chat/history?sessionId=default", { method: "DELETE" });
      setPendingSilentProposal(null);
      mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to clear thread");
    } finally {
      setClearingThread(false);
    }
  }

  const badgeTone: BadgeTone = !user
    ? "neutral"
    : isLoading && !data
      ? "neutral"
      : data?.aiConfigured === false
        ? "amber"
        : aiOffline || Boolean(error)
          ? "rose"
          : "emerald";
  const badgeLabel = !user
    ? "Sign-in Required"
    : isLoading && !data
      ? "Connecting…"
      : data?.aiConfigured === false
        ? "AI Not Configured"
        : aiOffline || Boolean(error)
          ? "Offline"
          : "Live Streaming";

  return (
    <PageIntro className="space-y-6 flex flex-col min-h-[calc(100dvh-9rem)]">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,.csv,.txt"
        className="hidden"
        onChange={(e) => {
          void handleAttachFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <PageSection stage="header">
        <PageHeader
          eyebrow="Intelligence"
          title="EasyAssets AI Coach"
          badge={
            <Badge tone={badgeTone} dot>
              {badgeLabel}
            </Badge>
          }
          subtitle="Ask questions grounded in your ledger, category budgets, goals, and FIRE plan."
          actions={
            <div className="flex items-center justify-end gap-2 shrink-0 flex-nowrap">
              <SegmentedControl
                layoutId="chat-mode"
                value={mode}
                onChange={setMode}
                options={[
                  { value: "interactive", label: "Interactive" },
                  { value: "silent", label: "Silent Storage" },
                ]}
              />
              {user && messages.length > 0 ? (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={clearingThread}
                    className="hidden lg:inline-flex !h-10 shrink-0"
                    onClick={handleClear}
                    leftIcon={<MaterialIcon name="delete" size={16} />}
                  >
                    Clear thread
                  </Button>
                  <div ref={headerMenuRef} className="relative lg:hidden shrink-0">
                    <IconButton
                      label="More chat actions"
                      variant="outline"
                      aria-expanded={headerMenuOpen}
                      onClick={() => setHeaderMenuOpen((o) => !o)}
                      className="h-10 w-10 text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)]"
                    >
                      <MaterialIcon name="more_horiz" size={20} />
                    </IconButton>
                    <AnimatePresence>
                      {headerMenuOpen ? (
                        <motion.div
                          variants={enabled ? popoverOriginVariants : undefined}
                          initial={enabled ? "hidden" : false}
                          animate={enabled ? "visible" : { opacity: 1, scale: 1 }}
                          exit={enabled ? "exit" : undefined}
                          style={{ transformOrigin: "top right" }}
                          className="absolute right-0 mt-2 w-44 rounded-[var(--ea-radius-md)] ea-surface-elevated p-1.5 z-30"
                        >
                          <button
                            type="button"
                            disabled={clearingThread}
                            onClick={handleClear}
                            className="ea-focus-outline flex w-full items-center gap-2 rounded-[var(--radius-control)] px-3 py-2 text-xs font-medium text-[var(--ea-rose-text)] hover:bg-accent-rose/10 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-[var(--duration-hover)]"
                          >
                            <MaterialIcon name="delete" size={16} />
                            <span>Clear thread</span>
                          </button>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </>
              ) : null}
            </div>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to converse with EasyAssets AI Coach">
          <></>
        </GuestGuard>
      ) : null}

      {/* Three-Zone Layout: Suggestions Rail (4) + Thread & Dock (8) */}
      <div className="flex-1 grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
        {/* Zone 1: Suggestions Rail */}
        <aside className="lg:col-span-4 space-y-3">
          <Card className="h-full space-y-4">
            <div className="space-y-1">
              <span className="ea-type-caption font-semibold text-[var(--ea-primary-text)]">
                Suggested Prompts
              </span>
              <p className="text-xs text-[var(--ea-ink-muted)]">
                Run context-grounded telemetry queries or switch to Silent mode to parse entries.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {CAPABILITY_STARTERS.map((preset, idx) => (
                <motion.button
                  key={preset.label}
                  initial={enabled ? { opacity: 0, y: 10 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={!enabled || !user || sending ? undefined : chipMotion.whileHover}
                  whileTap={!enabled || !user || sending ? undefined : chipMotion.whileTap}
                  transition={enabled ? { ...SPRINGS.snappy, delay: idx * MOTION.stagger.donutSlice } : INSTANT_TRANSITION}
                  type="button"
                  disabled={!user || sending}
                  onClick={() => {
                    setMode("interactive");
                    void sendPrompt(preset.prompt);
                  }}
                  className="ea-focus-outline flex items-start gap-3 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-3.5 text-left hover:border-[var(--ea-border-interactive)] hover:bg-[var(--ea-surface-hover)] cursor-pointer disabled:opacity-45 transition-colors duration-[var(--duration-hover)]"
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] border",
                      STARTER_TONE_CLASSES[preset.tone]
                    )}
                  >
                    <MaterialIcon name={preset.icon} size={20} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--ea-ink)]">{preset.label}</p>
                    <p className="text-[11px] text-[var(--ea-ink-muted)] line-clamp-2 mt-0.5">
                      {preset.title}
                    </p>
                  </div>
                </motion.button>
              ))}
            </div>
          </Card>
        </aside>

        {/* Zone 2 & 3: Streaming Thread + Input Dock */}
        <Card className="lg:col-span-8 flex flex-col justify-between gap-4 min-h-[460px]">
          <RubberBandScroll className="overflow-y-auto max-h-[54dvh] pr-1 flex-1">
            <div
              role="log"
              aria-live="polite"
              aria-relevant="additions text"
              aria-label="AI coach conversation"
              className="space-y-4"
            >
              {error ? (
                <SurfaceErrorState
                  message={error instanceof Error ? error.message : "Could not load conversation thread"}
                  onRetry={() => void mutate()}
                />
              ) : isLoading && !data ? (
                <div className="space-y-3 py-6">
                  <div className="ea-skeleton h-12 w-2/3 ml-auto rounded-[var(--ea-radius-md)]" />
                  <div className="ea-skeleton h-20 w-4/5 rounded-[var(--ea-radius-md)]" />
                  <div className="ea-skeleton h-14 w-3/4 rounded-[var(--ea-radius-md)]" />
                </div>
              ) : messages.length === 0 && !streamingReply ? (
                <div className="py-8 text-center space-y-5">
                  <div className="flex justify-center">
                    <EmptyIllustration kind="chat" size="md" breathe />
                  </div>
                  <div className="space-y-1">
                    <h2 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">
                      Ask EasyAssets Coach anything
                    </h2>
                    <p className="text-xs text-[var(--ea-ink-muted)] max-w-md mx-auto">
                      Select a capability card below or switch to Silent Storage to parse entries directly.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-xl mx-auto text-left">
                    {CAPABILITY_STARTERS.map((q, qIdx) => (
                      <motion.button
                        key={q.label}
                        type="button"
                        disabled={!user || sending}
                        {...chipMotion}
                        onClick={() => void sendPrompt(q.prompt)}
                        className={cn(
                          "ea-focus-outline rounded-[var(--radius-control)] border px-3.5 py-3 text-xs font-medium text-[var(--ea-ink)] hover:border-[var(--ea-border-interactive)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-[var(--duration-hover)]",
                          qIdx === 0
                            ? "border-primary/40 bg-primary/[0.06] ring-1 ring-primary/15"
                            : "border-[var(--ea-border)] bg-[var(--ea-surface-2)]/60"
                        )}
                      >
                        <span className="font-semibold flex items-center justify-between gap-2">
                          <span>{q.label}</span>
                          {qIdx === 0 ? (
                            <Badge tone="primary">Popular</Badge>
                          ) : null}
                        </span>
                        <span className="text-[11px] text-[var(--ea-ink-muted)] line-clamp-2 mt-0.5 block">
                          {q.prompt}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((m) => {
                    const { cleanText, proposal } =
                      m.role === "assistant"
                        ? extractProposedAction(m.content)
                        : { cleanText: m.content, proposal: null };
                    const alreadyHandled = handledMessageIds.has(m.id);
                    const groundedChips =
                      m.role === "assistant" ? deriveGroundedChips(cleanText) : [];

                    return (
                      <div key={m.id} className="space-y-2">
                        <motion.div
                          initial={
                            enabled
                              ? m.role === "user"
                                ? { opacity: 0, x: 16, scale: 0.98 }
                                : { opacity: 0, x: -10, y: 4 }
                              : false
                          }
                          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                          transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                          className={
                            m.role === "user"
                              ? "ml-auto max-w-[84%] rounded-[var(--ea-radius-md)] border border-[var(--ea-champagne-border)] bg-[var(--ea-champagne-soft)] px-4 py-3 text-sm text-[var(--ea-ink)]"
                              : "mr-auto max-w-[90%] rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/60 px-4 py-3 text-sm text-[var(--ea-ink)] space-y-2"
                          }
                        >
                          {groundedChips.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 pb-1">
                              {groundedChips.map((chip) => (
                                <span
                                  key={chip}
                                  className="rounded-[var(--radius-pill)] border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--ea-primary-text)]"
                                >
                                  {chip}
                                </span>
                              ))}
                            </div>
                          ) : null}

                          {m.role === "user" ? (
                            <span>{cleanText}</span>
                          ) : (
                            <div className="prose prose-sm dark:prose-invert max-w-none [&_table]:w-full [&_table]:text-xs [&_th]:border-b [&_th]:border-[var(--ea-divider)] [&_th]:py-1.5 [&_td]:py-1.5 [&_pre]:rounded-[var(--radius-control)] [&_pre]:bg-[var(--ea-surface)] [&_pre]:p-3 [&_pre]:border [&_pre]:border-[var(--ea-border)]">
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>{cleanText}</ReactMarkdown>
                            </div>
                          )}
                        </motion.div>

                        {proposal && !alreadyHandled ? (
                          <motion.div
                            initial={enabled ? { opacity: 0, scale: 0.96 } : false}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
                            className="mr-auto max-w-[90%] rounded-[var(--ea-radius-md)] border border-primary/30 bg-primary/8 p-3.5 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="text-xs">
                              <span className="font-semibold uppercase tracking-[0.14em] text-[var(--ea-primary-text)] block">
                                Proposed Action · Requires Confirmation
                              </span>
                              <span className="font-semibold text-[var(--ea-ink)]">{proposal.label}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  setHandledMessageIds((prev) => new Set(prev).add(m.id))
                                }
                              >
                                Dismiss
                              </Button>
                              <div className="relative inline-flex">
                                <MicroBurst triggerKey={confirmBurstSeq} tone="emerald" radius={18} />
                                <Button
                                  size="sm"
                                  loading={confirmingKey === String(m.id)}
                                  onClick={() => void handleConfirmProposal(proposal, m.id)}
                                  leftIcon={<MaterialIcon name="check_circle" size={20} />}
                                >
                                  Confirm &amp; Write
                                </Button>
                              </div>
                            </div>
                          </motion.div>
                        ) : null}
                      </div>
                    );
                  })}

                  {streamingReply ? (
                    <motion.div
                      initial={enabled ? { opacity: 0 } : false}
                      animate={{ opacity: 1 }}
                      transition={enabled ? { duration: MOTION.durations.hoverLift } : INSTANT_TRANSITION}
                      className="mr-auto max-w-[90%] rounded-[var(--ea-radius-md)] border border-primary/30 bg-[var(--ea-surface-2)]/60 px-4 py-3 text-sm text-[var(--ea-ink)] prose prose-sm dark:prose-invert max-w-none"
                    >
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {extractProposedAction(streamingReply).cleanText}
                      </ReactMarkdown>
                      {sending && enabled ? (
                        <span
                          aria-hidden="true"
                          className="inline-block ml-1 h-4 w-0.5 align-middle bg-primary animate-pulse"
                        />
                      ) : null}
                    </motion.div>
                  ) : sending ? (
                    <div className="mr-auto inline-flex items-center gap-1.5 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/60 px-4 py-3">
                      <span className="h-2 w-2 rounded-full bg-primary animate-bounce" />
                      <span className="h-2 w-2 rounded-full bg-primary animate-bounce [animation-delay:120ms]" />
                      <span className="h-2 w-2 rounded-full bg-primary animate-bounce [animation-delay:240ms]" />
                    </div>
                  ) : null}
                </>
              )}

              {chatError ? (
                <div
                  role="alert"
                  data-chat-error-bubble="true"
                  className="mr-auto max-w-[90%] rounded-[var(--ea-radius-md)] border border-accent-rose/35 bg-accent-rose/10 px-4 py-3 text-sm space-y-2.5"
                >
                  <p className="font-medium text-[var(--ea-rose-text)]">{chatError.message}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={sending || cooldownSec > 0}
                      onClick={() => void sendPrompt(chatError.prompt, true)}
                      leftIcon={<MaterialIcon name="refresh" size={16} />}
                    >
                      {cooldownSec > 0 ? `Retry in ${cooldownSec}s` : "Retry"}
                    </Button>
                    <span className="text-[11px] text-[var(--ea-ink-muted)]">
                      Your message was preserved in the composer.
                    </span>
                  </div>
                </div>
              ) : null}

              {pendingSilentProposal ? (
                <motion.div
                  initial={enabled ? { opacity: 0, scale: 0.96 } : false}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
                  className="rounded-[var(--ea-radius-md)] border border-accent-emerald/35 bg-accent-emerald/10 p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="text-xs">
                    <span className="font-semibold uppercase tracking-[0.14em] text-[var(--ea-emerald-text)] block">
                      Silent Capture Ready
                    </span>
                    <span className="font-semibold text-[var(--ea-ink)]">
                      {pendingSilentProposal.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setPendingSilentProposal(null)}>
                      Discard
                    </Button>
                    <div className="relative inline-flex">
                      <MicroBurst triggerKey={confirmBurstSeq} tone="emerald" radius={18} />
                      <Button
                        size="sm"
                        loading={confirmingKey === "silent"}
                        onClick={() => void handleConfirmProposal(pendingSilentProposal)}
                        leftIcon={<MaterialIcon name="check_circle" size={20} />}
                      >
                        Confirm &amp; Store
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ) : null}
              <PeakCompletionBanner
                show={Boolean(confirmedActionNote)}
                compact
                title={confirmedActionNote ?? ""}
                subtitle="Committed directly to your EasyAssets ledger."
              />
              <div ref={scrollBottomRef} aria-hidden="true" />
            </div>
          </RubberBandScroll>

          {/* Zone 3: Input Dock with Mode Pill & Morphing Send -> Stop Button */}
          <div className="space-y-2.5 pt-3 border-t border-[var(--ea-divider)]">
            <div className="flex flex-wrap items-center justify-between gap-2 overflow-hidden">
              <MotionTabPanel
                panelKey={mode}
                direction={mode === "silent" ? 1 : -1}
              >
                <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ea-ink-secondary)]">
                  <span className={cn("h-1.5 w-1.5 rounded-full", mode === "silent" ? "bg-accent-amber" : "bg-accent-emerald")} />
                  {mode === "silent" ? t("chat.modeSilent") : t("chat.modeCoach")}
                </span>
              </MotionTabPanel>
              {attachmentContext ? (
                <div className="inline-flex items-center gap-2 rounded-[var(--radius-control)] border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-[var(--ea-ink)]">
                  <MaterialIcon name="attach_file" size={20} className="text-[var(--ea-primary-text)]" />
                  <span>{attachmentContext.name}</span>
                  <IconButton
                    label="Remove attachment"
                    onClick={() => setAttachmentContext(null)}
                    className="h-7 w-7 text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)]"
                  >
                    <MaterialIcon name="close" size={20} />
                  </IconButton>
                </div>
              ) : null}
            </div>

            <motion.form
              onSubmit={handleSubmit}
              onFocus={() => setComposerFocused(true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setComposerFocused(false);
                }
              }}
              animate={enabled ? { y: composerFocused ? -2 : 0 } : undefined}
              transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
              className={cn(
                "flex items-center gap-2 rounded-[var(--ea-radius-md)] p-1.5 border transition-colors duration-[var(--duration-hover)]",
                composerFocused
                  ? "border-primary/45 bg-[var(--ea-surface-2)]/55"
                  : "border-transparent"
              )}
            >
              <IconButton
                label="Attach receipt image or CSV"
                aria-label="Attach receipt or CSV"
                variant="secondary"
                disabled={!user || sending}
                onClick={() => fileInputRef.current?.click()}
                className="h-11 w-11 shrink-0"
              >
                <MaterialIcon name="attach_file" size={20} />
              </IconButton>

              <IconButton
                label={voice.listening ? "Stop voice input" : voice.supported ? "Start voice input" : "Voice recognition unsupported in this browser"}
                aria-label={voice.listening ? "Stop voice input" : "Start voice input"}
                variant={voice.listening ? "danger" : "secondary"}
                disabled={!user || !voice.supported || sending}
                onClick={() =>
                  voice.listening
                    ? voice.stop()
                    : voice.start(locale === "bn" ? "bn-BD" : "en-US")
                }
                className={cn("h-11 w-11 shrink-0", voice.listening && "animate-pulse")}
              >
                <MaterialIcon name="mic" size={20} />
              </IconButton>

              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={!user || sending}
                placeholder={
                  !user
                    ? "Sign in to chat with Coach"
                    : mode === "silent"
                      ? "Silent Storage: e.g. 'Spent 450 on coffee yesterday'"
                      : "Ask EasyAssets Coach about spending, budgets, or FIRE..."
                }
              />

              {/* Disabled Send button with spinner during in-flight request + optional Stop control */}
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="submit"
                  size="sm"
                  className="h-11 group"
                  loading={sending}
                  disabled={!user || sending || !input.trim()}
                  leftIcon={
                    <motion.span
                      animate={
                        enabled && composerFocused && input.trim().length > 0
                          ? { rotate: -14, x: 1, y: -1 }
                          : { rotate: 0, x: 0, y: 0 }
                      }
                      transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                      className="inline-flex"
                    >
                      <MaterialIcon name="send" size={20} />
                    </motion.span>
                  }
                >
                  {t("chat.sendMessage")}
                </Button>
                <AnimatePresence mode="popLayout">
                  {sending ? (
                    <motion.div
                      key="stop-btn"
                      initial={enabled ? { opacity: 0, scale: 0.92 } : false}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={enabled ? { opacity: 0, scale: 0.92 } : { opacity: 0 }}
                      transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                    >
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        className="h-11"
                        onClick={stopStreaming}
                        leftIcon={<MaterialIcon name="stop_circle" size={20} />}
                      >
                        {t("chat.stopStreaming")}
                      </Button>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </motion.form>
          </div>
        </Card>
      </div>
    </PageIntro>
  );
}
