import { SyncError, type SyncApi } from "@/lib/sync/syncer";
import type { WireEvent } from "@/lib/sync/wire";

/**
 * Zugangscode: PAPA-XXXX-XXXX-XXXX-XXXX, 16 characters from a 32-letter alphabet (80 bits).
 * No I/O/0/1, so it can be read aloud and typed without confusion.
 */
export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_RE = /^PAPA(-[A-HJ-NP-Z2-9]{4}){4}$/;

export function generateCode(random: (n: number) => Uint8Array = cryptoBytes): string {
  const bytes = random(16);
  const chars = [...bytes].map((b) => CODE_ALPHABET[b & 31]).join("");
  return `PAPA-${chars.match(/.{4}/g)!.join("-")}`;
}

/** Accepts lower case, spaces and missing dashes; returns the canonical form or null. */
export function normalizeCode(input: string): string | null {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = raw.startsWith("PAPA") ? raw.slice(4) : raw;
  if (body.length !== 16) return null;
  const code = `PAPA-${body.match(/.{4}/g)!.join("-")}`;
  return CODE_RE.test(code) ? code : null;
}

function cryptoBytes(n: number): Uint8Array {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return a;
}

export interface CodeRpc {
  call<T>(fn: string, args: Record<string, unknown>): Promise<T>;
}

/** PostgREST RPC over fetch, with the public (publishable) key only. */
export function createCodeRpc(url: string, key: string, fetchImpl: typeof fetch = fetch): CodeRpc {
  return {
    async call<T>(fn: string, args: Record<string, unknown>) {
      const res = await fetchImpl(`${url.replace(/\/$/, "")}/rest/v1/rpc/${fn}`, {
        method: "POST",
        headers: { apikey: key, "Content-Type": "application/json" },
        body: JSON.stringify(args),
      });
      const text = await res.text();
      const body = text ? (JSON.parse(text) as unknown) : null;
      if (!res.ok) {
        const e = (body ?? {}) as { message?: string; code?: string };
        throw new SyncError(e.message ?? `HTTP ${res.status}`, e.code ?? null);
      }
      return body as T;
    },
  };
}

interface PulledRow extends WireEvent {
  seq: number;
}

export function createCodeSyncApi(rpc: CodeRpc, code: string): SyncApi {
  return {
    async pull() {
      const rows: WireEvent[] = [];
      for (let after = 0; ;) {
        const page = await rpc.call<PulledRow[]>("code_pull", { p_code: code, p_after: after });
        for (const r of page)
          rows.push({
            id: r.id,
            type: r.type,
            lesson_id: r.lesson_id,
            occurred_at: r.occurred_at,
            payload: r.payload,
          });
        if (page.length < 1000) break;
        after = page[page.length - 1]?.seq ?? after;
      }
      return rows;
    },
    async push(batch) {
      await rpc.call<number>("code_push", { p_code: code, p_events: batch });
      return { xpTotal: 0 };
    },
  };
}
