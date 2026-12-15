/**
 * Local, best-effort detection of obvious identifiers in free text (PRODUCT.md §5
 * Safety & Privacy). This is a hint for the user, not reliable redaction.
 */
export type IdentifierKind = "email" | "phone" | "address" | "school" | "birthdate";

const PATTERNS: [IdentifierKind, RegExp][] = [
  ["email", /[^\s@]+@[^\s@]+\.[a-z]{2,}/i],
  ["phone", /(?:\+?\d[\d\s/()-]{6,}\d)/],
  ["address", /\b[A-ZÄÖÜ][a-zäöüß-]+(?:straße|strasse|str\.|weg|allee|platz|gasse|ring)\s*\d+/],
  [
    "school",
    /\b[A-ZÄÖÜ][\wäöüß-]+[-\s](?:Gymnasium|Grundschule|Oberschule|Gesamtschule|Realschule|Schule)\b|\b(?:Gymnasium|Schule)\s+(?:am|an der|in)\s+[A-ZÄÖÜ]/,
  ],
  // Full dates with a year (dd.mm.yyyy / dd.mm.yy) or "geboren am …" next to a name.
  ["birthdate", /\b\d{1,2}\.\s?\d{1,2}\.\s?(?:19|20)?\d{2}\b|\bgeb(?:oren|\.)\s+(?:am\s+)?\d/i],
];

export function detectIdentifiers(text: string): IdentifierKind[] {
  return PATTERNS.filter(([, re]) => re.test(text)).map(([kind]) => kind);
}

export const IDENTIFIER_LABELS: Record<IdentifierKind, string> = {
  email: "eine E-Mail-Adresse",
  phone: "eine Telefonnummer",
  address: "eine Adresse",
  school: "einen Schulnamen",
  birthdate: "ein Geburtsdatum",
};
