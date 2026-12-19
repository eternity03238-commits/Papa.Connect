"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SyncError, type SyncApi } from "@/lib/sync/syncer";
import type { WireEvent } from "@/lib/sync/wire";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** E-mail accounts: only when configured and not switched off (static hosting uses the access code). */
export const accountsEnabled = Boolean(url && key) && process.env.NEXT_PUBLIC_ACCOUNTS !== "off";
/** Zugangscode sync: device-to-device without account (static variant). */
export const codeSyncEnabled = Boolean(url && key) && process.env.NEXT_PUBLIC_CODE_SYNC === "1";
export const supabaseUrl = url ?? "";
export const supabaseKey = key ?? "";

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!accountsEnabled || typeof window === "undefined") return null;
  client ??= createBrowserClient(url!, key!);
  return client;
}

export function createSupabaseSyncApi(sb: SupabaseClient): SyncApi {
  return {
    async pull() {
      const rows: WireEvent[] = [];
      const page = 1000;
      for (let from = 0; ; from += page) {
        const { data, error } = await sb
          .from("learning_events")
          .select("id, type, lesson_id, occurred_at, payload")
          .order("occurred_at", { ascending: true })
          .range(from, from + page - 1);
        if (error) throw new SyncError(error.message, error.code ?? null);
        rows.push(...((data ?? []) as WireEvent[]));
        if (!data || data.length < page) break;
      }
      return rows;
    },
    async push(batch) {
      const { data, error } = await sb.rpc("sync_learning_events", { p_events: batch });
      if (error) throw new SyncError(error.message, error.code ?? null);
      const row = (Array.isArray(data) ? data[0] : data) as { xp_total?: number } | null;
      return { xpTotal: row?.xp_total ?? 0 };
    },
  };
}
