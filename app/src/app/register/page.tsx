"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { CURRENCY_CATALOG, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { errorShakeVariants, SPRINGS, useMotionSafe } from "@/lib/motion";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { PeakCompletionBanner } from "@/components/ui/PeakSuccess";
import { Select } from "@/components/ui/Select";
import { toast } from "@/components/ui/Toast";

export default function RegisterPage() {
  const router = useRouter();
  const { enabled } = useMotionSafe();
  const { refreshUser, enterGuestMode, t, locale: appLocale } = useApp();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currency, setCurrency] = useState("BDT");
  const [locale, setLocale] = useState<"en" | "bn">(appLocale);
  const localeTouchedRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);

  useEffect(() => {
    if (!localeTouchedRef.current) setLocale(appLocale);
  }, [appLocale]);

  function triggerShake() {
    setIsShaking(false);
    window.requestAnimationFrame(() => {
      setIsShaking(true);
      window.setTimeout(() => setIsShaking(false), 460);
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await apiFetch(
        "/api/auth/register",
        {
          method: "POST",
          body: JSON.stringify({ name, email, password, currency, locale }),
        },
        false
      );
      await refreshUser();
      setCreated(true);
      toast.success(t("auth.vaultCreatedToast"));
      window.setTimeout(() => {
        router.push("/dashboard");
      }, enabled ? 440 : 15);
    } catch (err) {
      triggerShake();
      setErrorMsg(err instanceof Error ? err.message : t("auth.errorRegister"));
    } finally {
      setSubmitting(false);
    }
  }

  const passwordReady = password.length >= 8;

  return (
    <AuthShell
      title={t("auth.registerTitle")}
      subtitle={t("auth.registerSubtitle")}
      tagline={t("auth.registerTagline")}
      footer={
        <p className="text-center text-xs text-[var(--ea-ink-muted)]">
          {t("auth.alreadyHaveAccount")}{" "}
          <Link href="/login" className="font-semibold text-[var(--ea-primary-text)] hover:underline">
            {t("auth.signInLink")}
          </Link>
        </p>
      }
    >
      <motion.div
        variants={enabled ? errorShakeVariants : undefined}
        animate={enabled && isShaking ? "shake" : "idle"}
      >
        <Card elevated className="space-y-5">
          <PeakCompletionBanner
            show={created}
            title={t("auth.vaultCreatedTitle")}
            subtitle={t("auth.vaultCreatedSubtitle")}
          />

          <AnimatePresence mode="wait" initial={false}>
            {errorMsg ? (
              <motion.div
                key="register-error"
                role="alert"
                initial={enabled ? { opacity: 0, y: -6, scale: 0.985 } : false}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={enabled ? { opacity: 0, y: -4, scale: 0.985 } : undefined}
                transition={enabled ? SPRINGS.snappy : { duration: 0 }}
              >
                <div className="rounded-[var(--radius-control)] border border-accent-rose/30 bg-accent-rose/10 px-3.5 py-2.5 text-xs font-medium text-[var(--ea-rose-text)]">
                  {errorMsg}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label={t("auth.fullNameLabel")}
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("auth.fullNamePlaceholder")}
            />
            <Input
              label={t("auth.emailLabel")}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("auth.registerEmailPlaceholder")}
            />
            <Input
              label={t("auth.passwordLabel")}
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              helperText={t("auth.passwordHelper")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("auth.newPasswordPlaceholder")}
            />

            <div aria-hidden="true" className="flex gap-1.5">
              {[0, 1, 2, 3].map((slot) => {
                const strength = Math.min(4, Math.ceil(password.length / 3));
                const lit = password.length > 0 && slot < strength;
                return (
                  <motion.span
                    key={slot}
                    initial={false}
                    animate={
                      lit
                        ? { scaleX: 1, opacity: 1 }
                        : { scaleX: 0.82, opacity: 0.45 }
                    }
                    transition={enabled ? SPRINGS.snappy : { duration: 0 }}
                    className={`h-1 flex-1 origin-left rounded-full ${
                      lit && passwordReady ? "bg-[var(--ea-positive)]" : "bg-[var(--ea-surface-3)]"
                    }`}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label={t("auth.baseCurrency")}
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                options={SUPPORTED_CURRENCIES.map((code) => ({
                  value: code,
                  label: `${CURRENCY_CATALOG[code].symbol} ${code}`,
                }))}
              />
              <Select
                label={t("auth.localeLabel")}
                value={locale}
                onChange={(e) => {
                  localeTouchedRef.current = true;
                  setLocale(e.target.value as "en" | "bn");
                }}
                options={[
                  { value: "en", label: "English" },
                  { value: "bn", label: "বাংলা (Bangla)" },
                ]}
              />
            </div>

            <Button type="submit" className="w-full" sheen loading={submitting} success={created} successLabel={t("auth.createdLabel")}>
              {t("auth.createVaultAction")}
            </Button>
          </form>

          <div className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] p-3.5">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--ea-gold-soft)] text-[var(--ea-primary-text)]">
                <MaterialIcon name="explore" size={20} />
              </span>
              <div className="min-w-0">
                <p className="ea-eyebrow text-[var(--ea-ink-muted)]">{t("auth.notReady")}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ea-ink-secondary)]">
                  {t("auth.notReadyBody")}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              className="mt-2 h-8 px-2.5 text-xs"
              onClick={() => {
                enterGuestMode();
                router.push("/dashboard");
              }}
            >
              {t("auth.continueGuest")}
            </Button>
          </div>
        </Card>
      </motion.div>
    </AuthShell>
  );
}
