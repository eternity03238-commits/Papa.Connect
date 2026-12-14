"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { accountsEnabled, createSupabaseSyncApi, getSupabase } from "@/lib/supabase/client";
import { useLearning } from "@/lib/progress/LearningProvider";
import { createSyncedIds, syncNow, type SyncedIds } from "@/lib/sync/syncer";
import { ui } from "@/content/ui";
import {
  clearPrefs,
  fromProfileRow,
  readPrefs,
  subscribePrefs,
  toProfileRow,
  writePrefs,
} from "@/lib/prefs/preferences";

export const PRIVACY_NOTICE_VERSION = "2026-12-draft-1";
const PENDING_CONSENT_KEY = "papa-connect:pending-consent";
/** Which account the local event log belongs to. Unknown owner + local events ⇒ ask before import. */
const DEVICE_OWNER_KEY = "papa-connect:device-owner";

type Status = "disabled" | "loading" | "signed_out" | "signed_in";
type SyncState = "idle" | "syncing" | "offline" | "error";

interface AccountContextValue {
  status: Status;
  email: string | null;
  sync: { state: SyncState; lastSyncedAt: string | null; message: string | null };
  sendMagicLink: (
    email: string,
    acceptedPrivacy: boolean,
  ) => Promise<{ ok: true } | { ok: false; message: string }>;
  verifyCode: (
    email: string,
    code: string,
  ) => Promise<{ ok: true } | { ok: false; message: string }>;
  syncNow: () => Promise<void>;
  /** Local events not yet confirmed by the server. */
  pendingCount: () => number;
  /** Signs out; returns "pending" (and stays signed in) if unsynced progress would be lost, unless forced. */
  signOut: (opts?: { force?: boolean }) => Promise<"signed_out" | "pending">;
  /** First sign-in on a device that already holds preview progress: ask before carrying it over (C08). */
  importPrompt: { count: number } | null;
  resolveImport: (choice: "import" | "discard") => void;
  deleteAccount: () => Promise<"deleted" | "reauth" | "error">;
}

const AccountContext = createContext<AccountContextValue | null>(null);

function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Plain-language messages; errors say what happened and what to do. */
function authMessage(err: { message?: string; status?: number; code?: string } | null): string {
  if (!err) return "Das hat nicht geklappt. Bitte versuche es noch einmal.";
  if (err.status === 429 || err.code === "over_email_send_rate_limit")
    return "Es wurden gerade zu viele Anmeldelinks angefordert. Bitte warte ein paar Minuten.";
  if (err.code === "otp_expired") return "Der Code ist abgelaufen. Fordere einen neuen Link an.";
  if (err.code === "email_address_invalid")
    return "Diese E-Mail-Adresse wird nicht angenommen. Prüfe die Schreibweise.";
  return "Das hat nicht geklappt. Prüfe deine Verbindung und versuche es noch einmal.";
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const { repository } = useLearning();
  const [status, setStatus] = useState<Status>(accountsEnabled ? "loading" : "disabled");
  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  /** Events recorded after this moment belong to the signed-in user, not to the preview. */
  const [signInAt, setSignInAt] = useState<string | null>(null);
  const [sync, setSync] = useState<AccountContextValue["sync"]>({
    state: "idle",
    lastSyncedAt: null,
    message: null,
  });
  const running = useRef<Promise<void> | null>(null);
  const again = useRef(false);
  const syncedRef = useRef<SyncedIds | null>(null);
  const runSyncRef = useRef<((pull: boolean) => Promise<void>) | null>(null);
  const holdPush = useRef(false);
  const [importPrompt, setImportPrompt] = useState<{ count: number } | null>(null);

  // --- session ---------------------------------------------------------------
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    let active = true;
    sb.auth.getSession().then(({ data }) => {
      if (!active) return;
      const u = data.session?.user ?? null;
      setUserId(u?.id ?? null);
      setEmail(u?.email ?? null);
      setSignInAt(u?.last_sign_in_at ?? null);
      setStatus(u ? "signed_in" : "signed_out");
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUserId(u?.id ?? null);
      setEmail(u?.email ?? null);
      setSignInAt(u?.last_sign_in_at ?? null);
      setStatus(u ? "signed_in" : "signed_out");
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // --- sync --------------------------------------------------------------------
  const runSync = useCallback(
    async (pull: boolean) => {
      const sb = getSupabase();
      if (!sb || !userId || holdPush.current) return;
      if (running.current) {
        again.current = true;
        return running.current;
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSync((s) => ({
          ...s,
          state: "offline",
          message: `${ui.offline.pending}. ${ui.offline.title}.`,
        }));
        return;
      }
      syncedRef.current ??= createSyncedIds(safeStorage(), userId);
      setSync((s) => ({ ...s, state: "syncing", message: null }));
      running.current = (async () => {
        try {
          const r = await syncNow(repository, createSupabaseSyncApi(sb), syncedRef.current!, {
            pull,
          });
          setSync({
            state: "idle",
            lastSyncedAt: new Date().toISOString(),
            message: r.rejected.length
              ? `${r.rejected.length} Eintrag konnte nicht gesichert werden und bleibt nur auf diesem Gerät.`
              : ui.offline.synced,
          });
        } catch {
          setSync((s) => ({
            ...s,
            state: "error",
            message: `${ui.errors["503"].title}. ${ui.errors["503"].body}`,
          }));
        } finally {
          running.current = null;
          if (again.current) {
            again.current = false;
            void runSyncRef.current?.(false);
          }
        }
      })();
      return running.current;
    },
    [repository, userId],
  );
  useEffect(() => {
    runSyncRef.current = runSync;
  }, [runSync]);

  // first sync after sign-in: pull + push (carries over preview progress), record consent
  useEffect(() => {
    if (status !== "signed_in" || !userId) return;
    const synced = createSyncedIds(safeStorage(), userId);
    syncedRef.current = synced;
    const sbForImport = getSupabase();
    const storageForOwner = safeStorage();
    const ownedByUser =
      storageForOwner?.getItem(DEVICE_OWNER_KEY) === userId || synced.load().size > 0;
    const signedInAt = signInAt ? new Date(signInAt).toISOString() : null;
    const previewEvents = () => repository.load().filter((e) => !signedInAt || e.at < signedInAt);
    if (!ownedByUser && previewEvents().length === 0)
      storageForOwner?.setItem(DEVICE_OWNER_KEY, userId);
    if (sbForImport && !ownedByUser && previewEvents().length > 0) {
      // Preview progress on this device: never carry it into an account unnoticed.
      holdPush.current = true;
      void createSupabaseSyncApi(sbForImport)
        .pull()
        .then((remote) => {
          const remoteIds = new Set(remote.map((w) => w.id));
          const foreign = previewEvents().filter((e) => !remoteIds.has(e.id)).length;
          if (foreign > 0) {
            setImportPrompt({ count: foreign });
          } else {
            storageForOwner?.setItem(DEVICE_OWNER_KEY, userId);
            holdPush.current = false;
            void runSync(true);
          }
        })
        .catch(() => {
          setImportPrompt({ count: previewEvents().length });
        });
    } else {
      queueMicrotask(() => void runSync(true));
    }
    const sb = getSupabase();
    const storage = safeStorage();
    if (sb && storage?.getItem(PENDING_CONSENT_KEY)) {
      void sb
        .from("consents")
        .upsert(
          { user_id: userId, type: "privacy_notice", version: PRIVACY_NOTICE_VERSION },
          { onConflict: "user_id,type,version", ignoreDuplicates: true },
        )
        .then(({ error }) => {
          if (!error) storage.removeItem(PENDING_CONSENT_KEY);
        });
    }
  }, [status, userId, signInAt, runSync, repository]);

  // onboarding preferences ↔ profiles (newest onboarding wins; afterwards local edits are pushed)
  useEffect(() => {
    const sb = getSupabase();
    if (!sb || status !== "signed_in" || !userId) return;
    let active = true;
    void sb
      .from("profiles")
      .select("goals, learning_time, contact_forms, onboarding_completed_at")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        const remote = fromProfileRow(data as Record<string, unknown> | null);
        const local = readPrefs();
        if (remote.onboardedAt && (!local.onboardedAt || remote.onboardedAt > local.onboardedAt)) {
          writePrefs(remote);
        } else if (local.onboardedAt && local.onboardedAt !== remote.onboardedAt) {
          void sb.from("profiles").update(toProfileRow(local)).eq("user_id", userId);
        }
      });
    const unsubscribe = subscribePrefs(() => {
      const local = readPrefs();
      if (local.onboardedAt)
        void sb.from("profiles").update(toProfileRow(local)).eq("user_id", userId);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [status, userId]);

  // push after local changes (debounced), when back online and when the app returns to view
  useEffect(() => {
    if (status !== "signed_in") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = repository.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(() => void runSync(false), 1200);
    });
    const onOnline = () => void runSync(false);
    const onVisible = () => {
      if (document.visibilityState === "visible") void runSync(true);
    };
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      unsubscribe();
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [status, repository, runSync]);

  // --- actions -------------------------------------------------------------------
  const sendMagicLink = useCallback<AccountContextValue["sendMagicLink"]>(
    async (address, acceptedPrivacy) => {
      const sb = getSupabase();
      if (!sb)
        return { ok: false, message: "Konten sind in dieser Vorschau noch nicht aktiviert." };
      if (!acceptedPrivacy)
        return { ok: false, message: "Bitte bestätige zuerst den Datenschutzhinweis." };
      safeStorage()?.setItem(PENDING_CONSENT_KEY, "1");
      const { error } = await sb.auth.signInWithOtp({
        email: address,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          shouldCreateUser: true,
        },
      });
      return error ? { ok: false, message: authMessage(error) } : { ok: true };
    },
    [],
  );

  const verifyCode = useCallback<AccountContextValue["verifyCode"]>(async (address, code) => {
    const sb = getSupabase();
    if (!sb) return { ok: false, message: "Konten sind in dieser Vorschau noch nicht aktiviert." };
    const { error } = await sb.auth.verifyOtp({
      email: address,
      token: code.trim(),
      type: "email",
    });
    return error ? { ok: false, message: authMessage(error) } : { ok: true };
  }, []);

  const clearDevice = useCallback(
    (sb: SupabaseClient | null) => {
      syncedRef.current?.clear();
      syncedRef.current = null;
      repository.clear(); // shared devices: nothing stays behind after signing out
      safeStorage()?.removeItem(DEVICE_OWNER_KEY);
      clearPrefs();
      return sb;
    },
    [repository],
  );

  const pendingCount = useCallback(() => {
    const done = syncedRef.current?.load() ?? new Set<string>();
    return repository.load().filter((e) => !done.has(e.id)).length;
  }, [repository]);

  const signOut = useCallback<AccountContextValue["signOut"]>(
    async (opts) => {
      const sb = getSupabase();
      if (!sb) return "signed_out";
      if (!holdPush.current) {
        try {
          await runSync(false); // last chance to save unsynced progress
        } catch {
          /* handled below */
        }
      }
      if (!opts?.force && !holdPush.current && pendingCount() > 0) return "pending";
      await sb.auth.signOut({ scope: "local" });
      holdPush.current = false;
      setImportPrompt(null);
      clearDevice(sb);
      return "signed_out";
    },
    [runSync, clearDevice, pendingCount],
  );

  const resolveImport = useCallback(
    (choice: "import" | "discard") => {
      if (choice === "discard") repository.clear();
      if (userId) safeStorage()?.setItem(DEVICE_OWNER_KEY, userId);
      holdPush.current = false;
      setImportPrompt(null);
      void runSync(true);
    },
    [repository, runSync, userId],
  );

  const deleteAccount = useCallback<AccountContextValue["deleteAccount"]>(async () => {
    const sb = getSupabase();
    if (!sb) return "error";
    const { error } = await sb.rpc("delete_my_account");
    if (error) return error.code === "42501" ? "reauth" : "error";
    await sb.auth.signOut({ scope: "local" });
    clearDevice(sb);
    return "deleted";
  }, [clearDevice]);

  const value = useMemo<AccountContextValue>(
    () => ({
      status,
      email,
      sync,
      sendMagicLink,
      verifyCode,
      syncNow: () => runSync(true),
      pendingCount,
      signOut,
      importPrompt,
      resolveImport,
      deleteAccount,
    }),
    [
      status,
      email,
      sync,
      sendMagicLink,
      verifyCode,
      runSync,
      pendingCount,
      signOut,
      importPrompt,
      resolveImport,
      deleteAccount,
    ],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used inside <AccountProvider>");
  return ctx;
}
