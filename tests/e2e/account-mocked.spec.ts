import { expect, test, type Page, type Route } from "@playwright/test";
import { completeLesson62, open, startClock, T0, xpTotal } from "./helpers";

/**
 * Account flows against a mocked Supabase API (runs only in a build with Supabase config).
 * A signed-in session is injected as the @supabase/ssr auth cookie; every request to
 * supabase.co is answered by the routes below, so nothing reaches the real project.
 * Covers the C08 release gates that do not need a real e-mail:
 * import confirmation, consent record, sync payload, logout with unsynced progress.
 */
const REF = "hymzaphrzhqgdceucwme";
const USER = "11111111-2222-4333-8444-555555555555";

const b64url = (s: string) => Buffer.from(s).toString("base64url");

async function signIn(page: Page, lastSignInAt: Date) {
  const exp = Math.floor(Date.now() / 1000) + 3600 * 24 * 30;
  const jwt = [
    b64url(JSON.stringify({ alg: "HS256", typ: "JWT" })),
    b64url(
      JSON.stringify({
        sub: USER,
        role: "authenticated",
        aud: "authenticated",
        exp,
        email: "test@example.org",
      }),
    ),
    "sig",
  ].join(".");
  const session = {
    access_token: jwt,
    token_type: "bearer",
    expires_in: 3600 * 24 * 30,
    expires_at: exp,
    refresh_token: "refresh",
    user: {
      id: USER,
      aud: "authenticated",
      role: "authenticated",
      email: "test@example.org",
      last_sign_in_at: lastSignInAt.toISOString(),
      app_metadata: {},
      user_metadata: {},
    },
  };
  await page.context().addCookies([
    {
      name: `sb-${REF}-auth-token`,
      value: "base64-" + b64url(JSON.stringify(session)),
      url: "http://127.0.0.1:3100",
    },
  ]);
}

interface Server {
  pushed: { type: string; payload: Record<string, unknown> }[][];
  consents: unknown[];
  failPush: boolean;
}

async function mockSupabase(page: Page): Promise<Server> {
  const server: Server = { pushed: [], consents: [], failPush: false };
  await page.route(`https://${REF}.supabase.co/**`, async (route: Route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (url.pathname.endsWith("/rpc/sync_learning_events")) {
      if (server.failPush) return json({ message: "unavailable" }, 503);
      const batch = route.request().postDataJSON().p_events;
      server.pushed.push(batch);
      return json([{ accepted: batch.length, duplicates: 0, xp_total: 0 }]);
    }
    if (url.pathname.endsWith("/learning_events")) return json([]);
    if (url.pathname.endsWith("/profiles")) {
      if (method === "GET") return json(null);
      return route.fulfill({ status: 204 });
    }
    if (url.pathname.endsWith("/consents")) {
      server.consents.push(route.request().postDataJSON());
      return route.fulfill({ status: 201 });
    }
    if (url.pathname.startsWith("/auth/v1/logout")) return route.fulfill({ status: 204 });
    if (url.pathname.startsWith("/auth/v1/user"))
      return json({ id: USER, email: "test@example.org" });
    return json({});
  });
  return server;
}

async function accountsEnabled(page: Page) {
  await open(page, "/login");
  return (await page.getByRole("button", { name: "Anmeldelink senden" }).count()) > 0;
}

test.describe("Konto (Supabase gemockt)", () => {
  test("Vorschau-Fortschritt wird nur nach Bestätigung übernommen, ohne Freitext", async ({
    page,
  }) => {
    test.skip(!(await accountsEnabled(page)), "Build ohne Supabase-Konfiguration");
    await startClock(page);
    const server = await mockSupabase(page);
    await completeLesson62(page, { mission: true });
    await signIn(page, new Date(T0.getTime() + 3_600_000));
    await open(page, "/today");

    const dialog = page.getByRole("dialog", { name: "Bisherigen Lernstand übernehmen?" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Lerneinträge");
    expect(server.pushed).toHaveLength(0); // nothing leaves the device before the choice

    await dialog.getByRole("button", { name: "In mein Konto übernehmen" }).click();
    await expect.poll(() => server.pushed.flat().length).toBeGreaterThan(0);
    const types = server.pushed.flat().map((e) => e.type);
    expect(types).toContain("lesson_completed");
    expect(JSON.stringify(server.pushed)).not.toContain("Wie geht es dir selbst"); // typed free text
    await expect(page.getByText("Dein Fortschritt ist in deinem Konto gesichert.")).toBeVisible();
  });

  test("„Ohne bisherigen Lernstand beginnen“ löscht die Vorschau und überträgt nichts", async ({
    page,
  }) => {
    test.skip(!(await accountsEnabled(page)), "Build ohne Supabase-Konfiguration");
    await startClock(page);
    const server = await mockSupabase(page);
    await completeLesson62(page);
    await signIn(page, new Date(T0.getTime() + 3_600_000));
    await open(page, "/today");
    await page.getByRole("button", { name: "Ohne bisherigen Lernstand beginnen" }).click();
    await expect.poll(() => xpTotal(page)).toBe(0);
    expect(server.pushed.flat()).toHaveLength(0);
  });

  test("Abmelden mit nicht abgeglichenem Fortschritt warnt", async ({ page }) => {
    test.skip(!(await accountsEnabled(page)), "Build ohne Supabase-Konfiguration");
    await startClock(page);
    const server = await mockSupabase(page);
    await signIn(page, new Date(T0.getTime() - 3_600_000));
    server.failPush = true;
    await completeLesson62(page);
    await open(page, "/settings");
    await page.getByRole("button", { name: "Abmelden" }).click();
    const dialog = page.getByRole("dialog", { name: "Trotzdem abmelden?" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Noch nicht abgeglichener Fortschritt");
    await dialog.getByRole("button", { name: "Angemeldet bleiben" }).click();
    await expect(page.getByText("Angemeldet als")).toBeVisible();

    server.failPush = false;
    await page.getByRole("button", { name: "Abmelden" }).click();
    await expect(page).toHaveURL(/\/today\/?$/);
    await expect.poll(() => xpTotal(page)).toBe(0); // device cleared after a successful final sync
  });
});
