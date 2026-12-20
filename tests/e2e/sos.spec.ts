import { expect, test } from "@playwright/test";
import { open } from "./helpers";

test("Hilfe ist aus jeder App-Seite in einem Schritt erreichbar, ohne Konto", async ({ page }) => {
  for (const route of ["/today", "/learn", "/settings"]) {
    await open(page, route);
    await page.getByRole("link", { name: "Hilfe und Notruf" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Hilfe und Notruf" })).toBeVisible();
  }
});

test("SOS-Seite: Notrufe zuerst, Nummern wählbar, Prüfstatus sichtbar", async ({ page }) => {
  await open(page, "/sos");
  const emergency = page.getByRole("region", { name: "Bei akuter Gefahr" });
  await expect(emergency.getByRole("link", { name: /112/ })).toHaveAttribute("href", "tel:112");
  await expect(emergency.getByRole("link", { name: /110/ })).toHaveAttribute("href", "tel:110");
  await expect(page.getByRole("link", { name: "0800 111 0 550 anrufen" })).toHaveAttribute(
    "href",
    "tel:08001110550",
  );
  await expect(page.getByText("Fachliche Prüfung ausstehend")).toBeVisible();
  await page.getByText("Ich mache mir Sorgen um die Sicherheit").click();
  await expect(
    page.getByText("„Danke, dass du es mir sagst. Bist du gerade sicher?“"),
  ).toBeVisible();
});

test("Kritische Lektion verweist auf Hilfe", async ({ page }) => {
  await open(page, "/lesson/48");
  await expect(page.getByRole("link", { name: "Hilfe und Notruf" }).last()).toBeVisible();
});

test("Manifest und Icons werden ausgeliefert", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  const manifest = await res.json();
  expect(manifest.start_url).toMatch(/\/today\/?$/);
  for (const icon of manifest.icons) {
    const r = await request.get(icon.src);
    expect(r.headers()["content-type"]).toContain("image/png");
  }
  expect((await request.get("/icons/favicon.svg")).ok()).toBe(true);
});
