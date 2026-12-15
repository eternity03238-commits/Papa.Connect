import { test, type Page } from "@playwright/test";
import { open, completeLesson62, DAY, startClock, T0 } from "./helpers";

/** PR screenshots (AGENT-HANDOFF.md): 390 px mobile / 1440 px desktop, light / dark. */
const OUT = "docs/screenshots/m1-c03";
const VIEWPORTS = [
  { tag: "390", width: 390, height: 844 },
  { tag: "1440", width: 1440, height: 900 },
] as const;

async function shot(page: Page, name: string) {
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
}

for (const vp of VIEWPORTS) {
  for (const scheme of ["light", "dark"] as const) {
    test(`screens ${vp.tag} ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await startClock(page);
      const n = (s: string) => `${vp.tag}-${scheme}-${s}`;

      await open(page, "/");
      await shot(page, n("01-landing"));
      await open(page, "/today");
      await shot(page, n("02-today"));
      await open(page, "/lesson/62");
      await shot(page, n("03-lesson-intro"));
      await page.getByRole("button", { name: "Reaktion wählen" }).click();
      await page.getByRole("radio", { name: /Wie zufrieden/ }).check();
      await shot(page, n("04-lesson-choice"));
      await page.getByRole("button", { name: "Antwort bestätigen" }).click();
      await shot(page, n("05-lesson-feedback"));
      await page.getByRole("button", { name: "Weiter" }).click();
      await page.getByRole("textbox").fill("Wie geht es dir selbst mit der Note?");
      await page.getByRole("button", { name: "Mit Musterantwort vergleichen" }).click();
      await shot(page, n("06-lesson-free"));
      await completeLesson62(page, { mission: true });
      await shot(page, n("07-finish"));
      await page.clock.setSystemTime(new Date(T0.getTime() + DAY + 60_000));
      await open(page, "/today");
      await shot(page, n("08-today-return"));
      await open(page, "/review");
      await page.getByRole("button", { name: "Aufdecken" }).click();
      await shot(page, n("09-review"));
      await open(page, "/learn");
      await page.getByRole("button", { name: /Schule ohne Leistungsdruck/ }).click();
      await shot(page, n("10-learn"));
      await open(page, "/settings");
      await shot(page, n("11-compass"));
      await open(page, "/lesson/44");
      await page.getByRole("button", { name: "Reaktion wählen" }).click();
      await page.getByRole("radio").first().check();
      await page.getByRole("button", { name: "Antwort bestätigen" }).click();
      await shot(page, n("12-lesson44-feedback"));
      await open(page, "/onboarding");
      await page.getByRole("checkbox").nth(1).check();
      await shot(page, n("13-onboarding"));
      await open(page, "/sos");
      await shot(page, n("14-sos"));
      await page.getByText("Ich mache mir Sorgen um die Sicherheit").click();
      await page.getByText("Ich mache mir Sorgen um die Sicherheit").scrollIntoViewIfNeeded();
      await shot(page, n("15-sos-safety"));
      await open(page, "/lesson/48");
      await page.getByRole("link", { name: "Hilfe und Notruf" }).last().scrollIntoViewIfNeeded();
      await shot(page, n("16-lesson48-help"));
    });
  }
}
