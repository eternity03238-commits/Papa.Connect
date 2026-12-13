import type { LearningEvent } from "@/lib/engine/events";

/** Shape expected by public.sync_learning_events(jsonb) and stored in learning_events. */
export interface WireEvent {
  id: string;
  type: LearningEvent["type"];
  lesson_id: number;
  occurred_at: string;
  payload: Record<string, unknown>;
}

const PAYLOAD_KEYS: Record<LearningEvent["type"], readonly string[]> = {
  lesson_started: ["version"],
  lesson_completed: ["version"],
  choice_submitted: ["optionId", "quality"],
  free_answer: ["selfAssessment"],
  transfer_done: ["selfAssessment"],
  review_graded: ["grade", "cycle"],
  lesson_skipped: [],
  mission_accepted: [],
  mission_reflected: [],
};

/** Only whitelisted, structured fields leave the device – never free text. */
export function toWire(e: LearningEvent): WireEvent {
  const source = e as unknown as Record<string, unknown>;
  const payload: Record<string, unknown> = {};
  for (const key of PAYLOAD_KEYS[e.type]) if (key in source) payload[key] = source[key];
  return { id: e.id, type: e.type, lesson_id: e.lessonId, occurred_at: e.at, payload };
}

export function fromWire(w: WireEvent): LearningEvent {
  return {
    ...w.payload,
    id: w.id,
    type: w.type,
    lessonId: w.lesson_id,
    at: new Date(w.occurred_at).toISOString(),
  } as LearningEvent;
}
