import { expect, test } from "@playwright/test";
import { open } from "./helpers";

test("Willkommensseite erklärt Ziel, Nutzung und Wissensgrundlage", async ({ page }) => {
  await open(page, "/");
  for (const name of [
    "Verbindung statt Kontrolle.",
    "Zwischen zehn und dreizehn verändert sich, wie Kinder Nähe und Eigenständigkeit leben.",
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

test("Lektion nennt ihre Quellen, Lernen zeigt Weltbild und Abzeichen", async ({ page }) => {
  await open(page, "/lesson/44");
  await page.getByText("Worauf diese Lektion aufbaut").click();
  await expect(page.locator("details a[href^='https://']").first()).toBeVisible();
  await open(page, "/learn");
  await page.getByRole("button", { name: /Die Welt meines Kindes/ }).click();
  await expect(page.locator("#world-1 img").first()).toHaveAttribute("src", /world-01@800\.webp$/);
  await expect(page.getByText("Abzeichen „Raum zum Wachsen“")).toBeVisible();
});
