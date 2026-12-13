import type { LearningEvent } from "@/lib/engine/events";
import { createLocalRepository } from "@/lib/progress/repository";
import { createSyncedIds, SyncError, syncNow, type SyncApi } from "@/lib/sync/syncer";
import { fromWire, toWire, type WireEvent } from "@/lib/sync/wire";

const at = (i: number) => new Date(Date.UTC(2026, 11, 1, 18, 0, i)).toISOString();
const completed = (i: number): LearningEvent => ({
  id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
  at: at(i),
  type: "lesson_completed",
  lessonId: (i % 100) + 1,
  version: 1,
});

function fakeApi(opts: { remote?: WireEvent[]; invalid?: Set<string>; fail?: boolean } = {}) {
  const calls: WireEvent[][] = [];
  const api: SyncApi = {
    async pull() {
      return opts.remote ?? [];
    },
    async push(batch) {
      calls.push(batch);
      if (opts.fail) throw new SyncError("network", null);
      if (batch.some((w) => opts.invalid?.has(w.id))) throw new SyncError("invalid", "22023");
      return { xpTotal: 20 * calls.flat().length };
    },
  };
  return { api, calls };
}

describe("wire format", () => {
  it("sends only whitelisted structured fields, never free text", () => {
    const e = {
      id: "e1",
      at: at(1),
      type: "free_answer",
      lessonId: 62,
      selfAssessment: "sure",
      text: "Mein Sohn Max …",
    } as unknown as LearningEvent;
    const w = toWire(e);
    expect(w).toEqual({
      id: "e1",
      type: "free_answer",
      lesson_id: 62,
      occurred_at: at(1),
      payload: { selfAssessment: "sure" },
    });
    expect(JSON.stringify(w)).not.toContain("Max");
  });

  it("round-trips every event type", () => {
    const events: LearningEvent[] = [
      { id: "a", at: at(1), type: "lesson_started", lessonId: 1, version: 2 },
      {
        id: "b",
        at: at(2),
        type: "choice_submitted",
        lessonId: 1,
        optionId: "ask-perspective",
        quality: "helpful",
      },
      { id: "c", at: at(3), type: "free_answer", lessonId: 1, selfAssessment: null },
      { id: "d", at: at(4), type: "transfer_done", lessonId: 1, selfAssessment: "partly" },
      { id: "e", at: at(5), type: "review_graded", lessonId: 1, grade: "sure", cycle: 3 },
      { id: "f", at: at(6), type: "mission_reflected", lessonId: 1 },
    ];
    for (const e of events) expect(fromWire(toWire(e))).toEqual(e);
  });

  it("normalises server timestamps to ISO UTC", () => {
    const w: WireEvent = {
      id: "x",
      type: "lesson_skipped",
      lesson_id: 3,
      occurred_at: "2026-12-01 19:00:00+01",
      payload: {},
    };
    expect(fromWire(w).at).toBe("2026-12-01T18:00:00.000Z");
  });
});

describe("syncNow", () => {
  it("pushes in batches of 200 and never twice", async () => {
    const repo = createLocalRepository(null);
    repo.append(Array.from({ length: 450 }, (_, i) => completed(i)));
    const synced = createSyncedIds(null, "u1");
    const { api, calls } = fakeApi();
    const r = await syncNow(repo, api, synced);
    expect(calls.map((c) => c.length)).toEqual([200, 200, 50]);
    expect(r.pushed).toBe(450);
    const again = await syncNow(repo, api, synced);
    expect(again.pushed).toBe(0);
    expect(calls).toHaveLength(3);
  });

  it("merges events from other devices without pushing them back", async () => {
    const repo = createLocalRepository(null);
    repo.append([completed(1)]);
    const remote = [toWire(completed(1)), toWire(completed(2)), toWire(completed(3))];
    const { api, calls } = fakeApi({ remote });
    const r = await syncNow(repo, api, createSyncedIds(null, "u1"), { pull: true });
    expect(r.pulled).toBe(2);
    expect(repo.load()).toHaveLength(3);
    expect(calls).toHaveLength(0);
  });

  it("carries preview progress into the account on first sign-in", async () => {
    const repo = createLocalRepository(null);
    repo.append([completed(5), completed(6)]);
    const { api, calls } = fakeApi({ remote: [] });
    const r = await syncNow(repo, api, createSyncedIds(null, "new-user"), { pull: true });
    expect(r.pushed).toBe(2);
    expect(calls.flat().map((w) => w.lesson_id)).toEqual([6, 7]);
  });

  it("isolates an invalid event so it cannot block the outbox", async () => {
    const repo = createLocalRepository(null);
    const events = [completed(1), completed(2), completed(3)];
    repo.append(events);
    const synced = createSyncedIds(null, "u1");
    const { api } = fakeApi({ invalid: new Set([events[1]!.id]) });
    const r = await syncNow(repo, api, synced);
    expect(r.pushed).toBe(2);
    expect(r.rejected).toEqual([events[1]!.id]);
    expect(repo.load()).toHaveLength(3); // kept locally
    expect((await syncNow(repo, api, synced)).pushed).toBe(0); // not retried forever
  });

  it("keeps everything pending when the network fails", async () => {
    const repo = createLocalRepository(null);
    repo.append([completed(1)]);
    const synced = createSyncedIds(null, "u1");
    await expect(syncNow(repo, fakeApi({ fail: true }).api, synced)).rejects.toThrow("network");
    const ok = fakeApi();
    expect((await syncNow(repo, ok.api, synced)).pushed).toBe(1);
  });

  it("keeps synced ids per user", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    } as unknown as Storage;
    createSyncedIds(storage, "a").add(["x"]);
    expect(createSyncedIds(storage, "a").load().has("x")).toBe(true);
    expect(createSyncedIds(storage, "b").load().has("x")).toBe(false);
  });
});
