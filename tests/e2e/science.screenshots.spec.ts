import { test, type Page } from "@playwright/test";
import { completeLesson62, DAY, open, startClock, T0 } from "./helpers";

/** Preview screens for PR „Science & Connection 2.0“: 390 / 1440 px, light / dark. */
const OUT = "docs/screenshots/science-v2";
const VIEWPORTS = [
  { tag: "390", width: 390, height: 844 },
  { tag: "1440", width: 1440, height: 900 },
] as const;

async function shot(page: Page, name: string, full = false) {
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
}

for (const vp of VIEWPORTS) {
  for (const scheme of ["light", "dark"] as const) {
    test(`science screens ${vp.tag} ${scheme}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await startClock(page);
      const n = (s: string) => `${vp.tag}-${scheme}-${s}`;

      await open(page, "/lesson/62");
      await page.getByRole("button", { name: "Reaktion wählen" }).click();
      await page.getByRole("radio", { name: /Eine Drei\? Du kannst das doch besser/ }).check();
      await page.getByRole("button", { name: "Antwort bestätigen" }).click();
      await page.getByRole("button", { name: "Aha-Moment ansehen" }).click();
      await page.getByText("Warum könnte das helfen?").click();
      await page.getByText("Aha-Moment", { exact: true }).scrollIntoViewIfNeeded();
      await shot(page, n("01-aha-theory"));
      await page.getByText("Perspektivlabor: zwei Reaktionen nebeneinander").click();
      await page.getByText("Was belasten kann").scrollIntoViewIfNeeded();
      await shot(page, n("02-perspective-lab"));
      await page.getByRole("button", { name: "Weiter" }).click();
      await page.getByRole("button", { name: "Überspringen" }).click();
      await page.getByRole("button", { name: "Überspringen" }).click();
      await page.getByRole("radio", { name: "Fiktiv üben" }).check();
      await shot(page, n("03-mission-if-then"));

      await open(page, "/lesson/48");
      await page.getByRole("button", { name: "Reaktion wählen" }).click();
      await page.getByRole("radio").first().check();
      await page.getByRole("button", { name: "Antwort bestätigen" }).click();
      await page.getByRole("button", { name: "Weiter" }).click();
      await page.getByRole("button", { name: "Überspringen" }).click();
      await page.getByRole("button", { name: "Überspringen" }).click();
      await shot(page, n("04-mission-simulation-only"));

      await completeLesson62(page);
      const at = (d: number) => new Date(T0.getTime() + d * DAY + 120_000);
      for (const d of [1, 4.5, 12]) {
        await page.clock.setSystemTime(at(d));
        await open(page, "/review");
        await page.getByRole("button", { name: "Aufdecken" }).click();
        await page.getByRole("button", { name: "Ja, sicher" }).click();
      }
      await page.clock.setSystemTime(at(27));
      await open(page, "/review");
      await page.getByRole("button", { name: "Beispiel ansehen" }).click();
      await shot(page, n("05-review-variant"));

      await open(page, "/today");
      await page.getByRole("heading", { name: "Gespräch vorbereiten" }).scrollIntoViewIfNeeded();
      await shot(page, n("06-today-quick"));
      await open(page, "/call");
      await page.getByRole("checkbox").nth(0).check();
      await page.getByRole("checkbox").nth(3).check();
      await shot(page, n("07-quick-select"));
      await page.getByRole("button", { name: "Karten ansehen" }).click();
      await shot(page, n("08-quick-card"));
      await open(page, "/knowledge");
      await shot(page, n("09-knowledge"));
      await page.getByRole("button", { name: /Quellen/ }).click();
      await shot(page, n("10-knowledge-sources"));
      await open(page, "/knowledge/62");
      await shot(page, n("11-knowledge-lesson"));
      await page.getByText("Was belasten kann").scrollIntoViewIfNeeded();
      await shot(page, n("12-knowledge-lab"));
      await open(page, "/knowledge/source/E04");
      await shot(page, n("13-source-detail"));
    });
  }
}
