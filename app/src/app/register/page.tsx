"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { CURRENCY_CATALOG, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { errorShakeVariants, riseIn, useMotionSafe } from "@/lib/motion";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PeakCompletionBanner } from "@/components/ui/PeakSuccess";
import { Select } from "@/components/ui/Select";
import { toast } from "@/components/ui/Toast";

export default function RegisterPage() {
  const router = useRouter();
  const { enabled, variants } = useMotionSafe();
  const { refreshUser, t } = useApp();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currency, setCurrency] = useState("BDT");
  const [locale, setLocale] = useState<"en" | "bn">("en");
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(false);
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
        "/api/auth/register",
        {
          method: "POST",
          body: JSON.stringify({ name, email, password, currency, locale }),
        },
        false
      );
      await refreshUser();
      setCreated(true);
      toast.success("EasyAssets vault created");
      window.setTimeout(() => {
        router.push("/dashboard");
      }, enabled ? 440 : 15);
    } catch (err) {
      triggerShake();
      setErrorMsg(err instanceof Error ? err.message : "Could not create account.");
    } finally {
      setSubmitting(false);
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
            {t("auth.registerTitle")}
          </h1>
          <p className="text-sm text-[var(--ea-ink-muted)]">{t("auth.registerSubtitle")}</p>
        </div>

        <motion.div
          variants={enabled ? errorShakeVariants : undefined}
          animate={enabled && isShaking ? "shake" : "idle"}
        >
        <Card elevated tilt className="space-y-5">
          <PeakCompletionBanner
            show={created}
            title="Vault created & encrypted"
            subtitle="Initializing your base workspace..."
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
              label="Full name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Amina Rahman"
            />
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="amina@domain.com"
            />
            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              helperText="Minimum 8 characters. Protected with bcrypt cost 12."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Base currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                options={SUPPORTED_CURRENCIES.map((code) => ({
                  value: code,
                  label: `${CURRENCY_CATALOG[code].symbol} ${code}`,
                }))}
              />
              <Select
                label="Locale"
                value={locale}
                onChange={(e) => setLocale(e.target.value as "en" | "bn")}
                options={[
                  { value: "en", label: "English" },
                  { value: "bn", label: "বাংলা (Bangla)" },
                ]}
              />
            </div>

            <Button type="submit" className="w-full" sheen loading={submitting} success={created} successLabel="Created">
              Create EasyAssets Vault
            </Button>
          </form>
        </Card>
        </motion.div>

        <p className="text-center text-xs text-[var(--ea-ink-muted)]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[var(--ea-primary-text)] hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </main>
  );
}
