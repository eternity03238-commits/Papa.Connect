"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { newEventId, type LearningEvent, type NewEvent } from "@/lib/engine/events";
import { deriveProgress, type LessonProgress } from "@/lib/engine/progress";
import { deriveXp, totalXp, type XpEvent } from "@/lib/engine/xp";
import { createLocalRepository, type ProgressRepository } from "./repository";

interface LearningContextValue {
  ready: boolean;
  events: LearningEvent[];
  progress: Map<number, LessonProgress>;
  xp: XpEvent[];
  xpTotal: number;
  now: string;
  record: (events: NewEvent | NewEvent[]) => LearningEvent[];
  reset: () => void;
  /** persistence boundary, used by the account sync */
  repository: ProgressRepository;
}

const LearningContext = createContext<LearningContextValue | null>(null);
const EMPTY: LearningEvent[] = [];
/** World is derived from the id; this is enforced by the content schema. */
export const worldOf = (lessonId: number) => Math.ceil(lessonId / 10);

export function LearningProvider({
  children,
  repository,
}: {
  children: ReactNode;
  repository?: ProgressRepository;
}) {
  const [repo] = useState(() => repository ?? createLocalRepository());
  const events = useSyncExternalStore(repo.subscribe, repo.load, () => EMPTY);
  const ready = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  useEffect(() => {
    // Signals interactivity (used by E2E tests and to avoid acting on pre-hydration clicks).
    if (ready) document.documentElement.dataset.hydrated = "true";
  }, [ready]);
  // `now` is re-read on every event change; a full reload refreshes due dates.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => new Date().toISOString(), [events]);

  const progress = useMemo(() => deriveProgress(events, now), [events, now]);
  const xp = useMemo(() => deriveXp(events, worldOf), [events]);

  const record = useCallback(
    (input: NewEvent | NewEvent[]) => {
      const at = new Date().toISOString();
      const list = (Array.isArray(input) ? input : [input]).map(
        (e) => ({ ...e, id: newEventId(), at }) as LearningEvent,
      );
      repo.append(list);
      return list;
    },
    [repo],
  );

  const value = useMemo<LearningContextValue>(
    () => ({
      ready,
      events,
      progress,
      xp,
      xpTotal: totalXp(xp),
      now,
      record,
      reset: () => repo.clear(),
      repository: repo,
    }),
    [ready, events, progress, xp, now, record, repo],
  );
  return <LearningContext.Provider value={value}>{children}</LearningContext.Provider>;
}

const noopSubscribe = () => () => {};

export function useLearning(): LearningContextValue {
  const ctx = useContext(LearningContext);
  if (!ctx) throw new Error("useLearning must be used inside <LearningProvider>");
  return ctx;
}
