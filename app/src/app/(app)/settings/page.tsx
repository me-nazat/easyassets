"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { startRegistration } from "@simplewebauthn/browser";
import {
  ArrowDownTrayIcon,
  ComputerDesktopIcon,
  FingerPrintIcon,
  KeyIcon,
  QrCodeIcon,
  ShieldCheckIcon,
  TrashIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { CURRENCY_CATALOG, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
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

export default function SettingsPage() {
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
    refreshUser,
    t,
  } = useApp();

  const [activeTab, setActiveTab] = useState<"profile" | "security" | "data">("profile");
  const [displayName, setDisplayName] = useState(user?.name ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  // 2FA state
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [disableCode, setDisableCode] = useState("");
  const [twoFaBusy, setTwoFaBusy] = useState(false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  // Passkey state
  const [passkeyName, setPasskeyName] = useState("MacBook / Primary Device");
  const [pkBusy, setPkBusy] = useState(false);

  // Snapshot share
  const [snapshotLink, setSnapshotLink] = useState<string | null>(null);

  const { data: sessionData, mutate: mutateSessions } = useSWR<{
    sessions: SessionItem[];
    activity: LoginActivityItem[];
  }>(user ? "/api/auth/sessions" : null);

  const { data: passkeyData, mutate: mutatePasskeys } = useSWR<{
    passkeys: PasskeyItem[];
  }>(user ? "/api/auth/passkeys" : null);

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
      await refreshUser();
      toast.success("Two-factor authentication disabled");
    } catch (err) {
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
      toast.success("Passkey registered");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Passkey registration cancelled or failed");
    } finally {
      setPkBusy(false);
    }
  }

  async function handleDeletePasskey(id: number) {
    try {
      await apiFetch("/api/auth/passkeys", {
        method: "DELETE",
        body: JSON.stringify({ id }),
      });
      await mutatePasskeys();
      toast.success("Passkey removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove passkey");
    }
  }

  async function handleRevokeSession(id: number) {
    try {
      await apiFetch(`/api/auth/sessions/${id}`, { method: "DELETE" });
      await mutateSessions();
      toast.success("Session revoked");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to revoke session");
    }
  }

  async function handleRevokeOthers() {
    try {
      await apiFetch("/api/auth/sessions", {
        method: "DELETE",
        body: JSON.stringify({ revokeOthers: true }),
      });
      await mutateSessions();
      toast.success("All other sessions revoked");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to revoke sessions");
    }
  }

  async function handleGenerateSnapshot() {
    try {
      const res = await apiFetch<{ shareToken: string }>("/api/snapshot", { method: "POST" });
      setSnapshotLink(`${window.location.origin}/snapshot/${res.shareToken}`);
      toast.success("30-day read-only snapshot created");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create snapshot");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
          {t("settings.title")}
        </h1>
        <p className="text-sm text-[var(--ea-ink-secondary)] mt-1">{t("settings.subtitle")}</p>
      </div>

      {!user ? (
        <GuestGuard actionLabel="Sign in to configure 2FA, passkeys, active sessions, and exports">
          <></>
        </GuestGuard>
      ) : null}

      <Tabs
        layoutId="settings-tabs"
        value={activeTab}
        onChange={setActiveTab}
        items={[
          { id: "profile", label: t("settings.profileTab"), icon: <UserCircleIcon className="h-4 w-4" /> },
          { id: "security", label: t("settings.securityTab"), icon: <ShieldCheckIcon className="h-4 w-4" /> },
          { id: "data", label: t("settings.dataTab"), icon: <ArrowDownTrayIcon className="h-4 w-4" /> },
        ]}
      />

      {activeTab === "profile" && (
        <Card>
          <CardHeader
            title="Identity & Localization"
            subtitle="Customize base currency, language, theme, and privacy defaults."
          />
          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4 max-w-xl">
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

            <div className="space-y-3 pt-2 border-t border-[var(--ea-border)]">
              <Toggle
                checked={theme === "dark"}
                onChange={(isDark) => setTheme(isDark ? "dark" : "light")}
                label="Dark workspace theme"
                description="Persisted locally under easyassets-theme"
              />
              <Toggle
                checked={privacyMode}
                onChange={setPrivacyMode}
                label="Privacy amount blur"
                description="Mask monetary balances across dashboards until toggled off"
              />
            </div>

            {user ? (
              <Button type="submit" loading={savingProfile}>
                Save Preferences
              </Button>
            ) : null}
          </form>
        </Card>
      )}

      {activeTab === "security" && (
        <div className="space-y-6">
          {/* TOTP 2FA */}
          <Card>
            <CardHeader
              title="Two-Factor Authentication (TOTP)"
              subtitle="Protect sign-in with an authenticator app and one-time recovery codes."
              action={
                <Badge tone={user?.totpEnabled ? "emerald" : "neutral"}>
                  {user?.totpEnabled ? "Enabled" : "Not Enabled"}
                </Badge>
              }
            />
            {user ? (
              <div className="mt-4 space-y-4">
                {!user.totpEnabled ? (
                  <>
                    {!qrUrl ? (
                      <Button
                        variant="secondary"
                        loading={twoFaBusy}
                        onClick={handleSetup2fa}
                        leftIcon={<QrCodeIcon className="h-4 w-4" />}
                      >
                        Set up Authenticator App
                      </Button>
                    ) : (
                      <form onSubmit={handleEnable2fa} className="space-y-4 max-w-md">
                        <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-[var(--ea-border)] p-4 bg-[var(--ea-surface-2)]/40">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={qrUrl}
                            alt="EasyAssets 2FA QR Code"
                            width={160}
                            height={160}
                            className="rounded-xl bg-white p-2"
                          />
                          <div className="space-y-1 text-xs">
                            <p className="font-semibold text-[var(--ea-ink)]">Scan QR or enter secret</p>
                            <code className="block break-all rounded-lg bg-[var(--ea-surface)] px-2.5 py-1.5 font-mono text-[11px]">
                              {totpSecret}
                            </code>
                          </div>
                        </div>
                        <Input
                          label="6-digit verification code"
                          value={totpVerifyCode}
                          onChange={(e) => setTotpVerifyCode(e.target.value)}
                          placeholder="123456"
                          required
                        />
                        <Button type="submit" loading={twoFaBusy}>
                          Verify &amp; Enable 2FA
                        </Button>
                      </form>
                    )}

                    {recoveryCodes ? (
                      <div className="rounded-2xl border border-accent-emerald/30 bg-accent-emerald/10 p-4 space-y-2">
                        <p className="text-xs font-semibold text-accent-emerald">
                          Save these one-time recovery codes securely:
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
                          {recoveryCodes.map((c) => (
                            <span key={c} className="rounded bg-[var(--ea-surface)] px-2 py-1 text-center">
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div className="flex flex-wrap items-end gap-3 max-w-md">
                    <Input
                      label="Confirm 6-digit code to disable 2FA"
                      value={disableCode}
                      onChange={(e) => setDisableCode(e.target.value)}
                      placeholder="123456"
                    />
                    <Button variant="danger" loading={twoFaBusy} onClick={handleDisable2fa}>
                      Disable 2FA
                    </Button>
                  </div>
                )}
              </div>
            ) : null}
          </Card>

          {/* Passkeys */}
          <Card>
            <CardHeader
              title="Biometric Passkeys (WebAuthn)"
              subtitle="Sign in with Touch ID, Face ID, or hardware security keys."
            />
            {user ? (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-end gap-3 max-w-lg">
                  <Input
                    label="Passkey label"
                    value={passkeyName}
                    onChange={(e) => setPasskeyName(e.target.value)}
                    placeholder="e.g. MacBook Touch ID"
                  />
                  <Button
                    loading={pkBusy}
                    onClick={handleRegisterPasskey}
                    leftIcon={<FingerPrintIcon className="h-4 w-4" />}
                  >
                    Register Passkey
                  </Button>
                </div>

                <div className="divide-y divide-[var(--ea-border)]">
                  {(passkeyData?.passkeys ?? []).map((pk) => (
                    <div key={pk.id} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-semibold text-[var(--ea-ink)]">{pk.name}</p>
                        <p className="text-xs text-[var(--ea-ink-muted)]">
                          Added {pk.createdAt.slice(0, 10)}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeletePasskey(pk.id)}
                        leftIcon={<TrashIcon className="h-4 w-4 text-accent-rose" />}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>

          {/* Change Password */}
          <Card>
            <CardHeader
              title="Change Password"
              subtitle="Updating your password invalidates all active sessions."
            />
            {user ? (
              <form onSubmit={handleChangePassword} className="mt-4 space-y-3 max-w-md">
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
                  leftIcon={<KeyIcon className="h-4 w-4" />}
                >
                  Update Password
                </Button>
              </form>
            ) : null}
          </Card>

          {/* Active Sessions */}
          <Card>
            <CardHeader
              title="Active Sessions"
              subtitle="Monitor and revoke signed-in devices."
              action={
                user ? (
                  <Button size="sm" variant="outline" onClick={handleRevokeOthers}>
                    Revoke all others
                  </Button>
                ) : null
              }
            />
            <div className="mt-4 divide-y divide-[var(--ea-border)]">
              {(sessionData?.sessions ?? []).map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <ComputerDesktopIcon className="h-5 w-5 text-primary" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[var(--ea-ink)]">{s.deviceName}</span>
                        {s.current ? <Badge tone="emerald">Current</Badge> : null}
                      </div>
                      <p className="text-xs text-[var(--ea-ink-muted)]">
                        IP {s.ipAddress} · Last active {s.lastUsedAt.slice(0, 16).replace("T", " ")}
                      </p>
                    </div>
                  </div>
                  {!s.current ? (
                    <Button size="sm" variant="ghost" onClick={() => handleRevokeSession(s.id)}>
                      Revoke
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          </Card>

          {/* Login Activity */}
          <Card>
            <CardHeader title="Recent Login Activity" subtitle="Latest authentication events." />
            <div className="mt-4 divide-y divide-[var(--ea-border)]">
              {(sessionData?.activity ?? []).map((ev) => (
                <div key={ev.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <span className="font-semibold text-[var(--ea-ink)]">
                      {ev.reason || (ev.success ? "Sign in" : "Failed attempt")}
                    </span>
                    <span className="ml-2 text-[var(--ea-ink-muted)]">IP {ev.ipAddress}</span>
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
              ))}
            </div>
          </Card>
        </div>
      )}

      {activeTab === "data" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card>
            <CardHeader
              title="Portable Ledger Exports"
              subtitle="Download your encrypted ledger in CSV, Excel (.xlsx), or PDF."
            />
            <div className="mt-5 flex flex-wrap gap-3">
              <a href="/api/export?format=csv">
                <Button variant="secondary" leftIcon={<ArrowDownTrayIcon className="h-4 w-4" />}>
                  Export CSV
                </Button>
              </a>
              <a href="/api/export?format=xlsx">
                <Button variant="secondary" leftIcon={<ArrowDownTrayIcon className="h-4 w-4" />}>
                  Export Excel
                </Button>
              </a>
              <a href="/api/export?format=pdf">
                <Button leftIcon={<ArrowDownTrayIcon className="h-4 w-4" />}>
                  Export PDF Statement
                </Button>
              </a>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Shareable 30-Day Snapshot"
              subtitle="Generate a read-only progress link without exposing account numbers."
            />
            <div className="mt-5 space-y-3">
              <Button variant="outline" onClick={handleGenerateSnapshot} disabled={!user}>
                Generate Snapshot Link
              </Button>
              {snapshotLink ? (
                <p className="break-all rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface-2)] p-3 text-xs font-mono">
                  {snapshotLink}
                </p>
              ) : null}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
