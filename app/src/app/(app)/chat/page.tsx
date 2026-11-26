"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import useSWR from "swr";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion, useReducedMotion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { useVoiceRecognition } from "@/hooks/useVoiceRecognition";
import { apiFetch } from "@/lib/client-api";
import { toMonthKey } from "@/lib/dateUtils";
import {
  fadeIn,
  listItem,
  MOTION,
  resolveMotionVariant,
  scaleIn,
  slideInRight,
  staggerFast,
} from "@/lib/motion";
import { cn } from "@/lib/utils";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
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

const PRESET_PROMPTS: Array<{ label: string; prompt: string }> = [
  {
    label: "Summary",
    prompt: "Give me an executive summary of my current month cash flow, savings rate, and Health Score.",
  },
  {
    label: "Expense",
    prompt: "Analyze my top expense categories this month and propose concrete adjustments.",
  },
  {
    label: "Rating",
    prompt: "Break down my 5 Financial Health Score pillars and identify the fastest way to improve my score.",
  },
  {
    label: "Report",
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

export default function ChatCoachPage() {
  const reduced = useReducedMotion();
  const { user, currency, locale } = useApp();
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"interactive" | "silent">("interactive");
  const [streamingReply, setStreamingReply] = useState("");
  const [sending, setSending] = useState(false);
  const [attachmentContext, setAttachmentContext] = useState<{
    name: string;
    summary: string;
  } | null>(null);
  const [pendingSilentProposal, setPendingSilentProposal] = useState<ProposedAction | null>(null);
  const [handledMessageIds, setHandledMessageIds] = useState<Set<number>>(new Set());

  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollBottomRef = useRef<HTMLDivElement>(null);

  const { data, mutate } = useSWR<{ messages: ChatMessageItem[]; aiConfigured: boolean }>(
    user ? "/api/chat/history?sessionId=default" : null
  );

  const voice = useVoiceRecognition((transcript) => {
    setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  const messages = data?.messages ?? [];

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      scrollBottomRef.current?.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "end",
      });
    });
    return () => window.cancelAnimationFrame(id);
  }, [messages.length, streamingReply, pendingSilentProposal, reduced]);

  function stopStreaming() {
    abortRef.current?.abort();
    abortRef.current = null;
    setSending(false);
  }

  async function handleConfirmProposal(proposal: ProposedAction, msgId?: number) {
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
      toast.success(
        proposal.action === "log_transaction"
          ? "Confirmed & logged transaction"
          : proposal.action === "set_budget"
            ? "Confirmed & saved budget guardrail"
            : "Confirmed goal contribution"
      );
      if (msgId !== undefined) {
        setHandledMessageIds((prev) => new Set(prev).add(msgId));
      } else {
        setPendingSilentProposal(null);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not execute action");
    }
  }

  async function sendPrompt(promptText: string) {
    if (!user || !promptText.trim() || sending) return;

    const fullPrompt = attachmentContext
      ? `${promptText}\n\n<attachment_data name="${attachmentContext.name}">${attachmentContext.summary}</attachment_data>`
      : promptText;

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
        toast.info("Parsed in Silent mode — confirm below to store.");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Silent parse failed");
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

    // eslint-disable-next-line react-hooks/purity
    const userMsg: ChatMessageItem = { id: Date.now(), role: "user", content: promptText };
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
        setStreamingReply("Unable to reach EasyAssets Coach right now.");
      } else {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          accumulated += decoder.decode(value, { stream: true });
          setStreamingReply(accumulated);
        }
      }
      setAttachmentContext(null);
      await mutate();
      setStreamingReply("");
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        toast.info("Stopped generation");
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
    if (!text) return;
    setInput("");
    await sendPrompt(text);
  }

  async function handleClear() {
    await apiFetch("/api/chat/history?sessionId=default", { method: "DELETE" });
    setPendingSilentProposal(null);
    mutate();
  }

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
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={data?.aiConfigured === false ? "amber" : "emerald"} dot>
              {data?.aiConfigured === false ? "AI Not Configured" : "Live Streaming"}
            </Badge>
            <Badge tone={mode === "silent" ? "amber" : "primary"}>
              {mode === "silent" ? "Mode: Silent (Storage Only)" : "Mode: Coach (Interactive)"}
            </Badge>
          </div>
        }
        subtitle="Grounded in your behavioral ledger, category budgets, goals, and FIRE profile."
        actions={
          <>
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
              <Button
                size="sm"
                variant="ghost"
                onClick={handleClear}
                leftIcon={<MaterialIcon name="delete" size={20} />}
              >
                Clear thread
              </Button>
            ) : null}
          </>
        }
      />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to converse with EasyAssets AI Coach">
          <></>
        </GuestGuard>
      ) : null}

      <motion.div
        variants={resolveMotionVariant(staggerFast, reduced, "opacity")}
        initial="hidden"
        animate="visible"
        className="flex flex-wrap items-center gap-2"
      >
        {PRESET_PROMPTS.map((preset) => (
          <motion.button
            key={preset.label}
            variants={resolveMotionVariant(listItem, reduced, "opacity")}
            whileTap={reduced || !user || sending ? undefined : { scale: 0.96 }}
            transition={MOTION.springs.snappy}
            type="button"
            disabled={!user || sending}
            onClick={() => {
              setMode("interactive");
              void sendPrompt(preset.prompt);
            }}
            className="h-9 rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3.5 text-xs font-semibold text-[var(--ea-ink)] hover:border-[var(--ea-border-interactive)] hover:bg-[var(--ea-surface-hover)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer disabled:opacity-45 transition-colors"
          >
            {preset.label}
          </motion.button>
        ))}
      </motion.div>

      <Card className="flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-4 overflow-y-auto max-h-[54dvh] pr-1">
          {messages.length === 0 && !streamingReply ? (
            <div className="py-10 text-center space-y-5">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--radius-control)] border border-primary/20 bg-primary/10 text-[var(--ea-primary-text)]">
                <MaterialIcon name="auto_awesome" size={24} />
              </div>
              <div className="space-y-1">
                <h2 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">
                  Ask EasyAssets Coach anything
                </h2>
                <p className="text-xs text-[var(--ea-ink-muted)]">
                  Switch to Silent Storage mode to quickly parse and confirm transactions without commentary.
                </p>
              </div>
              <motion.div
                variants={resolveMotionVariant(staggerFast, reduced, "opacity")}
                initial="hidden"
                animate="visible"
                className="flex flex-wrap justify-center gap-2.5 max-w-2xl mx-auto"
              >
                {PRESET_PROMPTS.map((q) => (
                  <motion.button
                    key={q.label}
                    variants={resolveMotionVariant(listItem, reduced, "opacity")}
                    whileTap={reduced || !user || sending ? undefined : { scale: 0.98 }}
                    transition={MOTION.springs.snappy}
                    type="button"
                    disabled={!user || sending}
                    onClick={() => void sendPrompt(q.prompt)}
                    className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/60 px-3.5 py-2.5 text-xs font-medium text-[var(--ea-ink)] hover:border-[var(--ea-border-interactive)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {q.prompt}
                  </motion.button>
                ))}
              </motion.div>
            </div>
          ) : (
            <>
              {messages.map((m) => {
                const { cleanText, proposal } =
                  m.role === "assistant"
                    ? extractProposedAction(m.content)
                    : { cleanText: m.content, proposal: null };
                const alreadyHandled = handledMessageIds.has(m.id);

                return (
                  <div key={m.id} className="space-y-2">
                    <motion.div
                      variants={resolveMotionVariant(
                        m.role === "user" ? slideInRight : fadeIn,
                        reduced,
                        "opacity"
                      )}
                      initial="hidden"
                      animate="visible"
                      className={
                        m.role === "user"
                          ? "ml-auto max-w-[82%] rounded-[var(--ea-radius-md)] bg-primary px-4 py-3 text-sm text-white"
                          : "mr-auto max-w-[86%] rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/60 px-4 py-3 text-sm text-[var(--ea-ink)] prose prose-sm dark:prose-invert"
                      }
                    >
                      {m.role === "user" ? (
                        <span>{cleanText}</span>
                      ) : (
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{cleanText}</ReactMarkdown>
                      )}
                    </motion.div>

                    {proposal && !alreadyHandled ? (
                      <motion.div
                        variants={resolveMotionVariant(scaleIn, reduced, "opacity")}
                        initial="hidden"
                        animate="visible"
                        transition={MOTION.springs.gentle}
                        className="mr-auto max-w-[86%] rounded-[var(--ea-radius-md)] border border-primary/30 bg-primary/8 p-3.5 flex flex-wrap items-center justify-between gap-3"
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
                          <Button
                            size="sm"
                            onClick={() => void handleConfirmProposal(proposal, m.id)}
                            leftIcon={<MaterialIcon name="check_circle" size={20} />}
                          >
                            Confirm &amp; Write
                          </Button>
                        </div>
                      </motion.div>
                    ) : null}
                  </div>
                );
              })}

              {streamingReply ? (
                <motion.div
                  variants={resolveMotionVariant(fadeIn, reduced, "opacity")}
                  initial="hidden"
                  animate="visible"
                  className="mr-auto max-w-[86%] rounded-[var(--ea-radius-md)] border border-primary/30 bg-[var(--ea-surface-2)]/60 px-4 py-3 text-sm text-[var(--ea-ink)] prose prose-sm dark:prose-invert"
                >
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {extractProposedAction(streamingReply).cleanText}
                  </ReactMarkdown>
                  {sending && !reduced ? (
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

          {pendingSilentProposal ? (
            <motion.div
              variants={resolveMotionVariant(scaleIn, reduced, "opacity")}
              initial="hidden"
              animate="visible"
              transition={MOTION.springs.gentle}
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
                <Button
                  size="sm"
                  onClick={() => void handleConfirmProposal(pendingSilentProposal)}
                  leftIcon={<MaterialIcon name="check_circle" size={20} />}
                >
                  Confirm &amp; Store
                </Button>
              </div>
            </motion.div>
          ) : null}
          <div ref={scrollBottomRef} aria-hidden="true" />
        </div>

        <div className="space-y-2.5 pt-3 border-t border-[var(--ea-divider)]">
          {attachmentContext ? (
            <div className="inline-flex items-center gap-2 rounded-[var(--radius-control)] border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-[var(--ea-ink)]">
              <MaterialIcon name="attach_file" size={20} className="!text-[16px] !w-4 !h-4 text-[var(--ea-primary-text)]" />
              <span>{attachmentContext.name}</span>
              <button
                type="button"
                aria-label="Remove attachment"
                onClick={() => setAttachmentContext(null)}
                className="text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] cursor-pointer"
              >
                <MaterialIcon name="close" size={20} className="!text-[16px] !w-4 !h-4" />
              </button>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <button
              type="button"
              disabled={!user || sending}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach receipt or CSV"
              title="Attach receipt image or CSV"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:border-[var(--ea-border-strong)] active:scale-[0.97] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer disabled:opacity-45"
            >
              <MaterialIcon name="attach_file" size={20} />
            </button>

            <button
              type="button"
              disabled={!user || !voice.supported || sending}
              onClick={() =>
                voice.listening
                  ? voice.stop()
                  : voice.start(locale === "bn" ? "bn-BD" : "en-US")
              }
              aria-label={voice.listening ? "Stop voice input" : "Start voice input"}
              title={voice.supported ? "Voice input" : "Voice recognition unsupported in this browser"}
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-control)] border active:scale-[0.97] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer disabled:opacity-45",
                voice.listening
                  ? "border-accent-rose bg-accent-rose/15 text-[var(--ea-rose-text)] animate-pulse"
                  : "border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:border-[var(--ea-border-strong)]"
              )}
            >
              <MaterialIcon name="mic" size={20} />
            </button>

            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={!user || sending}
              placeholder={
                !user
                  ? "Sign in to chat with Coach"
                  : mode === "silent"
                    ? 'Silent mode: e.g. "Spent 650 on lunch today"'
                    : "Ask about budgets, FIRE timelines, or cash flow..."
              }
            />

            {sending ? (
              <Button
                type="button"
                variant="danger"
                size="md"
                className="h-12"
                onClick={stopStreaming}
                leftIcon={<MaterialIcon name="stop_circle" size={20} />}
              >
                Stop
              </Button>
            ) : (
              <Button
                type="submit"
                size="md"
                className="h-12"
                disabled={!user || !input.trim()}
                leftIcon={<MaterialIcon name="send" size={20} />}
              >
                Send
              </Button>
            )}
          </form>
        </div>
      </Card>
    </PageIntro>
  );
}
