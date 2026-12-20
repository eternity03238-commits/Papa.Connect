import { expect, test, type Page, type Request } from "@playwright/test";
import { completeLesson62, DAY, open, startClock, T0, xpTotal } from "./helpers";

/** Science & Connection 2.0 – S02–S11 acceptance (docs/SCIENCE-CONNECTION-V2.md). */

async function toFeedback(page: Page, id = 62, option: RegExp = /Danke, dass du es mir erzählst/) {
  await open(page, `/lesson/${id}`);
  await page.getByRole("button", { name: "Reaktion wählen" }).click();
  if (id === 62) await page.getByRole("radio", { name: option }).check();
  else await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Antwort bestätigen" }).click();
}

test.describe("Lektion mit Add-on", () => {
  test("keine Theorie vor der Wahl; Aha, Quellen mit Grenze und Perspektivlabor danach", async ({
    page,
  }) => {
    await open(page, "/lesson/62");
    await expect(page.getByText("Aha-Moment")).toHaveCount(0);
    await page.getByRole("button", { name: "Reaktion wählen" }).click();
    await expect(page.getByText("Aha-Moment")).toHaveCount(0);
    await expect(page.getByText("Warum könnte das helfen?")).toHaveCount(0);

    await page.getByRole("radio", { name: /Danke, dass du es mir erzählst/ }).check();
    await page.getByRole("button", { name: "Antwort bestätigen" }).click();

    const aha = page.getByRole("button", { name: "Aha-Moment ansehen" });
    await expect(aha).toHaveAttribute("aria-expanded", "false");
    await aha.click();
    await expect(page.getByRole("button", { name: "Aha-Moment ausblenden" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await page.getByText("Warum könnte das helfen?").click();
    await expect(page.getByText("Grenze").first()).toBeVisible();
    await expect(page.getByText(/Fachprüfung offen/).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Zur Quelle/ }).first()).toHaveAttribute(
      "href",
      /^https:\/\//,
    );

    await page.getByText("Perspektivlabor: zwei Reaktionen nebeneinander").click();
    const lab = page.getByRole("region", { name: "Perspektivlabor" });
    await expect(lab.getByText("Was belasten kann")).toBeVisible();
    await expect(lab.getByText("Was helfen kann")).toBeVisible();
    await expect(lab.getByText("Mögliche Absicht").first()).toBeVisible();
    await expect(lab.getByText("So könnte es ankommen").first()).toBeVisible();
    await expect(lab).not.toContainText("Dein Kind denkt");
    // "Andere Reaktion ausprobieren" stays the existing flow
    await expect(page.getByRole("button", { name: "Andere Reaktion ausprobieren" })).toBeVisible();
  });

  test("Wenn-dann-Mission: nur „Ausprobieren“ übernimmt die Mission, fiktiv bleibt ohne Ereignis", async ({
    page,
  }) => {
    await startClock(page);
    await completeLesson62(page);
    await open(page, "/today");
    await expect(page.getByRole("button", { name: "Reflektieren" })).toHaveCount(0);

    await open(page, "/lesson/62");
    await page.getByRole("button", { name: "Reaktion wählen" }).click();
    await page.getByRole("radio", { name: /Danke, dass du es mir erzählst/ }).check();
    await page.getByRole("button", { name: "Antwort bestätigen" }).click();
    await page.getByRole("button", { name: "Weiter" }).click();
    await page.getByRole("button", { name: "Überspringen" }).click();
    await page.getByRole("button", { name: "Überspringen" }).click();
    await expect(page.getByText("Wenn …")).toBeVisible();
    await expect(page.getByText("Dann …")).toBeVisible();
    await page.getByRole("radio", { name: "Fiktiv üben" }).check();
    await expect(page.getByText(/Stell dir die Wenn-Situation/)).toBeVisible();
    await page.getByRole("button", { name: "Lektion abschließen" }).click();
    await open(page, "/today");
    await expect(page.getByRole("button", { name: "Reflektieren" })).toHaveCount(0);

    await completeLesson62(page, { mission: true });
    await open(page, "/today");
    await expect(page.getByRole("button", { name: "Reflektieren" })).toHaveCount(1);
  });

  test("Lektion 48: Mission nur als Simulation, Hilfeweg sichtbar", async ({ page }) => {
    await open(page, "/lesson/48");
    await page.getByRole("button", { name: "Reaktion wählen" }).click();
    await page.getByRole("radio").first().check();
    await page.getByRole("button", { name: "Antwort bestätigen" }).click();
    await page.getByRole("button", { name: "Weiter" }).click();
    await page.getByRole("button", { name: "Überspringen" }).click();
    await page.getByRole("button", { name: "Überspringen" }).click();
    await expect(page.getByRole("radio", { name: "Fiktiv üben" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Später" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Ausprobieren" })).toHaveCount(0);
    await expect(page.getByText(/nur in der Vorstellung/)).toBeVisible();
    await expect(page.getByText(/C04/)).toHaveCount(0);
  });
});

test.describe("Wiederholung mit neuer Variante (S07)", () => {
  test("Zyklus 0–2 nutzt Abrufkarten, Zyklus 3 die Übungsvariante; keine Extra-XP", async ({
    page,
  }) => {
    await startClock(page);
    await completeLesson62(page);
    const xpAfterLesson = 35;
    const at = (days: number) => new Date(T0.getTime() + days * DAY + 120_000);
    // due after 1, then +3, then +7 days (REVIEW_INTERVAL_DAYS stays 1/3/7/14/30)
    for (const [i, d] of [1, 4.5, 12].entries()) {
      await page.clock.setSystemTime(at(d));
      await open(page, "/review");
      await expect(page.getByText("Neue Variante")).toHaveCount(0);
      await page.getByRole("button", { name: "Aufdecken" }).click();
      await page.getByRole("button", { name: "Ja, sicher" }).click();
      await expect.poll(() => xpTotal(page)).toBe(xpAfterLesson + (i + 1) * 10);
    }
    await page.clock.setSystemTime(at(27));
    await open(page, "/review");
    await expect(page.getByText("Neue Variante")).toBeVisible();
    await expect(page.getByText("Ein mögliches Beispiel")).toHaveCount(0);
    await page.getByRole("button", { name: "Beispiel ansehen" }).click();
    await expect(page.getByText("Ein mögliches Beispiel")).toBeVisible();
    await page.getByRole("button", { name: "Ja, sicher" }).click();
    await expect.poll(() => xpTotal(page)).toBe(xpAfterLesson + 40);
  });
});

test.describe("Quick Coach (S09)", () => {
  test("ein bis drei Karten, Schritt für Schritt, ohne Punkte", async ({ page }) => {
    await open(page, "/today");
    await page.getByRole("link", { name: "Vor einem Gespräch" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Vor einem Gespräch" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Nicht jetzt" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Üben ohne Anruf" })).toBeVisible();
    const start = page.getByRole("button", { name: "Karten ansehen" });
    await expect(start).toHaveAttribute("aria-disabled", "true");
    const boxes = page.getByRole("checkbox");
    await expect(boxes).toHaveCount(6);
    for (const i of [0, 1, 2, 3]) await boxes.nth(i).check();
    await expect(start).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByText(/Höchstens drei Karten/)).toBeVisible();
    await boxes.nth(3).uncheck();
    await start.click();
    await expect(page.getByText("Karte 1 von 3")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await page.getByRole("button", { name: "Überspringen" }).click();
    await page.getByRole("button", { name: "Beenden" }).click();
    await expect(page.getByText("Du hast dir Zeit für die Vorbereitung genommen.")).toBeVisible();
    await expect.poll(() => xpTotal(page)).toBe(0);
  });

  test("Anruf ist in der Navigation erreichbar, Nachbereitung ohne Kindreaktion", async ({
    page,
  }) => {
    await open(page, "/today");
    await page
      .getByRole("navigation", { name: "Hauptnavigation" })
      .getByRole("link", { name: /Anruf/ })
      .click();
    await expect(page).toHaveURL(/\/call\/?$/);
    await open(page, "/call/after");
    await expect(page.getByText(/nicht darum, wie dein Kind reagiert hat/)).toBeVisible();
    await expect(page.getByText(/C04/)).toHaveCount(0);
  });
});

test.describe("Wissen (S10 Evidence-Bibliothek)", () => {
  test("Filter, lokale Suche, Lektionsseite mit Variante und Quellendetail", async ({ page }) => {
    await open(page, "/settings");
    await page.getByRole("link", { name: "Wissen öffnen" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Wissen" })).toBeVisible();
    await expect(page.getByText("100 von 100 Lektionen")).toBeVisible();
    await page.getByLabel("Thema").selectOption("listening");
    await expect(page.getByText(/von 100 Lektionen/)).not.toHaveText("100 von 100 Lektionen");

    await page.getByRole("button", { name: /Quellen \(23\)/ }).click();
    await page.getByLabel("Thema").selectOption("");
    await page.getByLabel("Studientyp").selectOption("practice_guidance");
    await expect(page.getByText("2 von 23 Quellen")).toBeVisible();

    await open(page, "/knowledge/62");
    await expect(
      page.getByRole("heading", { level: 2, name: "Neue Übungsvariante" }),
    ).toBeVisible();
    await expect(page.getByText("Ein mögliches Beispiel")).toHaveCount(0);
    await page.getByRole("button", { name: "Beispiel ansehen" }).click();
    await expect(page.getByText("Ein mögliches Beispiel")).toBeVisible();
    await page.getByRole("button", { name: "Teilweise" }).click();
    await expect(page.getByText(/zählt nicht als Bewertung/)).toBeVisible();

    await page.getByRole("link", { name: "Mehr zur Quelle" }).first().click();
    await expect(page.getByText("Grenze", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: /Zugeordnete Lektionen/ }),
    ).toBeVisible();
  });
});

test.describe("Privacy (S11)", () => {
  test("freie Texte aus Variante, Reflexion und Quick Coach verlassen das Gerät nie", async ({
    page,
  }) => {
    const MARK = "GEHEIMTEXT-7731";
    const leaks: string[] = [];
    page.on("request", (r: Request) => {
      const body = r.postData() ?? "";
      if (body.includes(MARK) || r.url().includes(MARK)) leaks.push(r.url());
    });

    await open(page, "/knowledge/62");
    await page.getByRole("textbox").first().fill(`${MARK} Variante`);
    await page.getByRole("textbox").last().fill(`${MARK} Reflexion`);
    await page.getByRole("button", { name: "Beispiel ansehen" }).click();
    await toFeedback(page);
    await page.getByRole("button", { name: "Weiter" }).click();
    await page.getByRole("textbox").fill(`${MARK} eigene Worte`);
    await page.getByRole("button", { name: "Mit Musterantwort vergleichen" }).click();
    await page.getByRole("button", { name: "Das traue ich mir zu" }).click();
    await page.getByRole("button", { name: "Überspringen" }).click();
    await page.getByRole("textbox").fill(`${MARK} Reflexion Lektion`);
    await page.getByRole("button", { name: "Lektion abschließen" }).click();
    await expect(page).toHaveURL(/finish/);

    const stored = await page.evaluate(() =>
      JSON.stringify({ ...localStorage, ...sessionStorage }),
    );
    expect(stored).not.toContain(MARK);
    expect(leaks).toEqual([]);
  });
});
