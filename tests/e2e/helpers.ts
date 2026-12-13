import { expect, type Page } from "@playwright/test";

export const T0 = new Date("2026-12-14T18:00:00+01:00");
export const DAY = 86_400_000;

/** Navigate and wait until React has hydrated. */
export async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => document.documentElement.dataset.hydrated === "true");
}

export async function startClock(page: Page, at = T0) {
  await page.clock.install({ time: at });
}

/** Walks lesson 62 to the finish screen. */
export async function completeLesson62(
  page: Page,
  opts: { wrongFirst?: boolean; free?: boolean; mission?: boolean } = {},
) {
  await open(page, "/lesson/62");
  await expect(page.getByRole("heading", { level: 1, name: "Die berüchtigte Drei" })).toBeVisible();
  await page.getByRole("button", { name: "Reaktion wählen" }).click();

  if (opts.wrongFirst) {
    await page.getByRole("radio", { name: /Warum hast du nicht mehr gelernt/ }).check();
    await page.getByRole("button", { name: "Antwort bestätigen" }).click();
    await expect(
      page.getByRole("status").getByText("Kann das Gespräch belasten", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Noch einmal wählen" }).click();
  }
  await page.getByRole("radio", { name: /Wie zufrieden bist du selbst damit/ }).check();
  await page.getByRole("button", { name: "Antwort bestätigen" }).click();
  await expect(page.getByRole("status").getByText("Hilfreich", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Weiter" }).click();

  await expect(page.getByRole("heading", { name: "In deinen eigenen Worten" })).toBeVisible();
  if (opts.free !== false) {
    await page.getByRole("textbox").fill("Wie geht es dir selbst mit der Note?");
    await page.getByRole("button", { name: "Mit Musterantwort vergleichen" }).click();
    await page.getByRole("button", { name: "Sitzt" }).click();
  } else {
    await page.getByRole("button", { name: "Überspringen" }).click();
  }

  await expect(page.getByRole("heading", { name: "Gleiche Haltung, neue Lage" })).toBeVisible();
  await page.getByRole("textbox").fill("Schön, dass du dich freust. Was hat geholfen?");
  await page.getByRole("button", { name: "Mit Musterantwort vergleichen" }).click();
  await page.getByRole("button", { name: "Teilweise" }).click();

  await expect(page.getByRole("heading", { name: "Mitnehmen in den Alltag" })).toBeVisible();
  if (opts.mission) await page.getByRole("checkbox", { name: /Mission übernehmen/ }).check();
  await page.getByRole("button", { name: "Lektion abschließen" }).click();
  await expect(page).toHaveURL(/\/lesson\/62\/finish$/);
}

export async function xpTotal(page: Page) {
  return Number(await page.getByTestId("xp-total").innerText());
}
