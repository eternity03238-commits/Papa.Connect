import { normalizeLog, type LearningEvent } from "@/lib/engine/events";

/**
 * Persistence boundary. M0 ships the local adapter only (no login, data stays in this
 * browser). M1 adds a Supabase adapter with an outbox: same interface, server-side
 * deduplication by event id, XP via server transaction.
 */
export interface ProgressRepository {
  load(): LearningEvent[];
  append(events: LearningEvent[]): void;
  clear(): void;
  subscribe(listener: () => void): () => void;
}

const KEY = "papa-connect:events:v1";

export function createLocalRepository(storage: Storage | null = safeStorage()): ProgressRepository {
  let memory: LearningEvent[] = [];
  let snapshot: LearningEvent[] | null = null;
  const listeners = new Set<() => void>();
  const emit = () => {
    snapshot = null;
    listeners.forEach((l) => l());
  };

  const read = (): LearningEvent[] => {
    if (!storage) return memory;
    try {
      const raw = storage.getItem(KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as LearningEvent[]) : [];
    } catch {
      return [];
    }
  };

  const write = (events: LearningEvent[]) => {
    if (!storage) {
      memory = events;
      return;
    }
    try {
      storage.setItem(KEY, JSON.stringify(events));
    } catch {
      memory = events; // quota / private mode: keep session-only
    }
  };

  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) emit();
  };

  return {
    load() {
      if (!snapshot) snapshot = normalizeLog(read());
      return snapshot;
    },
    append(events) {
      write(normalizeLog([...read(), ...events]));
      emit();
    },
    clear() {
      if (storage) storage.removeItem(KEY);
      memory = [];
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1 && typeof window !== "undefined")
        window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        if (!listeners.size && typeof window !== "undefined")
          window.removeEventListener("storage", onStorage);
      };
    },
  };
}

function safeStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}
