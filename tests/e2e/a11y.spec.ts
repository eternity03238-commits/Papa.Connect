import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { open } from "./helpers";

const ROUTES = [
  "/",
  "/today",
  "/learn",
  "/review",
  "/settings",
  "/lesson/62",
  "/login",
  "/privacy",
  "/onboarding",
  "/lesson/44",
  "/sos",
  "/lesson/48",
  "/call",
  "/call/after",
  "/knowledge",
  "/knowledge/62",
  "/knowledge/48",
  "/knowledge/source/E04",
];

for (const scheme of ["light", "dark"] as const) {
  test.describe(`axe (${scheme})`, () => {
    test.use({ colorScheme: scheme });
    for (const route of ROUTES) {
      test(`${route} hat keine schweren Verstöße`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await open(page, route);
        await page.waitForLoadState("networkidle");
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        const serious = results.violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        );
        expect(
          serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
        ).toEqual([]);
      });
    }

    test("Feedback-Schritt hat keine schweren Verstöße", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, "/lesson/62");
      await page.getByRole("button", { name: "Reaktion wählen" }).click();
      await page.getByRole("radio", { name: /Ach, eine Drei ist doch völlig okay/ }).check();
      await page.getByRole("button", { name: "Antwort bestätigen" }).click();
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
        .analyze();
      expect(
        results.violations.filter((v) => v.impact === "serious" || v.impact === "critical"),
      ).toEqual([]);
    });
  });
}

test.describe("320 px Breite", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  for (const route of ROUTES) {
    test(`${route} scrollt nicht horizontal`, async ({ page }) => {
      await open(page, route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test("Navigation: Labor ist mit Begründung deaktiviert", async ({ page }) => {
  await open(page, "/today");
  const lab = page
    .getByRole("navigation", { name: "Hauptnavigation" })
    .getByRole("button", { name: /Labor/ });
  await expect(lab).toHaveAttribute("aria-disabled", "true");
  await expect(lab).toHaveAccessibleDescription(/Meilenstein M2/);
});

test("Theme-Wechsel wird gespeichert", async ({ page }) => {
  await open(page, "/settings");
  await page.getByRole("radio", { name: "Dunkel" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.hydrated === "true");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
