import { expect, test } from "@playwright/test";
import { completeLesson62, open, startClock } from "./helpers";

test("Onboarding: Ziele, Lernzeit, Kontaktformen und optionale Situationen", async ({ page }) => {
  await open(page, "/today");
  await page.getByRole("link", { name: "Ziele wählen" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Dein nächster Schritt" }),
  ).toBeVisible();
  await page.getByRole("checkbox", { name: "Aufmerksam zuhören" }).check();
  await page.getByRole("button", { name: "Weiter" }).click();
  await page.getByRole("radio", { name: "5 Minuten" }).check();
  await page.getByRole("button", { name: "Weiter" }).click();
  await page.getByRole("checkbox", { name: "Telefon" }).check();
  await page.getByRole("button", { name: "Acht Situationen ansehen" }).click();
  for (let i = 0; i < 8; i++) {
    await expect(page.getByText(`Situation ${i + 1} von 8`)).toBeVisible();
    await page.locator("fieldset button").first().click();
  }
  await expect(page.getByText(/keine Bewertung deiner Person/)).toBeVisible();
  await expect(
    page.getByText(/Antworten auf die Situationen werden nicht gespeichert/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Einstieg speichern" }).click();
  await expect(page).toHaveURL(/\/today\/?$/);
  await expect(page.getByRole("link", { name: "Ziele wählen" })).toHaveCount(0);

  const stored = await page.evaluate(() => localStorage.getItem("papa-connect:prefs:v1"));
  const prefs = JSON.parse(stored!);
  expect(prefs.goals).toContain("listening");
  expect(prefs.learningTime).toBe("5");
  expect(prefs.contactForms).toEqual(["phone"]);
  expect(stored).not.toMatch(/score|answers|scenario/);
});

test("Übungskompass: leer, dann „Erste Übung“ nach falscher erster Wahl", async ({ page }) => {
  await startClock(page);
  await open(page, "/settings");
  const list = page.getByRole("list").filter({ hasText: "Eigenständigkeit" });
  await expect(list.getByRole("listitem")).toHaveCount(8);
  await expect(list.getByText("Noch nicht genügend Übungsbeispiele")).toHaveCount(8);
  await expect(page.getByText(/%/)).toHaveCount(0);

  await completeLesson62(page, { wrongFirst: true });
  await open(page, "/settings");
  const learning = list.getByRole("listitem").filter({ hasText: "Lernbegleitung" });
  await expect(learning).toContainText("Erste Übung");
  await expect(learning).toContainText("1 Übungssituation");
});

test("Übungskompass: hilfreiche erste Wahl ergibt „In Übung“, Selbsteinschätzung zählt nicht", async ({
  page,
}) => {
  await startClock(page);
  await completeLesson62(page);
  await open(page, "/settings");
  const list = page.getByRole("list").filter({ hasText: "Eigenständigkeit" });
  await expect(list.getByRole("listitem").filter({ hasText: "Lernbegleitung" })).toContainText(
    "In Übung",
  );
  await expect(list.getByRole("listitem").filter({ hasText: "Gefühle" })).toContainText("In Übung");
  await expect(list.getByRole("listitem").filter({ hasText: "Zuhören" })).toContainText(
    "Noch nicht genügend",
  );
});
