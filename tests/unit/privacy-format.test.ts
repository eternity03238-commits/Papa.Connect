import { detectIdentifiers } from "@/lib/privacy";
import { formatRelativeDay } from "@/lib/format";

describe("detectIdentifiers", () => {
  it.each([
    ["schreib an max@example.org", "email"],
    ["meine Nummer ist 0151 2345678", "phone"],
    ["geboren am 01.01.2015", "birthdate"],
    ["Er ist am 3.4.15 geboren", "birthdate"],
    ["wir wohnen in der Lindenstraße 12", "address"],
    ["er geht aufs Goethe-Gymnasium", "school"],
  ])("erkennt %s", (text, kind) => {
    expect(detectIdentifiers(text)).toContain(kind);
  });

  it("bleibt bei normalen Sätzen still", () => {
    expect(detectIdentifiers("Wie zufrieden bist du selbst mit der Drei in Mathe?")).toEqual([]);
    expect(detectIdentifiers("Das Referat ist am 3. Mai, 2 Stunden lang")).toEqual([]);
  });
});

describe("formatRelativeDay", () => {
  const now = "2026-12-14T17:00:00.000Z";
  it("formatiert relative Tage", () => {
    expect(formatRelativeDay("2026-12-14T20:00:00.000Z", now)).toBe("heute");
    expect(formatRelativeDay("2026-12-15T17:00:00.000Z", now)).toBe("morgen");
    expect(formatRelativeDay("2026-12-17T17:00:00.000Z", now)).toBe("in 3 Tagen");
  });
});
