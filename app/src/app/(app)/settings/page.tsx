"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import { startRegistration } from "@simplewebauthn/browser";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { downloadExport, type ExportFormat } from "@/lib/export-client";
import { CURRENCY_CATALOG, formatCurrency, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { errorShakeVariants, INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { InputOtp } from "@/components/ui/InputOtp";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { MotionTabPanel } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { PeakCompletionBanner } from "@/components/ui/PeakSuccess";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
import { Tabs } from "@/components/ui/Tabs";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";

interface SessionItem {
  id: number;
  deviceName: string;
  ipAddress: string;
  lastUsedAt: string;
  createdAt: string;
  current: boolean;
}

interface LoginActivityItem {
  id: number;
  email: string;
  success: number;
  ipAddress: string;
  userAgent: string;
  reason: string | null;
  createdAt: string;
}

interface PasskeyItem {
  id: number;
  name: string;
  credentialId: string;
  lastUsedAt: string | null;
  createdAt: string;
}

const SETTINGS_TABS = ["profile", "security", "data"] as const;

export default function SettingsPage() {
  const { enabled } = useMotionSafe();
  const [exportingFmt, setExportingFmt] = useState<ExportFormat | null>(null);
  const {
    user,
    theme,
    setTheme,
    currency,
    setCurrency,
    locale,
    setLocale,
    privacyMode,
    setPrivacyMode,
    motionPreference,
    motionHasOverride,
    setMotionPreference,
    resetMotionPreference,
    refreshUser,
    t,
  } = useApp();

  const [activeTab, setActiveTab] = useState<(typeof SETTINGS_TABS)[number]>("profile");
  const [tabDir, setTabDir] = useState<1 | -1>(1);
  const [displayName, setDisplayName] = useState(user?.name ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState("");
  const [totpShakeKey, setTotpShakeKey] = useState(0);
  const [disableShakeKey, setDisableShakeKey] = useState(0);
  const [pwShakeKey, setPwShakeKey] = useState(0);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [disableCode, setDisableCode] = useState("");
  const [disable2faConfirmOpen, setDisable2faConfirmOpen] = useState(false);
  const [twoFaBusy, setTwoFaBusy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  const [passkeyName, setPasskeyName] = useState("MacBook / Primary Device");
  const [pkBusy, setPkBusy] = useState(false);
  const [pkSuccessNote, setPkSuccessNote] = useState(false);
  const [confirmPasskey, setConfirmPasskey] = useState<PasskeyItem | null>(null);

  const [revokeOthersOpen, setRevokeOthersOpen] = useState(false);
  const [revokeConfirmText, setRevokeConfirmText] = useState("");
  const [revokingOthers, setRevokingOthers] = useState(false);
  const [revokingSessionId, setRevokingSessionId] = useState<number | null>(null);
  const [deletingPasskey, setDeletingPasskey] = useState(false);
  const [generatingSnapshot, setGeneratingSnapshot] = useState(false);

  const [snapshotLink, setSnapshotLink] = useState<string | null>(null);

  const {
    data: sessionData,
    isLoading: loadingSessions,
    error: sessionError,
    mutate: mutateSessions,
  } = useSWR<{
    sessions: SessionItem[];
    activity: LoginActivityItem[];
  }>(user ? "/api/auth/sessions" : null);

  const {
    data: passkeyData,
    isLoading: loadingPasskeys,
    error: passkeyError,
    mutate: mutatePasskeys,
  } = useSWR<{
    passkeys: PasskeyItem[];
  }>(user ? "/api/auth/passkeys" : null);

  const { data: dashData } = useSWR<DashboardSummary>(
    user ? `/api/dashboard?currency=${currency}` : null
  );

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    try {
      await apiFetch("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({
          name: displayName || user.name,
          currency,
          locale,
          theme,
          privacyMode,
        }),
      });
      await refreshUser();
      toast.success("Profile preferences updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSetup2fa() {
    setTwoFaBusy(true);
    try {
      const res = await apiFetch<{ secret: string; qrDataUrl: string }>("/api/auth/2fa", {
        method: "POST",
        body: JSON.stringify({ action: "setup" }),
      });
      setQrUrl(res.qrDataUrl);
      setTotpSecret(res.secret);
      setRecoveryCodes(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not initialize 2FA");
    } finally {
      setTwoFaBusy(false);
    }
  }

  async function handleEnable2fa(e: FormEvent) {
    e.preventDefault();
    setTwoFaBusy(true);
    try {
      const res = await apiFetch<{ recoveryCodes: string[] }>("/api/auth/2fa", {
        method: "POST",
        body: JSON.stringify({ action: "enable", code: totpVerifyCode }),
      });
      setRecoveryCodes(res.recoveryCodes);
      setQrUrl(null);
      setTotpVerifyCode("");
      await refreshUser();
      toast.success("Two-factor authentication enabled");
    } catch (err) {
      setTotpShakeKey((k) => k + 1);
      toast.error(err instanceof Error ? err.message : "Invalid TOTP code");
    } finally {
      setTwoFaBusy(false);
    }
  }

  async function handleDisable2fa() {
    setTwoFaBusy(true);
    try {
      await apiFetch("/api/auth/2fa", {
        method: "POST",
        body: JSON.stringify({ action: "disable", code: disableCode }),
      });
      setDisableCode("");
      setDisable2faConfirmOpen(false);
      await refreshUser();
      toast.success("Two-factor authentication disabled");
    } catch (err) {
      setDisableShakeKey((k) => k + 1);
      toast.error(err instanceof Error ? err.message : "Could not disable 2FA");
    } finally {
      setTwoFaBusy(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwBusy(true);
    try {
      await apiFetch("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password updated. Please sign in again.");
      await refreshUser();
    } catch (err) {
      setPwShakeKey((k) => k + 1);
      toast.error(err instanceof Error ? err.message : "Password update failed");
    } finally {
      setPwBusy(false);
    }
  }

  async function handleRegisterPasskey() {
    setPkBusy(true);
    try {
      const options = await apiFetch<Parameters<typeof startRegistration>[0]["optionsJSON"]>(
        "/api/auth/passkeys/register/options",
        { method: "POST" }
      );
      const attResp = await startRegistration({ optionsJSON: options });
      await apiFetch("/api/auth/passkeys/register/verify", {
        method: "POST",
        body: JSON.stringify({
          name: passkeyName,
          challenge: options.challenge,
          response: attResp,
        }),
      });
      await mutatePasskeys();
      setPkSuccessNote(true);
      toast.success("Passkey registered");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Passkey registration cancelled or failed");
    } finally {
      setPkBusy(false);
    }
  }

  async function handleDeletePasskey(id: number) {
    if (deletingPasskey) return;
    setDeletingPasskey(true);
    try {
      await apiFetch("/api/auth/passkeys", {
        method: "DELETE",
        body: JSON.stringify({ id }),
      });
      setConfirmPasskey(null);
      await mutatePasskeys();
      toast.success("Passkey removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove passkey");
    } finally {
      setDeletingPasskey(false);
    }
  }

  async function handleRevokeSession(id: number) {
    if (revokingSessionId !== null) return;
    setRevokingSessionId(id);
    try {
      await apiFetch(`/api/auth/sessions/${id}`, { method: "DELETE" });
      await mutateSessions();
      toast.success("Session revoked");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to revoke session");
    } finally {
      setRevokingSessionId(null);
    }
  }

  async function handleRevokeOthers() {
    if (revokeConfirmText.trim().toUpperCase() !== "REVOKE") return;
    setRevokingOthers(true);
    try {
      await apiFetch("/api/auth/sessions", {
        method: "DELETE",
        body: JSON.stringify({ revokeOthers: true }),
      });
      setRevokeOthersOpen(false);
      setRevokeConfirmText("");
      await mutateSessions();
      toast.success("All other sessions revoked");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to revoke sessions");
    } finally {
      setRevokingOthers(false);
    }
  }

  async function handleGenerateSnapshot() {
    if (generatingSnapshot) return;
    setGeneratingSnapshot(true);
    try {
      const res = await apiFetch<{ shareToken: string }>("/api/snapshot", { method: "POST" });
      setSnapshotLink(`${window.location.origin}/snapshot/${res.shareToken}`);
      toast.success("30-day read-only snapshot created");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create snapshot");
    } finally {
      setGeneratingSnapshot(false);
    }
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="System"
          title={t("settings.title")}
          subtitle={t("settings.subtitle")}
          actions={
            <Tabs
              layoutId="settings-tabs"
              value={activeTab}
              onChange={(next) => {
                setTabDir(SETTINGS_TABS.indexOf(next) >= SETTINGS_TABS.indexOf(activeTab) ? 1 : -1);
                setActiveTab(next);
              }}
              items={[
                {
                  id: "profile",
                  label: t("settings.profileTab"),
                  icon: <MaterialIcon name="account_circle" size={20} />,
                },
                {
                  id: "security",
                  label: t("settings.securityTab"),
                  icon: <MaterialIcon name="verified_user" size={20} />,
                },
                {
                  id: "data",
                  label: t("settings.dataTab"),
                  icon: <MaterialIcon name="download" size={20} />,
                },
              ]}
            />
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to configure 2FA, passkeys, active sessions, and exports">
          <></>
        </GuestGuard>
      ) : null}

      <MotionTabPanel
        panelKey={activeTab}
        direction={tabDir}
      >
        {activeTab === "profile" ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader
                title="Identity & Localization"
                subtitle="Customize base currency, language, theme, motion, and privacy defaults."
              />
              <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                <Input
                  label="Display name"
                  value={displayName || user?.name || ""}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  disabled={!user}
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Select
                    label="Base currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    options={SUPPORTED_CURRENCIES.map((c) => ({
                      value: c,
                      label: `${CURRENCY_CATALOG[c].symbol} ${c} — ${CURRENCY_CATALOG[c].label}`,
                    }))}
                  />
                  <Select
                    label="Language"
                    value={locale}
                    onChange={(e) => setLocale(e.target.value as "en" | "bn")}
                    options={[
                      { value: "en", label: "English" },
                      { value: "bn", label: "বাংলা (Bangla)" },
                    ]}
                  />
                </div>

                <div className="space-y-3 pt-3 border-t border-[var(--ea-divider)]">
                  <Toggle
                    checked={theme === "dark"}
                    onChange={(isDark) => setTheme(isDark ? "dark" : "light")}
                    label={t("settings.themeLabel")}
                    description={t("settings.themeSavedLocal")}
                  />
                  <Toggle
                    checked={privacyMode}
                    onChange={setPrivacyMode}
                    label="Privacy amount blur"
                    description="Mask monetary balances across dashboards until toggled off"
                  />

                  <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-2 border-t border-[var(--ea-divider)]">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-[var(--ea-ink)]">
                          {t("settings.motionLabel")}
                        </span>
                        {!motionHasOverride ? (
                          <Badge tone="neutral">{t("settings.motionOsDefault")}</Badge>
                        ) : (
                          <button
                            type="button"
                            onClick={resetMotionPreference}
                            className="ea-focus-outline rounded-[var(--ea-radius-xs)] text-[11px] font-semibold text-[var(--ea-primary-text)] hover:underline cursor-pointer"
                          >
                            {t("settings.motionResetOs")}
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-[var(--ea-ink-muted)]">
                        Respects OS prefers-reduced-motion automatically unless overridden here.
                      </p>
                    </div>
                    <div className="shrink-0 max-w-full overflow-x-auto">
                      <SegmentedControl
                        layoutId="settings-motion-pref"
                        value={motionPreference}
                        onChange={setMotionPreference}
                        options={[
                          { value: "full", label: t("settings.motionFull") },
                          { value: "reduced", label: t("settings.motionReduced") },
                          { value: "off", label: t("settings.motionOff") },
                        ]}
                      />
                    </div>
                  </div>
                </div>

                {user ? (
                  <Button type="submit" loading={savingProfile}>
                    Save Preferences
                  </Button>
                ) : null}
              </form>
            </Card>

            {/* Live Locale & Currency Format Preview */}
            {(() => {
              const catalogMeta =
                CURRENCY_CATALOG[currency as keyof typeof CURRENCY_CATALOG] ?? CURRENCY_CATALOG.BDT;
              const isSample = !user || typeof dashData?.netWorth !== "number";
              const previewValue = isSample ? 192000 : dashData.netWorth;
              const localeTag = locale === "bn" ? "bn-BD" : catalogMeta.locale;
              const groupingSample = formatCurrency(192000, currency, {
                decimals: catalogMeta.decimals,
                numerals: locale === "bn" ? "bengali" : "latin",
              });
              return (
                <Card elevated className="lg:col-span-4 space-y-4 lg:sticky lg:top-20 self-start">
                  <CardHeader
                    title="Live Format Preview"
                    subtitle="Reflects active currency, language numerals, motion, and privacy mask in real time."
                    action={
                      <Badge tone={isSample ? "neutral" : "emerald"}>
                        {isSample ? "Sample valuation" : "Live balance"}
                      </Badge>
                    }
                  />
                  <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4 space-y-2.5">
                    <span className="ea-eyebrow text-[var(--ea-ink-muted)] block">
                      {isSample ? "Sample Format Preview" : "Your Total Net Worth"} ({localeTag} · {currency})
                    </span>
                    <p
                      data-settings-preview-amount="true"
                      className="font-heading text-2xl font-bold tabular-nums text-[var(--ea-ink)]"
                    >
                      <Money
                        value={previewValue}
                        currency={currency}
                        decimals={catalogMeta.decimals}
                        numerals={locale === "bn" ? "bengali" : "latin"}
                        maskPrivacy
                      />
                    </p>
                    <dl className="grid grid-cols-1 gap-y-1.5 pt-2 border-t border-[var(--ea-divider)] text-[11px]">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[var(--ea-ink-muted)]">Locale</dt>
                        <dd className="font-semibold text-[var(--ea-ink-secondary)] font-mono">{localeTag}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[var(--ea-ink-muted)]">Decimals</dt>
                        <dd className="font-semibold text-[var(--ea-ink-secondary)] tabular-nums">{catalogMeta.decimals}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[var(--ea-ink-muted)]">Grouping</dt>
                        <dd className="font-semibold text-[var(--ea-ink-secondary)] tabular-nums truncate">{groupingSample}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[var(--ea-ink-muted)]">Theme / Motion</dt>
                        <dd className="font-semibold text-[var(--ea-ink-secondary)] capitalize">
                          {theme} · {motionPreference}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </Card>
              );
            })()}
          </div>
        ) : activeTab === "security" ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader
                title="Two-Factor Authentication (TOTP)"
                subtitle="Protect sign-in with an authenticator app and one-time recovery codes."
                action={
                  <Badge tone={user?.totpEnabled ? "emerald" : "primary"}>
                    {user?.totpEnabled ? "Enabled" : "Recommended"}
                  </Badge>
                }
              />
              {user ? (
                <div className="mt-4 space-y-4">
                  {!user.totpEnabled ? (
                    <>
                      {!qrUrl ? (
                        <Button
                          variant="primary"
                          loading={twoFaBusy}
                          onClick={handleSetup2fa}
                          leftIcon={<MaterialIcon name="qr_code_2" size={20} />}
                        >
                          Set up Authenticator App
                        </Button>
                      ) : (
                        <motion.form
                          onSubmit={handleEnable2fa}
                          variants={enabled ? errorShakeVariants : undefined}
                          animate={enabled && totpShakeKey > 0 ? ["shake", "idle"] : "idle"}
                          className="space-y-4 max-w-md"
                        >
                          <div className="flex flex-col sm:flex-row items-center gap-4 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] p-4 bg-[var(--ea-surface-2)]/40">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={qrUrl}
                              alt="EasyAssets 2FA QR Code"
                              width={160}
                              height={160}
                              className="rounded-[var(--radius-control)] bg-[var(--color-surface-light)] p-2 border border-[var(--ea-border)]"
                            />
                            <div className="space-y-1 text-xs">
                              <p className="font-semibold text-[var(--ea-ink)]">Scan QR or enter secret</p>
                              <code className="block break-all rounded-[var(--ea-radius-sm)] bg-[var(--ea-surface)] px-2.5 py-1.5 font-mono text-[11px]">
                                {totpSecret}
                              </code>
                            </div>
                          </div>
                          <InputOtp
                            label="6-digit verification code"
                            value={totpVerifyCode}
                            onChange={setTotpVerifyCode}
                          />
                          <Button type="submit" loading={twoFaBusy}>
                            Verify &amp; Enable 2FA
                          </Button>
                        </motion.form>
                      )}

                      {recoveryCodes ? (
                        <div className="space-y-3">
                          <PeakCompletionBanner
                            show
                            title="Two-factor protection active"
                            subtitle="Store your one-time recovery codes in a safe offline place."
                          />
                          <div className="rounded-[var(--ea-radius-md)] border border-accent-emerald/30 bg-accent-emerald/10 p-4 space-y-2">
                            <p className="text-xs font-semibold text-[var(--ea-emerald-text)]">
                              Save these one-time recovery codes securely:
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
                              {recoveryCodes.map((c) => (
                                <span key={c} className="rounded-[var(--ea-radius-sm)] bg-[var(--ea-surface)] px-2 py-1 text-center">
                                  {c}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      <Button variant="danger" onClick={() => setDisable2faConfirmOpen(true)}>
                        Disable 2FA
                      </Button>
                    </div>
                  )}
                </div>
              ) : null}
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader
                title="Change Password"
                subtitle="Updating your password invalidates all active sessions."
              />
              {user ? (
                <motion.form
                  onSubmit={handleChangePassword}
                  variants={enabled ? errorShakeVariants : undefined}
                  animate={enabled && pwShakeKey > 0 ? ["shake", "idle"] : "idle"}
                  className="mt-4 space-y-3"
                >
                  <Input
                    label="Current password"
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                  <Input
                    label="New password"
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    loading={pwBusy}
                    leftIcon={<MaterialIcon name="key" size={20} />}
                  >
                    Update Password
                  </Button>
                </motion.form>
              ) : null}
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader
                title="Biometric Passkeys (WebAuthn)"
                subtitle="Sign in with Touch ID, Face ID, or hardware security keys."
              />
              {user ? (
                <div className="mt-4 space-y-4">
                  <PeakCompletionBanner
                    show={pkSuccessNote}
                    title="Passkey registered"
                    subtitle="You can now unlock EasyAssets with biometric authentication."
                  />
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="flex-1 min-w-[200px]">
                      <Input
                        label="Passkey label"
                        value={passkeyName}
                        onChange={(e) => setPasskeyName(e.target.value)}
                        placeholder="e.g. MacBook Touch ID"
                      />
                    </div>
                    <Button
                      loading={pkBusy}
                      onClick={handleRegisterPasskey}
                      leftIcon={<MaterialIcon name="fingerprint" size={20} />}
                    >
                      Register Passkey
                    </Button>
                  </div>

                  {passkeyError ? (
                    <SurfaceErrorState
                      message="Could not load registered passkeys"
                      onRetry={() => void mutatePasskeys()}
                      className="p-4"
                    />
                  ) : loadingPasskeys && !passkeyData ? (
                    <div className="space-y-2">
                      <Skeleton className="h-12 w-full" />
                      <Skeleton className="h-12 w-full" />
                    </div>
                  ) : (passkeyData?.passkeys ?? []).length === 0 ? (
                    <EmptyState
                      illustration="vault"
                      title="No passkeys registered"
                      description="Register Touch ID or a security key for passwordless sign-in."
                      className="p-5"
                    />
                  ) : (
                    <div className="divide-y divide-[var(--ea-divider)]">
                      {(passkeyData?.passkeys ?? []).map((pk) => (
                        <div key={pk.id} className="flex items-center justify-between py-3 text-sm">
                          <div>
                            <p className="font-semibold text-[var(--ea-ink)]">{pk.name}</p>
                            <p className="text-xs text-[var(--ea-ink-muted)] tabular-nums">
                              Added {pk.createdAt.slice(0, 10)}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmPasskey(pk)}
                            leftIcon={<MaterialIcon name="delete" size={20} className="text-[var(--ea-rose-text)]" />}
                          >
                            Remove
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader
                title="Active Sessions"
                subtitle="Monitor and revoke signed-in devices."
                action={
                  user ? (
                    <Button size="sm" variant="outline" onClick={() => setRevokeOthersOpen(true)}>
                      Revoke all others
                    </Button>
                  ) : null
                }
              />
              <div className="mt-4">
                {sessionError ? (
                  <SurfaceErrorState
                    message="Could not load active sessions"
                    onRetry={() => void mutateSessions()}
                    className="p-4"
                  />
                ) : loadingSessions && !sessionData ? (
                  <div className="space-y-2">
                    <Skeleton className="h-14 w-full" />
                    <Skeleton className="h-14 w-full" />
                  </div>
                ) : (sessionData?.sessions ?? []).length === 0 ? (
                  <EmptyState
                    illustration="vault"
                    title="No active device sessions"
                    description="Sign-in sessions will appear here."
                    className="p-5"
                  />
                ) : (
                  <div className="divide-y divide-[var(--ea-divider)]">
                    <AnimatePresence initial={false}>
                      {(sessionData?.sessions ?? []).map((s, idx) => (
                        <motion.div
                          key={s.id}
                          layout={enabled ? "position" : false}
                          initial={enabled ? { opacity: 0, y: 8 } : false}
                          animate={{ opacity: 1, y: 0 }}
                          exit={
                            enabled
                              ? { opacity: 0, y: -4, transition: { duration: MOTION.durations.exitStandard } }
                              : { opacity: 0 }
                          }
                          transition={
                            enabled
                              ? { ...SPRINGS.smooth, delay: Math.min(idx, MOTION.stagger.maxRowStagger) * MOTION.stagger.barStep }
                              : INSTANT_TRANSITION
                          }
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 text-sm"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <MaterialIcon name="computer" size={20} className="text-[var(--ea-primary-text)] shrink-0" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="truncate font-semibold text-[var(--ea-ink)]">{s.deviceName}</span>
                                {s.current ? <Badge tone="emerald">Current</Badge> : null}
                              </div>
                              <p className="text-xs text-[var(--ea-ink-muted)] tabular-nums truncate">
                                IP {s.ipAddress} · Last active {s.lastUsedAt.slice(0, 16).replace("T", " ")}
                              </p>
                            </div>
                          </div>
                          {!s.current ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              loading={revokingSessionId === s.id}
                              onClick={() => void handleRevokeSession(s.id)}
                            >
                              Revoke
                            </Button>
                          ) : null}
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </Card>

            <Card className="lg:col-span-12">
              <CardHeader title="Recent Login Activity" subtitle="Latest authentication events." />
              <div className="mt-4 divide-y divide-[var(--ea-divider)]">
                {(sessionData?.activity ?? []).length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--ea-ink-muted)]">
                    No recent authentication activity recorded.
                  </p>
                ) : (
                  (sessionData?.activity ?? []).map((ev) => (
                    <div key={ev.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 py-3 text-xs">
                      <div>
                        <span className="font-semibold text-[var(--ea-ink)]">
                          {ev.reason || (ev.success ? "Sign in" : "Failed attempt")}
                        </span>
                        <span className="ml-2 text-[var(--ea-ink-muted)] tabular-nums">IP {ev.ipAddress}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={ev.success ? "emerald" : "rose"}>
                          {ev.success ? "Success" : "Failed"}
                        </Badge>
                        <span className="text-[var(--ea-ink-muted)] tabular-nums">
                          {ev.createdAt.slice(0, 16).replace("T", " ")}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader
                title="Portable Ledger Exports"
                subtitle="Download your encrypted ledger in CSV, Excel (.xlsx), or PDF."
              />
              <div className="mt-5 flex flex-wrap gap-3">
                <Button
                  variant="secondary"
                  loading={exportingFmt === "csv"}
                  onClick={async () => {
                    setExportingFmt("csv");
                    try {
                      await downloadExport({ format: "csv", currency, fallbackName: "easyassets-summary-ledger.csv" });
                    } finally {
                      setExportingFmt(null);
                    }
                  }}
                  leftIcon={<MaterialIcon name="download" size={20} />}
                >
                  Export CSV
                </Button>
                <Button
                  variant="secondary"
                  loading={exportingFmt === "xlsx"}
                  onClick={async () => {
                    setExportingFmt("xlsx");
                    try {
                      await downloadExport({ format: "xlsx", currency, fallbackName: "easyassets-summary-ledger.xlsx" });
                    } finally {
                      setExportingFmt(null);
                    }
                  }}
                  leftIcon={<MaterialIcon name="download" size={20} />}
                >
                  Export Excel
                </Button>
                <Button
                  loading={exportingFmt === "pdf"}
                  onClick={async () => {
                    setExportingFmt("pdf");
                    try {
                      await downloadExport({ format: "pdf", currency, fallbackName: "easyassets-summary-ledger.pdf" });
                    } finally {
                      setExportingFmt(null);
                    }
                  }}
                  leftIcon={<MaterialIcon name="download" size={20} />}
                >
                  Export PDF Statement
                </Button>
              </div>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader
                title="Shareable 30-Day Snapshot"
                subtitle="Generate a read-only progress link without exposing account numbers."
              />
              <div className="mt-5 space-y-3">
                <Button variant="outline" loading={generatingSnapshot} onClick={handleGenerateSnapshot} disabled={!user}>
                  Generate Snapshot Link
                </Button>
                {snapshotLink ? (
                  <div className="space-y-2.5">
                    <PeakCompletionBanner
                      show
                      title="Snapshot link generated"
                      subtitle="30-day read-only progress link copied to share."
                    />
                    <p className="break-all rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] p-3 text-xs font-mono">
                      {snapshotLink}
                    </p>
                  </div>
                ) : null}
              </div>
            </Card>
          </div>
        )}
      </MotionTabPanel>

      {/* Confirm Disable 2FA Dialog */}
      <Modal
        open={disable2faConfirmOpen}
        onClose={() => setDisable2faConfirmOpen(false)}
        shakeKey={disableShakeKey}
        title="Disable Two-Factor Authentication"
        description="Removing TOTP lowers vault protection. Enter a current 6-digit authenticator code to proceed."
      >
        <div className="space-y-4">
          <InputOtp
            label="Confirm 6-digit code"
            value={disableCode}
            onChange={setDisableCode}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDisable2faConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={twoFaBusy}
              disabled={!disableCode.trim()}
              onClick={handleDisable2fa}
            >
              Confirm Disable
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirm Remove Passkey Dialog */}
      <Modal
        open={Boolean(confirmPasskey)}
        onClose={() => setConfirmPasskey(null)}
        title="Remove Biometric Passkey"
        description={`You will no longer be able to sign in with "${confirmPasskey?.name ?? ""}".`}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => setConfirmPasskey(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={deletingPasskey}
            onClick={() => {
              if (confirmPasskey) void handleDeletePasskey(confirmPasskey.id);
            }}
          >
            Remove Passkey
          </Button>
        </div>
      </Modal>

      {/* Typed-Intent Confirm Revoke All Other Sessions */}
      <Modal
        open={revokeOthersOpen}
        onClose={() => {
          setRevokeOthersOpen(false);
          setRevokeConfirmText("");
        }}
        title="Revoke All Other Sessions"
        description="Every signed-in browser and mobile session except this device will be logged out immediately."
      >
        <div className="space-y-4">
          <Input
            label="Type REVOKE to confirm"
            value={revokeConfirmText}
            onChange={(e) => setRevokeConfirmText(e.target.value)}
            placeholder="REVOKE"
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setRevokeOthersOpen(false);
                setRevokeConfirmText("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={revokingOthers}
              disabled={revokeConfirmText.trim().toUpperCase() !== "REVOKE"}
              onClick={handleRevokeOthers}
            >
              Revoke Sessions
            </Button>
          </div>
        </div>
      </Modal>
    </PageIntro>
  );
}
