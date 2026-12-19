import { expect, test, type BrowserContext } from "@playwright/test";
import { completeLesson62, open, xpTotal } from "./helpers";

/**
 * Zugangscode sync between two devices (static variant).
 * Runs only against a build with NEXT_PUBLIC_CODE_SYNC=1; Supabase RPCs are replaced by an
 * in-memory fake that mirrors the server contract (hash key, dedup by id, unknown code error).
 */
test.skip(process.env.E2E_CODE_SYNC !== "1", "build without access-code sync");

type Row = {
  seq: number;
  id: string;
  type: string;
  lesson_id: number;
  occurred_at: string;
  payload: unknown;
};

function fakeServer() {
  const spaces = new Map<string, Row[]>();
  let seq = 0;
  const bodies: string[] = [];
  async function attach(ctx: BrowserContext) {
    await ctx.route("**/rest/v1/rpc/**", async (route) => {
      const fn = route.request().url().split("/").pop()!;
      const raw = route.request().postData() ?? "{}";
      bodies.push(raw);
      const body = JSON.parse(raw) as { p_code: string; p_events?: Row[]; p_after?: number };
      const json = (data: unknown, status = 200) =>
        route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });
      if (!/^PAPA(-[A-HJ-NP-Z2-9]{4}){4}$/.test(body.p_code))
        return json({ code: "22023", message: "invalid access code" }, 400);
      const space = spaces.get(body.p_code);
      if (fn === "code_create") {
        if (!space) spaces.set(body.p_code, []);
        return json(null);
      }
      if (fn === "code_exists") return json(Boolean(space));
      if (!space) return json({ code: "P0002", message: "unknown access code" }, 400);
      if (fn === "code_pull")
        return json(space.filter((r) => r.seq > (body.p_after ?? 0)).slice(0, 1000));
      if (fn === "code_push") {
        let n = 0;
        for (const e of body.p_events ?? []) {
          if (space.some((r) => r.id === e.id)) continue;
          space.push({ ...e, seq: ++seq });
          n++;
        }
        return json(n);
      }
      return json({ message: "unknown fn" }, 404);
    });
  }
  return { attach, spaces, bodies };
}

test("Zugangscode: Gerät A erstellt, Gerät B tritt per Link bei, Lernstand ist auf beiden gleich", async ({
  browser,
}) => {
  const server = fakeServer();
  const a = await browser.newContext();
  const b = await browser.newContext();
  await server.attach(a);
  await server.attach(b);
  const pa = await a.newPage();
  const pb = await b.newPage();

  // A: Lektion abschließen, dann Code erstellen (bisheriger Lernstand wird mitgenommen)
  await completeLesson62(pa);
  await open(pa, "/today");
  const xpA = await xpTotal(pa);
  expect(xpA).toBeGreaterThan(0);
  await open(pa, "/settings");
  await expect(pa.getByRole("heading", { name: "Konto" })).toHaveCount(0);
  await pa.getByRole("button", { name: "Zugangscode erstellen" }).click();
  const code = (await pa.getByLabel("Zugangscode").innerText()).trim();
  expect(code).toMatch(/^PAPA(-[A-Z2-9]{4}){4}$/);
  await expect(pa.getByTestId("code-sync-status")).toContainText("Abgeglichen");

  // Nur strukturierte Lernereignisse verlassen das Gerät, keine freien Texte
  const sent = server.bodies.join("\n");
  expect(sent).not.toContain("Wie geht es dir selbst");
  expect(sent).not.toContain("Schön, dass du dich freust");

  // B: Einladungslink öffnen und verbinden
  await open(pb, `/today/#zugang=${code.toLowerCase()}`);
  await expect(pb.getByRole("dialog", { name: "Lernstand verbinden?" })).toBeVisible();
  expect(new URL(pb.url()).hash).toBe("");
  await pb.getByRole("dialog").getByRole("button", { name: "Verbinden" }).click();
  await expect(pb.getByTestId("xp-total")).toHaveText(String(xpA));

  // B übt weiter, A holt es beim Zurückkehren in die App ab
  await open(pb, "/lesson/44");
  await pb.getByRole("button", { name: "Reaktion wählen" }).click();
  await pb.getByRole("radio").first().check();
  await pb.getByRole("button", { name: "Antwort bestätigen" }).click();
  await expect
    .poll(() => server.spaces.get(code)!.filter((r) => r.lesson_id === 44).length)
    .toBeGreaterThan(0);
  await open(pa, "/settings");
  await pa.getByRole("button", { name: "Jetzt abgleichen" }).click();
  await expect
    .poll(() =>
      pa.evaluate(
        () =>
          (
            JSON.parse(localStorage.getItem("papa-connect:events:v1") ?? "[]") as {
              lessonId: number;
            }[]
          ).filter((e) => e.lessonId === 44).length,
      ),
    )
    .toBeGreaterThan(0);

  await a.close();
  await b.close();
});

test("Zugangscode: falsche und unbekannte Codes werden verständlich abgelehnt", async ({
  browser,
}) => {
  const server = fakeServer();
  const ctx = await browser.newContext();
  await server.attach(ctx);
  const page = await ctx.newPage();
  await open(page, "/settings");
  const field = page.getByLabel("Oder vorhandenen Code eingeben");
  await field.fill("PAPA-1234");
  await page.getByRole("button", { name: "Verbinden" }).click();
  await expect(page.getByText("Das ist kein gültiger Code.")).toBeVisible();
  await field.fill("PAPA-ABCD-EFGH-JKMN-PQRS");
  await page.getByRole("button", { name: "Verbinden" }).click();
  await expect(page.getByText("Diesen Code gibt es nicht.")).toBeVisible();
  await ctx.close();
});
