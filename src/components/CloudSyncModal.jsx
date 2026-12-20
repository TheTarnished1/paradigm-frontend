"use client";

import { useState } from "react";
import {
  X,
  Cloud,
  Copy,
  Check,
  RefreshCw,
  Download,
  Unlink,
  Trash2,
  AlertCircle,
  KeyRound,
} from "lucide-react";

export function CloudSyncModal({
  open,
  syncCreds,
  syncStatus,
  syncError,
  onEnableSync,
  onConnectSyncCode,
  onPushNow,
  onPullNow,
  onDisconnect,
  onDeleteCloudWorkspace,
  onOpenLegal,
  onClose,
}) {
  const [codeInput, setCodeInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState("");
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!open) return null;

  const isConnected = Boolean(syncCreds?.workspaceId && syncCreds?.syncToken);
  const combinedCode = isConnected ? `${syncCreds.workspaceId}:${syncCreds.syncToken}` : "";

  const handleCopyCode = async () => {
    if (!combinedCode) return;
    try {
      await navigator.clipboard.writeText(combinedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleCreate = async () => {
    setBusy(true);
    setLocalError("");
    try {
      await onEnableSync();
    } catch (err) {
      setLocalError(err.message || "Could not enable Neon Cloud Sync.");
    } finally {
      setBusy(false);
    }
  };

  const handleLink = async (e) => {
    e.preventDefault();
    const cleaned = codeInput.trim();
    const sep = cleaned.indexOf(":");
    if (sep <= 0 || sep === cleaned.length - 1) {
      setLocalError("Paste the full Sync Code in the format ws_...:oris_...");
      return;
    }
    const workspaceId = cleaned.slice(0, sep).trim();
    const syncToken = cleaned.slice(sep + 1).trim();

    setBusy(true);
    setLocalError("");
    try {
      await onConnectSyncCode({ workspaceId, syncToken });
      setCodeInput("");
    } catch (err) {
      setLocalError(err.message || "Could not connect with that Sync Code.");
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (fn) => {
    setBusy(true);
    setLocalError("");
    try {
      await fn();
    } catch (err) {
      setLocalError(err.message || "Sync request failed.");
    } finally {
      setBusy(false);
    }
  };

  const displayError = localError || syncError;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-sync-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
        onClick={() => !busy && onClose()}
      />

      <div className="relative z-10 flex max-h-[88vh] w-full max-w-[520px] flex-col overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-overlay)]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface-subtle px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Cloud size={16} className="text-accent" />
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                NEON LAKEBASE POSTGRES SYNC
              </div>
              <h2 id="cloud-sync-title" className="m-0 text-base font-bold text-ink">
                {isConnected ? "Cloud Sync Connected" : "Sync Phone & Laptop"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => !busy && onClose()}
            aria-label="Close cloud sync modal"
            className="grid size-8 place-items-center rounded-lg border border-border bg-surface text-muted hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {!isConnected ? (
            <>
              <p className="m-0 text-xs leading-relaxed text-muted">
                Oris works offline in your browser by default. Enable Neon Cloud Sync to back up
                your courses, notes, spaced-repetition schedule, and mistake ledger to Lakebase
                Postgres — and sync across your phone and laptop with a private Sync Code.
              </p>

              <div className="rounded-[12px] border border-border bg-surface-subtle p-4 space-y-3">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                  Option A — Start a New Cloud Workspace
                </div>
                <p className="m-0 text-xs text-muted">
                  Generates a private Sync Code and backs up your current browser workspace right
                  now.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCreate}
                  className="inline-flex items-center gap-2 rounded-[9px] bg-ink px-4 py-2 text-xs font-semibold text-bg hover:opacity-90 disabled:opacity-50"
                >
                  <Cloud size={14} />
                  <span>{busy ? "Creating workspace..." : "Enable Neon Cloud Sync"}</span>
                </button>
              </div>

              <form
                onSubmit={handleLink}
                className="rounded-[12px] border border-border bg-surface-subtle p-4 space-y-3"
              >
                <label
                  htmlFor="oris-sync-code-input"
                  className="block font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink"
                >
                  Option B — Link Another Device (Paste Sync Code)
                </label>
                <input
                  id="oris-sync-code-input"
                  type="password"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="ws_...:oris_..."
                  className="w-full rounded-[9px] border border-border bg-surface px-3 py-2 font-mono text-xs text-ink placeholder:text-muted/65 focus:border-ink focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy || !codeInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-[9px] border border-ink bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-ink hover:text-bg disabled:opacity-40"
                >
                  <KeyRound size={13} />
                  <span>Connect &amp; Pull Workspace</span>
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="rounded-[12px] border border-accent-rule/60 bg-surface-subtle p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                    WORKSPACE ACTIVE
                  </span>
                  <span className="font-mono text-[10px] uppercase text-muted">
                    {syncStatus === "syncing"
                      ? "Syncing..."
                      : syncCreds.lastSyncedAt
                        ? `Synced ${new Date(syncCreds.lastSyncedAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}`
                        : "Connected"}
                  </span>
                </div>
                <div className="font-mono text-xs text-ink">
                  ID: <strong>{syncCreds.workspaceId}</strong>
                </div>
                <p className="m-0 text-[11.5px] leading-relaxed text-muted">
                  Save your Sync Code privately — paste it into Oris on your phone or laptop to sync
                  your courses, notes, and mastery live.
                </p>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-ink"
                >
                  {copied ? <Check size={13} className="text-accent" /> : <Copy size={13} />}
                  <span>{copied ? "Copied Sync Code" : "Copy Sync Code for Other Device"}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(onPushNow)}
                  className="inline-flex items-center gap-1.5 rounded-[9px] bg-ink px-3.5 py-2 text-xs font-semibold text-bg hover:opacity-90 disabled:opacity-50"
                >
                  <RefreshCw size={13} />
                  <span>Push Local → Cloud</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(onPullNow)}
                  className="inline-flex items-center gap-1.5 rounded-[9px] border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-ink disabled:opacity-50"
                >
                  <Download size={13} />
                  <span>Pull Cloud → Local</span>
                </button>
              </div>

              <div className="rounded-[10px] border border-border bg-surface-subtle p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Data Control &amp; Erasure
                  </span>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-accent-linen hover:underline disabled:opacity-50"
                    >
                      <Trash2 size={11} />
                      <span>Delete Cloud Copy</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-[6px] border border-border bg-surface px-2 py-1 font-mono text-[10px] text-muted hover:text-ink"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runAction(onDeleteCloudWorkspace)}
                        className="rounded-[6px] bg-ink px-2.5 py-1 font-mono text-[10px] font-semibold text-bg hover:opacity-90 disabled:opacity-50"
                      >
                        {busy ? "Deleting..." : "Confirm Permanent Delete"}
                      </button>
                    </div>
                  )}
                </div>
                <p className="m-0 text-[11px] leading-relaxed text-muted">
                  Permanently deletes your workspace and synced courses, notes, and logs from Neon
                  Postgres while keeping your local browser copy intact.
                </p>
              </div>
            </>
          )}

          <p className="m-0 text-[11px] leading-relaxed text-muted">
            Cloud Sync is optional and linked only to your random Sync Code (no email required).{" "}
            {onOpenLegal && (
              <button
                type="button"
                onClick={() => onOpenLegal("privacy")}
                className="font-medium text-accent-linen underline underline-offset-2 hover:text-ink"
              >
                Read Privacy Policy
              </button>
            )}
          </p>

          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[10px] border border-accent-rule bg-surface-subtle p-3 text-xs text-accent-linen"
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{displayError}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between border-t border-border bg-surface-subtle px-5 py-3.5">
          {isConnected ? (
            <button
              type="button"
              onClick={onDisconnect}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-linen hover:underline"
            >
              <Unlink size={13} />
              <span>Disconnect This Device</span>
            </button>
          ) : (
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
              eu-central-1 · Postgres 18
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-[9px] border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-ink hover:border-ink"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
