import { createCodeRpc, createCodeSyncApi, generateCode, normalizeCode } from "@/lib/codesync/code";
import { SyncError } from "@/lib/sync/syncer";

describe("Zugangscode", () => {
  it("erzeugt Codes im Format PAPA-XXXX-XXXX-XXXX-XXXX ohne verwechselbare Zeichen", () => {
    for (let i = 0; i < 200; i++) {
      const c = generateCode();
      expect(c).toMatch(/^PAPA(-[A-HJ-NP-Z2-9]{4}){4}$/);
    }
    const codes = new Set(Array.from({ length: 500 }, () => generateCode()));
    expect(codes.size).toBe(500);
  });

  it("normalisiert Eingaben mit Leerzeichen, Kleinbuchstaben und ohne Bindestriche", () => {
    expect(normalizeCode("papa abcd efgh jkmn pqrs")).toBe("PAPA-ABCD-EFGH-JKMN-PQRS");
    expect(normalizeCode("ABCDEFGHJKMNPQRS")).toBe("PAPA-ABCD-EFGH-JKMN-PQRS");
    expect(normalizeCode("PAPA-ABCD-EFGH-JKMN-PQR")).toBeNull();
    expect(normalizeCode("PAPA-ABCD-EFGH-JKMN-PQR0")).toBeNull(); // 0 ist nicht im Alphabet
    expect(normalizeCode("PAPA-ABCD-EFGH-JKMN-PQRI")).toBeNull();
  });

  it("ruft die RPCs mit dem öffentlichen Schlüssel auf und blättert beim Abholen", async () => {
    const calls: { url: string; body: Record<string, unknown>; key: string | null }[] = [];
    const rows = (from: number, n: number) =>
      Array.from({ length: n }, (_, i) => ({
        seq: from + i + 1,
        id: `00000000-0000-4000-8000-${String(from + i).padStart(12, "0")}`,
        type: "lesson_started",
        lesson_id: 1,
        occurred_at: "2026-12-19T10:00:00Z",
        payload: { version: 2 },
      }));
    const fake: typeof fetch = async (input, init) => {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      calls.push({ url: String(input), body, key: new Headers(init?.headers).get("apikey") });
      if (String(input).endsWith("code_pull")) {
        const after = Number(body.p_after);
        return new Response(JSON.stringify(after === 0 ? rows(0, 1000) : rows(1000, 3)));
      }
      return new Response("2");
    };
    const api = createCodeSyncApi(
      createCodeRpc("https://x.supabase.co/", "sb_publishable_test", fake),
      "PAPA-ABCD-EFGH-JKMN-PQRS",
    );
    const pulled = await api.pull();
    expect(pulled).toHaveLength(1003);
    expect(pulled[0]).not.toHaveProperty("seq");
    expect(calls[1]?.body.p_after).toBe(1000);
    expect(calls[0]?.url).toBe("https://x.supabase.co/rest/v1/rpc/code_pull");
    expect(calls[0]?.key).toBe("sb_publishable_test");
    await api.push([]);
    expect(calls.at(-1)?.url).toMatch(/code_push$/);
  });

  it("meldet Serverfehler als SyncError mit Code", async () => {
    const fake: typeof fetch = async () =>
      new Response(JSON.stringify({ code: "P0002", message: "unknown access code" }), {
        status: 400,
      });
    const rpc = createCodeRpc("https://x.supabase.co", "k", fake);
    await expect(rpc.call("code_pull", {})).rejects.toBeInstanceOf(SyncError);
  });
});
