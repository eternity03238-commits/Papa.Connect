import { expect, test } from "@playwright/test";
import { open } from "./helpers";

test("Willkommensseite erklärt Ziel, Nutzung und Wissensgrundlage", async ({ page }) => {
  await open(page, "/");
  for (const name of [
    "Verbindung statt Kontrolle.",
    "Zwischen zehn und dreizehn ändert sich, wie Kinder reden.",
    "So läuft eine Lektion",
    "Dein Alltag mit der App",
    "Zehn Welten, hundert Lektionen",
    "Woher das Wissen kommt",
  ]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }
  await expect(page.locator("#so ol > li")).toHaveCount(6);
  await expect(
    page.getByRole("region", { name: "Zehn Welten, hundert Lektionen" }).getByRole("listitem"),
  ).toHaveCount(10);
  const sources = page.locator("#wissen a[href^='https://']");
  await expect(sources).toHaveCount(6);
  await expect(page.getByText(/Prüfung durch eine Fachperson/)).toBeVisible();
  await page.getByRole("link", { name: "Loslegen" }).click();
  await expect(page).toHaveURL(/\/today\/?$/);
});
