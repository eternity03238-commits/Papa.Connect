import type { LearningEvent } from "@/lib/engine/events";
import type { ProgressRepository } from "@/lib/progress/repository";
import { fromWire, toWire, type WireEvent } from "./wire";

/**
 * Outbox sync between the local event log and the account.
 *
 * - The local log stays the source for the UI (works offline, instant feedback).
 * - Every event id that the server has confirmed is remembered in `SyncedIds`.
 * - push: unsynced events go to sync_learning_events in batches of ≤ 200. The server
 *   deduplicates by id and awards XP in one transaction, so retries are always safe.
 * - pull: events from other devices are merged into the local log by id.
 * - A batch rejected as invalid (22023) is retried event by event, so one bad event
 *   can never block the outbox. Rejected events are kept locally and reported.
 */

export interface SyncApi {
  pull(): Promise<WireEvent[]>;
  push(batch: WireEvent[]): Promise<{ xpTotal: number }>;
}

export interface SyncedIds {
  load(): Set<string>;
  add(ids: Iterable<string>): void;
  clear(): void;
}

export class SyncError extends Error {
  constructor(
    message: string,
    readonly code: string | null,
  ) {
    super(message);
  }
}

export interface SyncResult {
  pushed: number;
  pulled: number;
  rejected: string[];
  xpTotal: number | null;
}

export const BATCH_SIZE = 200;

export async function syncNow(
  repo: ProgressRepository,
  api: SyncApi,
  synced: SyncedIds,
  opts: { pull?: boolean } = {},
): Promise<SyncResult> {
  const result: SyncResult = { pushed: 0, pulled: 0, rejected: [], xpTotal: null };

  if (opts.pull) {
    const remote = await api.pull();
    const local = new Set(repo.load().map((e) => e.id));
    const incoming: LearningEvent[] = remote.filter((w) => !local.has(w.id)).map(fromWire);
    if (incoming.length) repo.append(incoming);
    synced.add(remote.map((w) => w.id));
    result.pulled = incoming.length;
  }

  const done = synced.load();
  const pending = repo.load().filter((e) => !done.has(e.id));
  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const batch = pending.slice(i, i + BATCH_SIZE).map(toWire);
    try {
      const { xpTotal } = await api.push(batch);
      synced.add(batch.map((w) => w.id));
      result.pushed += batch.length;
      result.xpTotal = xpTotal;
    } catch (err) {
      if (!(err instanceof SyncError) || err.code !== "22023") throw err;
      for (const one of batch) {
        try {
          const { xpTotal } = await api.push([one]);
          synced.add([one.id]);
          result.pushed += 1;
          result.xpTotal = xpTotal;
        } catch (inner) {
          if (inner instanceof SyncError && inner.code === "22023") {
            synced.add([one.id]); // never retried, but kept in the local log
            result.rejected.push(one.id);
          } else {
            throw inner;
          }
        }
      }
    }
  }
  return result;
}

export function createSyncedIds(storage: Storage | null, userId: string): SyncedIds {
  const key = `papa-connect:synced:v1:${userId}`;
  let memory = new Set<string>();
  const read = (): Set<string> => {
    if (!storage) return memory;
    try {
      const raw = storage.getItem(key);
      return new Set(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      return new Set();
    }
  };
  return {
    load: read,
    add(ids) {
      const next = read();
      for (const id of ids) next.add(id);
      if (!storage) {
        memory = next;
        return;
      }
      try {
        storage.setItem(key, JSON.stringify([...next]));
      } catch {
        memory = next;
      }
    },
    clear() {
      memory = new Set();
      try {
        storage?.removeItem(key);
      } catch {
        /* ignore */
      }
    },
  };
}
