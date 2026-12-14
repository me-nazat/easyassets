"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startAuthentication } from "@simplewebauthn/browser";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { apiFetch, ClientApiError } from "@/lib/client-api";
import { errorShakeVariants, INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { PeakCompletionBanner } from "@/components/ui/PeakSuccess";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";

type AuthStep = "password" | "totp" | "passkey";

const AUTH_STEP_VARIANTS = {
  hidden: { opacity: 0, x: 10 },
  visible: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -10, transition: { duration: MOTION.durations.exitFeedback } },
};

export default function LoginPage() {
  const router = useRouter();
  const { enabled } = useMotionSafe();
  const { refreshUser, enterGuestMode, t } = useApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [authStep, setAuthStep] = useState<AuthStep>("password");
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);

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
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            email,
            password,
            totpCode: authStep === "totp" ? totpCode : undefined,
            rememberMe,
          }),
        },
        false
      );
      await refreshUser();
      setUnlocked(true);
      toast.success(t("auth.signInToast"));
      window.setTimeout(() => {
        router.push("/dashboard");
      }, enabled ? 420 : 15);
    } catch (err) {
      triggerShake();
      if (err instanceof ClientApiError && err.code === "TOTP_REQUIRED") {
        setAuthStep("totp");
        setErrorMsg(t("auth.errorTotpRequired"));
      } else {
        setErrorMsg(err instanceof Error ? err.message : t("auth.errorSignIn"));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePasskeySignIn() {
    setErrorMsg(null);
    setPasskeyBusy(true);
    try {
      const options = await apiFetch<
        Parameters<typeof startAuthentication>[0]["optionsJSON"]
      >(
        "/api/auth/passkeys/login/options",
        {
          method: "POST",
          body: JSON.stringify({ email: email.trim() || undefined }),
        },
        false
      );
      const assertion = await startAuthentication({ optionsJSON: options });
      await apiFetch(
        "/api/auth/passkeys/login/verify",
        {
          method: "POST",
          body: JSON.stringify({
            challenge: options.challenge,
            response: assertion,
          }),
        },
        false
      );
      await refreshUser();
      setUnlocked(true);
      toast.success(t("auth.passkeyToast"));
      window.setTimeout(() => {
        router.push("/dashboard");
      }, enabled ? 420 : 15);
    } catch (err) {
      triggerShake();
      setErrorMsg(err instanceof Error ? err.message : t("auth.errorPasskey"));
    } finally {
      setPasskeyBusy(false);
    }
  }

  return (
    <AuthShell
      title={t("auth.signInTitle")}
      subtitle={t("auth.signInSubtitle")}
      tagline={t("auth.signInTagline")}
      footer={
        <p className="text-center text-xs text-[var(--ea-ink-muted)]">
          {t("auth.newToEasyAssets")}{" "}
          <Link href="/register" className="font-semibold text-[var(--ea-primary-text)] hover:underline">
            {t("auth.createAccount")}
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
            show={unlocked}
            title={t("auth.vaultUnlockedTitle")}
            subtitle={t("auth.vaultUnlockedSubtitle")}
          />

          <AnimatePresence mode="wait" initial={false}>
            {errorMsg ? (
              <motion.div
                key="login-error"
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

          {authStep !== "totp" ? (
            <SegmentedControl
              layoutId="login-auth-method"
              fullWidth
              value={authStep}
              onChange={(next) => {
                setErrorMsg(null);
                setAuthStep(next);
              }}
              options={[
                { value: "password", label: t("auth.methodPassword") },
                { value: "passkey", label: t("auth.methodPasskey") },
              ]}
            />
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--ea-gold-border)] bg-[var(--ea-gold-soft)] px-3 py-2 text-xs">
              <span className="truncate font-medium text-[var(--ea-ink)]">{email}</span>
              <button
                type="button"
                onClick={() => {
                  setAuthStep("password");
                  setTotpCode("");
                  setErrorMsg(null);
                }}
                className="ea-focus-outline shrink-0 font-semibold text-[var(--ea-primary-text)] hover:underline cursor-pointer"
              >
                {t("auth.backToPassword")}
              </button>
            </div>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {authStep === "password" ? (
              <motion.form
                key="step-password"
                onSubmit={handleSubmit}
                variants={enabled ? AUTH_STEP_VARIANTS : undefined}
                initial={enabled ? "hidden" : false}
                animate="visible"
                exit={enabled ? "exit" : undefined}
                transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                className="space-y-4"
              >
                <Input
                  label={t("auth.emailLabel")}
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("auth.emailPlaceholder")}
                />
                <Input
                  label={t("auth.passwordLabel")}
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("auth.passwordPlaceholder")}
                />

                <Toggle
                  checked={rememberMe}
                  onChange={setRememberMe}
                  label={t("auth.rememberSession")}
                />

                <Button type="submit" className="w-full" sheen loading={submitting} success={unlocked} successLabel={t("auth.unlockedLabel")}>
                  {t("auth.signInAction")}
                </Button>
              </motion.form>
            ) : authStep === "totp" ? (
              <motion.form
                key="step-totp"
                onSubmit={handleSubmit}
                variants={enabled ? AUTH_STEP_VARIANTS : undefined}
                initial={enabled ? "hidden" : false}
                animate="visible"
                exit={enabled ? "exit" : undefined}
                transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                className="space-y-4"
              >
                <Input
                  label={t("auth.totpLabel")}
                  type="text"
                  autoComplete="one-time-code"
                  autoFocus
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder={t("auth.totpPlaceholder")}
                  leftAdornment={<MaterialIcon name="key" size={20} />}
                />
                <Button type="submit" className="w-full" sheen loading={submitting} success={unlocked} successLabel={t("auth.unlockedLabel")}>
                  {t("auth.verifySignIn")}
                </Button>
              </motion.form>
            ) : (
              <motion.div
                key="step-passkey"
                variants={enabled ? AUTH_STEP_VARIANTS : undefined}
                initial={enabled ? "hidden" : false}
                animate="visible"
                exit={enabled ? "exit" : undefined}
                transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                className="space-y-4"
              >
                <Input
                  label={t("auth.emailLabel")}
                  type="email"
                  autoComplete="username webauthn"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("auth.emailPlaceholder")}
                />
                <p className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ea-ink-secondary)]">
                  {t("auth.passkeyHint")}
                </p>
                <Button
                  type="button"
                  variant="primary"
                  sheen
                  className="w-full"
                  loading={passkeyBusy}
                  onClick={handlePasskeySignIn}
                  leftIcon={<MaterialIcon name="fingerprint" size={20} />}
                >
                  {t("auth.passkeySignIn")}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="ea-eyebrow text-[var(--ea-ink-muted)]">{t("auth.guestPreview")}</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ea-ink-secondary)]">
                  {t("auth.guestPreviewBody")}
                </p>
              </div>
              <div className="ea-numeric shrink-0 rounded-[var(--radius-sm)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2 py-1 text-[10px] font-semibold text-[var(--ea-positive)]">
                +12.4%
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                className="h-8 px-2.5 text-xs"
                onClick={() => {
                  enterGuestMode();
                  router.push("/dashboard");
                }}
              >
                {t("auth.continueGuest")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="h-8 px-2.5 text-xs"
                onClick={() => {
                  setEmail("testuser123@gmail.com");
                  setPassword("testuser");
                  toast.info(t("auth.demoFilled"));
                }}
              >
                {t("auth.fillDemo")}
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>
    </AuthShell>
  );
}
