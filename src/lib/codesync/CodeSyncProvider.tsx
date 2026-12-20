"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useLearning } from "@/lib/progress/LearningProvider";
import { codeSyncEnabled, supabaseKey, supabaseUrl } from "@/lib/supabase/client";
import { createSyncedIds, syncNow, SyncError } from "@/lib/sync/syncer";
import { createCodeRpc, createCodeSyncApi, generateCode, normalizeCode } from "./code";

/**
 * Zugangscode-Sync (static variant): every device that knows the code shares one event log.
 * The local log stays the source for the UI; the code space is a mirror, merged by event id.
 */

const CODE_KEY = "papa-connect:code:v1";
const HASH_RE = /(?:^#|&)zugang=([A-Za-z0-9-]+)/;

export type CodeSyncState =
  | { kind: "idle" }
  | { kind: "syncing" }
  | { kind: "ok"; at: number }
  | { kind: "offline" }
  | { kind: "error"; message: string };

interface CodeSyncValue {
  enabled: boolean;
  code: string | null;
  state: CodeSyncState;
  /** code from an invitation link that waits for confirmation */
  invitation: string | null;
  create(): Promise<void>;
  join(input: string): Promise<"ok" | "invalid" | "unknown" | "offline">;
  leave(): void;
  dismissInvitation(): void;
  syncNow(): Promise<void>;
  inviteLink(): string;
}

const Ctx = createContext<CodeSyncValue | null>(null);

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

const listeners = new Set<() => void>();
function readCode(): string | null {
  return storage()?.getItem(CODE_KEY) ?? null;
}
function writeCode(code: string | null) {
  const s = storage();
  try {
    if (code) s?.setItem(CODE_KEY, code);
    else s?.removeItem(CODE_KEY);
  } catch {
    /* private mode: code lives for this session only */
  }
  listeners.forEach((l) => l());
}
function subscribeCode(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === CODE_KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function CodeSyncProvider({ children }: { children: ReactNode }) {
  const { repository } = useLearning();
  const code = useSyncExternalStore(subscribeCode, readCode, () => null);
  const [state, setState] = useState<CodeSyncState>({ kind: "idle" });
  const [invitation, setInvitation] = useState<string | null>(null);
  const busy = useRef(false);
  const again = useRef(false);
  const rpc = useRef(codeSyncEnabled ? createCodeRpc(supabaseUrl, supabaseKey) : null);

  const run = useCallback(
    async (activeCode: string, pull: boolean): Promise<void> => {
      const api = rpc.current;
      if (!api) return;
      if (busy.current) {
        again.current = true;
        return;
      }
      busy.current = true;
      let withPull = pull;
      do {
        again.current = false;
        setState({ kind: "syncing" });
        try {
          const synced = createSyncedIds(storage(), `code:${activeCode}`);
          await syncNow(repository, createCodeSyncApi(api, activeCode), synced, { pull: withPull });
          setState({ kind: "ok", at: Date.now() });
        } catch (err) {
          setState(
            err instanceof SyncError
              ? { kind: "error", message: err.message }
              : { kind: "offline" },
          );
        }
        withPull = false;
      } while (again.current);
      busy.current = false;
    },
    [repository],
  );

  // invitation link: #zugang=PAPA-…; the hash is removed right away so it does not stay in history
  useEffect(() => {
    if (!codeSyncEnabled) return;
    const m = window.location.hash.match(HASH_RE);
    if (!m) return;
    const invited = normalizeCode(m[1] ?? "");
    history.replaceState(null, "", window.location.pathname + window.location.search);
    if (invited && invited !== readCode()) queueMicrotask(() => setInvitation(invited));
  }, []);

  // first sync, then after local changes, when online again and when the app returns to view
  useEffect(() => {
    if (!codeSyncEnabled || !code) return;
    queueMicrotask(() => void run(code, true));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = repository.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(() => void run(code, false), 1200);
    });
    const onOnline = () => void run(code, true);
    const onVisible = () => {
      if (document.visibilityState === "visible") void run(code, true);
    };
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      unsubscribe();
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [code, repository, run]);

  const value: CodeSyncValue = {
    enabled: codeSyncEnabled,
    code,
    state,
    invitation,
    async create() {
      if (!rpc.current) return;
      const fresh = generateCode();
      setState({ kind: "syncing" });
      try {
        await rpc.current.call("code_create", { p_code: fresh });
      } catch (err) {
        setState(
          err instanceof SyncError ? { kind: "error", message: err.message } : { kind: "offline" },
        );
        throw err;
      }
      writeCode(fresh);
    },
    async join(input) {
      const normalized = normalizeCode(input);
      if (!normalized) return "invalid";
      if (!rpc.current) return "offline";
      try {
        const exists = await rpc.current.call<boolean>("code_exists", { p_code: normalized });
        if (!exists) return "unknown";
      } catch (err) {
        return err instanceof SyncError ? "invalid" : "offline";
      }
      setInvitation(null);
      writeCode(normalized);
      return "ok";
    },
    leave() {
      writeCode(null);
      setState({ kind: "idle" });
    },
    dismissInvitation() {
      setInvitation(null);
    },
    async syncNow() {
      if (code) await run(code, true);
    },
    inviteLink() {
      if (!code) return "";
      const base = window.location.origin + (process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/today/";
      return `${base}#zugang=${code}`;
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCodeSync(): CodeSyncValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCodeSync outside CodeSyncProvider");
  return v;
}
