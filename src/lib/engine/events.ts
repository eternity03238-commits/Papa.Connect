/**
 * Append-only learning events. Progress, reviews and XP are *derived* from this log,
 * so offline sync conflicts are resolved by recomputation (PRODUCT.md §4 Daten und Sync).
 * Every event carries a client-generated UUID that the server uses for deduplication.
 *
 * Privacy: free-text answers and reflections are never part of the event log.
 */

export type SelfAssessment = "sure" | "partly" | "unsure";
export type OptionQuality = "helpful" | "partial" | "unhelpful";

interface Base {
  /** client event id (UUID) – idempotency key for sync */
  id: string;
  /** ISO-8601 timestamp in UTC */
  at: string;
  lessonId: number;
}

export type LearningEvent =
  | (Base & { type: "lesson_started"; version: number })
  | (Base & { type: "choice_submitted"; optionId: string; quality: OptionQuality })
  | (Base & { type: "free_answer"; selfAssessment: SelfAssessment | null })
  | (Base & { type: "transfer_done"; selfAssessment: SelfAssessment | null })
  | (Base & { type: "lesson_completed"; version: number })
  | (Base & { type: "lesson_skipped" })
  | (Base & { type: "mission_accepted" })
  | (Base & { type: "mission_reflected" })
  | (Base & { type: "review_graded"; grade: "sure" | "unsure" | "skipped"; cycle: number });

export type LearningEventType = LearningEvent["type"];

/** Distributive Omit so each union member keeps its own fields. */
export type NewEvent = LearningEvent extends infer E
  ? E extends LearningEvent
    ? Omit<E, "id" | "at">
    : never
  : never;

export function newEventId(): string {
  return globalThis.crypto.randomUUID();
}

/** Deduplicate by id and order by time (stable on id) – a pure, replayable log. */
export function normalizeLog(events: readonly LearningEvent[]): LearningEvent[] {
  const byId = new Map<string, LearningEvent>();
  for (const e of events) if (!byId.has(e.id)) byId.set(e.id, e);
  return [...byId.values()].sort((a, b) =>
    a.at === b.at ? a.id.localeCompare(b.id) : a.at.localeCompare(b.at),
  );
}
