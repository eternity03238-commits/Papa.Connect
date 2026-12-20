import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { open } from "./helpers";

/**
 * The same build runs in two modes:
 * - without NEXT_PUBLIC_SUPABASE_* (CI, local preview): accounts disabled, everything stays local
 * - with them: magic-link login. Sending a link needs network access to Supabase and is not
 *   exercised here; the form, validation and a11y are.
 */
async function accountsEnabled(page: import("@playwright/test").Page) {
  await open(page, "/login");
  return (
    !(await page
      .getByText("Konten sind in dieser Vorschau noch nicht aktiviert", { exact: false })
      .count()) &&
    !(await page.getByText("In dieser Vorschau sind Konten noch nicht aktiviert").count())
  );
}

test("Ohne Konfiguration: Login erklärt den lokalen Vorschaumodus", async ({ page }) => {
  test.skip(await accountsEnabled(page), "Build mit Supabase-Konfiguration");
  await expect(page.getByText("In dieser Vorschau sind Konten noch nicht aktiviert")).toBeVisible();
  await open(page, "/settings");
  if (process.env.E2E_CODE_SYNC === "1")
    await expect(
      page.getByRole("heading", { name: "Lernstand auf mehreren Geräten" }),
    ).toBeVisible();
  else await expect(page.getByText(/Diese Vorschau hat noch keine Konten/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Lernstand auf diesem Gerät löschen" }),
  ).toBeVisible();
});

test.describe("Mit Konfiguration", () => {
  test("Login-Formular validiert ohne Netzwerkanfrage", async ({ page }) => {
    test.skip(!(await accountsEnabled(page)), "Build ohne Supabase-Konfiguration");
    const requests: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("supabase.co/auth")) requests.push(r.url());
    });
    await page.getByRole("textbox", { name: "E-Mail-Adresse" }).fill("kein-at-zeichen");
    await page.getByRole("button", { name: "Anmeldelink senden" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "gültige E-Mail-Adresse" }),
    ).toBeVisible();
    await page.getByRole("textbox", { name: "E-Mail-Adresse" }).fill("test@example.org");
    await page.getByRole("button", { name: "Anmeldelink senden" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Datenschutzhinweis" })).toBeVisible();
    expect(requests).toEqual([]);
    await expect(page.getByRole("link", { name: "Datenschutzhinweis" })).toHaveAttribute(
      "href",
      "/privacy",
    );
  });

  test("Login und Einstellungen ohne schwere axe-Verstöße", async ({ page }) => {
    test.skip(!(await accountsEnabled(page)), "Build ohne Supabase-Konfiguration");
    for (const route of ["/login", "/settings", "/privacy"]) {
      await open(page, route);
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
        .analyze();
      expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual(
        [],
      );
    }
    await open(page, "/settings");
    await expect(page.getByRole("link", { name: "Anmelden" })).toBeVisible();
  });
});

test("Datenschutzhinweis nennt, was nie gespeichert wird", async ({ page }) => {
  await open(page, "/privacy");
  await expect(
    page.getByRole("heading", { name: "Was die aktuelle LernApp nicht speichert" }),
  ).toBeVisible();
  await expect(page.getByText("Entwurf, rechtlich noch nicht geprüft")).toBeVisible();
});
