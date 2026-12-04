"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startAuthentication } from "@simplewebauthn/browser";
import { motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { apiFetch, ClientApiError } from "@/lib/client-api";
import { errorShakeVariants, riseIn, useMotionSafe } from "@/lib/motion";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { PeakCompletionBanner } from "@/components/ui/PeakSuccess";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";

export default function LoginPage() {
  const router = useRouter();
  const { enabled, variants } = useMotionSafe();
  const { refreshUser, enterGuestMode, t } = useApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needsTotp, setNeedsTotp] = useState(false);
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
            totpCode: needsTotp ? totpCode : undefined,
            rememberMe,
          }),
        },
        false
      );
      await refreshUser();
      setUnlocked(true);
      toast.success("Signed in to EasyAssets");
      window.setTimeout(() => {
        router.push("/dashboard");
      }, enabled ? 420 : 15);
    } catch (err) {
      triggerShake();
      if (err instanceof ClientApiError && err.code === "TOTP_REQUIRED") {
        setNeedsTotp(true);
        setErrorMsg("Enter your 6-digit authenticator code or recovery code.");
      } else {
        setErrorMsg(err instanceof Error ? err.message : "Could not sign in.");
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
      toast.success("Verified with passkey");
      window.setTimeout(() => {
        router.push("/dashboard");
      }, enabled ? 420 : 15);
    } catch (err) {
      triggerShake();
      setErrorMsg(err instanceof Error ? err.message : "Passkey sign-in failed.");
    } finally {
      setPasskeyBusy(false);
    }
  }

  return (
    <main className="relative min-h-dvh flex items-center justify-center px-4 py-12 bg-[var(--ea-bg)] overflow-hidden">
      <div
        aria-hidden="true"
        className="ea-drafting-grid pointer-events-none absolute inset-0 z-0 opacity-65"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 h-96 w-[40rem] rounded-full bg-[radial-gradient(circle,rgba(200,176,138,0.14)_0%,rgba(14,159,114,0.06)_55%,transparent_75%)]"
      />

      <motion.div
        variants={variants(riseIn)}
        initial={enabled ? "hidden" : false}
        animate={enabled ? "visible" : { opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-md space-y-6"
      >
        <div className="flex flex-col items-center text-center space-y-2">
          <Link href="/" aria-label="EasyAssets Home">
            <EasyAssetsLogo size={40} />
          </Link>
          <h1 className="font-heading text-[length:var(--text-title)] leading-[1.15] font-semibold tracking-tight text-[var(--ea-ink)] pt-2">
            {t("auth.signInTitle")}
          </h1>
          <p className="text-sm text-[var(--ea-ink-muted)]">{t("auth.signInSubtitle")}</p>
        </div>

        <motion.div
          variants={enabled ? errorShakeVariants : undefined}
          animate={enabled && isShaking ? "shake" : "idle"}
        >
          <Card elevated tilt className="space-y-5">
            <PeakCompletionBanner
              show={unlocked}
              title="Vault unlocked"
              subtitle="Opening your financial command center..."
            />
            {errorMsg ? (
              <div
                role="alert"
                className="rounded-[var(--radius-control)] border border-accent-rose/30 bg-accent-rose/10 px-3.5 py-2.5 text-xs font-medium text-[var(--ea-rose-text)]"
              >
                {errorMsg}
              </div>
            ) : null}

            <form
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
              />
              <Input
                label="Password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />

              {needsTotp ? (
                <Input
                  label="2FA / Recovery Code"
                  type="text"
                  autoComplete="one-time-code"
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="123456 or XXXX-XXXX"
                  leftAdornment={<MaterialIcon name="key" size={20} />}
                />
              ) : null}

              <Toggle
                checked={rememberMe}
                onChange={setRememberMe}
                label="Keep session active for 30 days"
              />

              <Button type="submit" className="w-full" sheen loading={submitting} success={unlocked} successLabel="Unlocked">
                {needsTotp ? "Verify & Sign in" : "Sign in"}
              </Button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[var(--ea-divider)]" />
              <span className="px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
                or
              </span>
              <div className="flex-grow border-t border-[var(--ea-divider)]" />
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <Button
                variant="secondary"
                className="w-full"
                loading={passkeyBusy}
                onClick={handlePasskeySignIn}
                leftIcon={<MaterialIcon name="fingerprint" size={20} className="text-[var(--ea-primary-text)]" />}
              >
                Sign in with Passkey
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setEmail("testuser123@gmail.com");
                  setPassword("testuser");
                  toast.info("Demo credentials filled — click Sign in to explore.");
                }}
              >
                Fill Seeded Demo Account
              </Button>
              <Button
                variant="ghost"
                className="w-full"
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

        <div className="flex items-center justify-between text-xs text-[var(--ea-ink-muted)] px-1">
          <span className="inline-flex items-center gap-1.5">
            <MaterialIcon name="verified_user" size={20} className="text-[var(--ea-emerald-text)]" />
            AES-256-GCM &amp; bcrypt hardened
          </span>
          <Link href="/register" className="font-semibold text-[var(--ea-primary-text)] hover:underline">
            Create an account
          </Link>
        </div>
      </motion.div>
    </main>
  );
}
