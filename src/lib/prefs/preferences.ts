import type { SkillDimension } from "@/content/schema";
import { SKILL_DIMENSIONS, CONTACT_FORMS, LEARNING_TIMES } from "@/content/schema";

export type LearningTime = (typeof LEARNING_TIMES)[number];
export type ContactForm = (typeof CONTACT_FORMS)[number];

/** Onboarding answers the user chose to keep. Quiz responses are never part of this. */
export interface Preferences {
  goals: SkillDimension[];
  learningTime: LearningTime | null;
  contactForms: ContactForm[];
  onboardedAt: string | null;
}

export const EMPTY_PREFS: Preferences = {
  goals: [],
  learningTime: null,
  contactForms: [],
  onboardedAt: null,
};
const KEY = "papa-connect:prefs:v1";
const EVENT = "papa-connect:prefs-change";

/** Sanitises anything read from storage or the server against the known value sets. */
export function sanitizePrefs(raw: unknown): Preferences {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const list = <T extends string>(v: unknown, allowed: readonly T[]) =>
    Array.isArray(v) ? [...new Set(v.filter((x): x is T => allowed.includes(x as T)))] : [];
  return {
    goals: list(r.goals, SKILL_DIMENSIONS),
    learningTime: LEARNING_TIMES.includes(r.learningTime as LearningTime)
      ? (r.learningTime as LearningTime)
      : null,
    contactForms: list(r.contactForms, CONTACT_FORMS),
    onboardedAt: typeof r.onboardedAt === "string" ? r.onboardedAt : null,
  };
}

let cache: { raw: string | null; value: Preferences } | null = null;

export function readPrefs(): Preferences {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    /* storage unavailable */
  }
  if (cache && cache.raw === raw) return cache.value;
  const value = raw ? sanitizePrefs(JSON.parse(raw)) : EMPTY_PREFS;
  cache = { raw, value };
  return value;
}

export function writePrefs(p: Preferences): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(sanitizePrefs(p)));
  } catch {
    /* keep going without persistence */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function clearPrefs(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribePrefs(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

/** Suggest focus areas from the optional quiz: lowest scores first, at most three, never a verdict. */
export function suggestFocus(
  answers: Partial<Record<SkillDimension, 0 | 1 | 2>>,
  max = 3,
): SkillDimension[] {
  return (Object.entries(answers) as [SkillDimension, 0 | 1 | 2][])
    .filter(([, score]) => score < 2)
    .sort((a, b) => a[1] - b[1] || SKILL_DIMENSIONS.indexOf(a[0]) - SKILL_DIMENSIONS.indexOf(b[0]))
    .slice(0, max)
    .map(([d]) => d);
}

/** Row shape of public.profiles for the fields the app writes. */
export function toProfileRow(p: Preferences) {
  return {
    goals: p.goals,
    learning_time: p.learningTime,
    contact_forms: p.contactForms,
    onboarding_completed_at: p.onboardedAt,
  };
}

export function fromProfileRow(row: Record<string, unknown> | null): Preferences {
  if (!row) return EMPTY_PREFS;
  return sanitizePrefs({
    goals: row.goals,
    learningTime: row.learning_time,
    contactForms: row.contact_forms,
    onboardedAt: row.onboarding_completed_at,
  });
}
