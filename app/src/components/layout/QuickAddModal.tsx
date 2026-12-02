"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useAppCore } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { toIsoDate } from "@/lib/dateUtils";
import { useMotionSafe } from "@/lib/motion";
import { registerFrequency } from "@/lib/motion/frequency";
import { PeakEnd, usePeakEnd } from "@/components/motion/PeakEnd";
import { usePerceivedLatency } from "@/components/motion/usePerceivedLatency";
import { Button } from "@/components/ui/Button";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PeakCompletionBanner } from "@/components/ui/PeakSuccess";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { toast } from "@/components/ui/Toast";

const CATEGORIES = [
  "Food",
  "Transport",
  "Housing",
  "Utilities",
  "Shopping",
  "Health",
  "Entertainment",
  "Education",
  "Business",
  "Travel",
  "Salary",
  "Freelance",
  "Dividends",
  "Investment",
  "Other",
];

export interface QuickAddInitialValues {
  editId?: number;
  type?: "expense" | "earning" | "transfer";
  amount?: string | number;
  currency?: string;
  category?: string;
  description?: string;
  date?: string;
}

export function QuickAddModal({
  open,
  onClose,
  onCreated,
  initialValues,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
  initialValues?: QuickAddInitialValues | null;
}) {
  const { enabled } = useMotionSafe({ frequencyKey: "action:quick-add" });
  const peak = usePeakEnd();
  const latency = usePerceivedLatency();
  const { user, currency } = useAppCore();
  const [nlText, setNlText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [type, setType] = useState<"expense" | "earning" | "transfer">("expense");
  const [amount, setAmount] = useState("");
  const [txCurrency, setTxCurrency] = useState(currency);
  const [category, setCategory] = useState("Food");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(toIsoDate());
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const isEditing = Boolean(initialValues?.editId);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFieldError(null);
    setSavedSuccess(false);
    setShakeCount(0);
    setType(initialValues?.type ?? "expense");
    setAmount(initialValues?.amount !== undefined ? String(initialValues.amount) : "");
    setTxCurrency(initialValues?.currency ?? currency);
    setCategory(initialValues?.category ?? "Food");
    setDescription(initialValues?.description ?? "");
    setDate(initialValues?.date ?? toIsoDate());
  }, [open, initialValues, currency]);

  async function handleNlParse() {
    if (!nlText.trim()) return;
    if (!user) {
      toast.error("Sign in to use EasyAssets AI parsing");
      return;
    }
    setParsing(true);
    try {
      const res = await apiFetch<{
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
        body: JSON.stringify({ text: nlText }),
      });
      setType(res.parsed.type);
      setAmount(String(res.parsed.amount || ""));
      setTxCurrency(res.parsed.currency || currency);
      setCategory(
        CATEGORIES.includes(res.parsed.category) ? res.parsed.category : "Other"
      );
      setDescription(res.parsed.description || nlText);
      setDate(res.parsed.date || toIsoDate());
      setFieldError(null);
      toast.success("Parsed into editable form — review before saving.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not parse text");
    } finally {
      setParsing(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) {
      setShakeCount((c) => c + 1);
      toast.error("Sign in to save transactions");
      return;
    }
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setFieldError("Amount must be a positive number.");
      setShakeCount((c) => c + 1);
      return;
    }
    setFieldError(null);
    setSaving(true);
    registerFrequency("action:quick-add");
    try {
      await latency.run(async () => {
        if (initialValues?.editId) {
          await apiFetch(`/api/transactions/${initialValues.editId}`, {
            method: "PATCH",
            body: JSON.stringify({
              type,
              amount: num,
              currency: txCurrency,
              category,
              description,
              date,
            }),
          });
          toast.success("Transaction updated");
        } else {
          await apiFetch("/api/transactions", {
            method: "POST",
            body: JSON.stringify({
              type,
              amount: num,
              currency: txCurrency,
              category,
              description,
              date,
            }),
          });
          toast.success("Transaction logged");
        }
      });
      setAmount("");
      setDescription("");
      setNlText("");
      onCreated?.();
      peak.climax(420);
      setSavedSuccess(true);
      window.setTimeout(() => {
        setSavedSuccess(false);
        peak.reset();
        onClose();
      }, enabled ? 560 : 20);
    } catch (err) {
      setShakeCount((c) => c + 1);
      toast.error(err instanceof Error ? err.message : "Failed to save transaction");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      shakeKey={shakeCount}
      title={isEditing ? "Edit Transaction" : "Quick Log Transaction"}
      description={
        isEditing
          ? "Modify amount, category, date, or description."
          : "Type naturally or review extracted fields before writing to your ledger."
      }
    >
      <div className="space-y-5" data-ttfb={latency.dataTtfb}>
        <PeakEnd
          phase={peak.phase}
          title={isEditing ? "Transaction updated" : "Transaction logged"}
          subtitle="Saved cleanly to your ledger."
          frequencyActionId="action:quick-add"
        />
        <PeakCompletionBanner
          show={savedSuccess && peak.phase === "idle"}
          title={isEditing ? "Transaction updated" : "Transaction logged"}
          subtitle="Saved cleanly to your ledger."
        />

        {!isEditing ? (
          <div className="rounded-[var(--ea-radius-md)] border border-primary/25 bg-primary/5 p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ea-primary-text)]">
              <MaterialIcon name="auto_awesome" size={20} className="!text-[16px] !w-4 !h-4" />
              <span>Natural Language Capture</span>
            </div>
            <div className="flex gap-2">
              <Input
                value={nlText}
                onChange={(e) => setNlText(e.target.value)}
                placeholder='e.g. "Spent 850 taka on groceries yesterday"'
              />
              <Button size="md" variant="secondary" loading={parsing} onClick={handleNlParse}>
                Parse
              </Button>
            </div>
          </div>
        ) : null}

        <form
          id="quick-add-form"
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <SegmentedControl
            layoutId="quick-add-type"
            value={type}
            onChange={setType}
            options={[
              { value: "expense", label: "Expense" },
              { value: "earning", label: "Earning" },
              { value: "transfer", label: "Transfer" },
            ]}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              error={fieldError ?? undefined}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setFieldError(null);
              }}
              placeholder="0.00"
            />
            <Select
              label="Currency"
              value={txCurrency}
              onChange={(e) => setTxCurrency(e.target.value)}
              options={SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <Input
              label="Date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Merchant, note, or context"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving} success={savedSuccess} successLabel={isEditing ? "Updated" : "Logged"}>
              {isEditing ? "Save Changes" : "Save Entry"}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
