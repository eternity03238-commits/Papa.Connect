import { expect, test } from "@playwright/test";
import { open, completeLesson62, DAY, startClock, T0, xpTotal } from "./helpers";

test.describe("Vertical slice: Lektion 62", () => {
  test("Feedback, Transfer, XP ohne Doppelvergabe, Wiederholung nach einem Tag, Mission", async ({
    page,
  }) => {
    await startClock(page);
    await completeLesson62(page, { wrongFirst: true, mission: true });

    await expect(
      page.getByRole("heading", { level: 1, name: /Geübt: Die berüchtigte Drei/ }),
    ).toBeVisible();
    await expect(page.getByTestId("lesson-xp")).toHaveText("35 XP");
    await expect(page.getByText("Abrufkarte morgen")).toBeVisible();

    await page.getByRole("link", { name: "Zurück zu Heute" }).click();
    await expect.poll(() => xpTotal(page)).toBe(35);
    await expect(page.getByText(/Nächste Abrufkarte morgen/)).toBeVisible();

    // Repeat the lesson: no extra XP
    await completeLesson62(page);
    await expect(page.getByText(/Punkte gibt es pro Lektion einmal/)).toBeVisible();
    await open(page, "/today");
    await expect.poll(() => xpTotal(page)).toBe(35);

    // Review becomes due after one day
    await page.clock.setSystemTime(new Date(T0.getTime() + DAY + 60_000));
    await open(page, "/today");
    await expect(page.getByText("Eine Abrufkarte ist fällig.")).toBeVisible();
    await page.getByRole("link", { name: "Wiederholung starten" }).click();
    await expect(page.getByRole("heading", { name: /Ein Kind nennt eine Note/ })).toBeVisible();
    await expect(page.getByText("Er freut sich über eine Drei.")).toHaveCount(0);
    await page.getByRole("button", { name: "Aufdecken" }).click();
    await expect(page.getByText(/Die eigene Bewertung zurückstellen/)).toBeVisible();
    await expect(page.getByText(/Die eigene Bewertung zurückstellen/)).toBeVisible();
    await page.getByRole("button", { name: "Ja, sicher" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Wiederholung geschafft" }),
    ).toBeVisible();
    await expect.poll(() => xpTotal(page)).toBe(45);

    // Reload: review is not due again, no second +10
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.hydrated === "true");
    await expect(page.getByText("Heute ist keine Wiederholung fällig")).toBeVisible();
    await expect.poll(() => xpTotal(page)).toBe(45);

    // Reflect the mission from Today
    await open(page, "/today");
    await page.getByRole("button", { name: "Reflektieren" }).click();
    await expect(page.getByRole("dialog", { name: "Mission reflektieren" })).toBeVisible();
    await page.getByRole("button", { name: "Reflexion abschließen" }).click();
    await expect.poll(() => xpTotal(page)).toBe(75);
    await expect(page.getByRole("button", { name: "Reflektieren" })).toHaveCount(0);
  });

  test("v2-Inhalte: Kontext, Split-Screen in richtiger Reihenfolge, Rubrik im Transfer", async ({
    page,
  }) => {
    await open(page, "/lesson/62");
    await expect(page.getByText(/Du hattest mit einer Zwei gerechnet/)).toBeVisible();
    await page.getByRole("button", { name: "Reaktion wählen" }).click();
    await page.getByRole("radio", { name: /Ach, eine Drei ist doch völlig okay/ }).check();
    await page.getByRole("button", { name: "Antwort bestätigen" }).click();
    const panel = page.getByRole("status").filter({ hasText: "Teilweise hilfreich" });
    const text = await panel.innerText();
    const order = [
      "Mögliche Absicht",
      "Was ankommen könnte",
      "keine Vorhersage",
      "Lass offen, ob",
    ].map((t) => text.indexOf(t));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // also offered after a helpful choice, never forced
    await page.getByRole("button", { name: "Andere Reaktion ausprobieren" }).click();
    await page.getByRole("radio", { name: /Danke, dass du es mir erzählst/ }).check();
    await page.getByRole("button", { name: "Antwort bestätigen" }).click();
    await expect(page.getByRole("button", { name: "Andere Reaktion ausprobieren" })).toBeVisible();
    await page.getByRole("button", { name: "Weiter" }).click();
    await page.getByRole("textbox").fill("Mist, das klingt nach einer schweren Aufgabe.");
    await page.getByRole("button", { name: "Mit Musterantwort vergleichen" }).click();
    await expect(page.getByText(/Magst du erzählen, wie sie war/)).toBeVisible();
    await page.getByRole("button", { name: "Ohne Einschätzung weiter" }).click();
    await page.getByRole("textbox").fill("Okay, dann später. Sag Bescheid, wenn du reden magst.");
    await page.getByRole("button", { name: "Mit Musterantwort vergleichen" }).click();
    await expect(
      page.getByRole("heading", { name: "Woran erkennst du eine hilfreiche Reaktion?" }),
    ).toBeVisible();
    await expect(page.getByText(/Vermeidet unbelegte Annahmen über Fleiß/)).toBeVisible();
  });

  test("Freie Antwort ohne Selbsteinschätzung bringt trotzdem +15", async ({ page }) => {
    await startClock(page);
    await open(page, "/lesson/62");
    await page.getByRole("button", { name: "Reaktion wählen" }).click();
    await page.getByRole("radio", { name: /Danke, dass du es mir erzählst/ }).check();
    await page.getByRole("button", { name: "Antwort bestätigen" }).click();
    await page.getByRole("button", { name: "Weiter" }).click();
    await page.getByRole("textbox").fill("Das klingt frustrierend. Magst du erzählen?");
    await page.getByRole("button", { name: "Mit Musterantwort vergleichen" }).click();
    await page.getByRole("button", { name: "Ohne Einschätzung weiter" }).click();
    await page.getByRole("button", { name: "Überspringen" }).click();
    await page.getByRole("button", { name: "Lektion abschließen" }).click();
    await expect(page.getByTestId("lesson-xp")).toHaveText("35 XP");
  });

  test("Übersprungene freie Antwort bringt keine Punkte dafür", async ({ page }) => {
    await startClock(page);
    await completeLesson62(page, { free: false });
    await expect(page.getByTestId("lesson-xp")).toHaveText("20 XP");
  });

  test("Lektion überspringen markiert sie nicht als geübt", async ({ page }) => {
    await startClock(page);
    await open(page, "/lesson/62");
    await page.getByRole("button", { name: "Lektion verlassen" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Überspringen" }).click();
    await expect(page).toHaveURL(/\/today\/?$/);
    await open(page, "/learn");
    await page.getByRole("searchbox", { name: "Lektionen durchsuchen" }).fill("Drei");
    await expect(
      page.getByRole("link", { name: /Die berüchtigte Drei.*Übersprungen/ }),
    ).toBeVisible();
    await expect.poll(() => xpTotal(page)).toBe(0);
  });

  test("Bestätigen ohne Auswahl ist gesperrt und begründet", async ({ page }) => {
    await open(page, "/lesson/62");
    await page.getByRole("button", { name: "Reaktion wählen" }).click();
    const confirm = page.getByRole("button", { name: "Antwort bestätigen" });
    await expect(confirm).toHaveAttribute("aria-disabled", "true");
    await expect(confirm).toHaveAccessibleDescription(/Wähle zuerst/);
    await confirm.click({ force: true });
    await expect(page.getByRole("heading", { name: "Wie reagierst du?" })).toBeVisible();
  });

  test("Tastaturbedienung: Auswahl per Pfeiltasten", async ({ page }) => {
    await open(page, "/lesson/62");
    await page.getByRole("button", { name: "Reaktion wählen" }).click();
    await expect(page.getByRole("heading", { name: "Wie reagierst du?" })).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("radio").nth(1)).toBeChecked();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("heading", { name: "Was deine Reaktion bewirken kann" }),
    ).toBeVisible();
  });

  test("Warnung bei identifizierenden Angaben", async ({ page }) => {
    await open(page, "/lesson/62");
    await page.getByRole("button", { name: "Reaktion wählen" }).click();
    await page.getByRole("radio", { name: /Wie zufrieden/ }).check();
    await page.getByRole("button", { name: "Antwort bestätigen" }).click();
    await page.getByRole("button", { name: "Weiter" }).click();
    await page.getByRole("textbox").fill("Ruf mich an: 0151 2345678");
    await expect(page.getByText(/Dein Text enthält vermutlich eine Telefonnummer/)).toBeVisible();
  });
});
