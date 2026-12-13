# Supabase (Projekt `papa-connect`, Region eu-central-1 / Frankfurt)

Migrationen in `migrations/` sind die einzige Quelle des Schemas. Reihenfolge:

1. `20261213170000_core_schema.sql`: profiles, learning_events (append-only), reviews, xp_events, consents. RLS auf allen Tabellen, `anon` ohne Zugriff, Schreibzugriff auf Events/Reviews/XP nur über die Funktion.
2. `20261213170100_sync_and_account.sql`: `sync_learning_events(jsonb)` (idempotenter Outbox-Sync, XP serverseitig in einer Transaktion, spiegelt `src/lib/engine`) und `delete_my_account()` (nur mit Anmeldung in den letzten 15 Minuten).

3. `20261213200000_optional_self_assessment.sql`: Selbsteinschätzung bei `free_answer`/`transfer_done` freiwillig (R01).

Keine Tabelle über Kinder. Freitexte aus Lektionen werden nie gespeichert; Event-Payloads sind auf bekannte strukturierte Felder beschränkt.

## Status (13.12.2026)
Alle Migrationen sind im Projekt `hymzaphrzhqgdceucwme` aktiv.

## Abnahmetest
`tests/rls_and_sync.sql` läuft vollständig in einem `DO`-Block und endet immer mit einer Exception, sodass alle Testdaten zurückgerollt werden. Erwartete Ausgabe: `ALL TESTS PASSED (rolled back)`.

Geprüft: Profil-Trigger · Sync speichert und vergibt 35 XP · Replay derselben Events vergibt nichts · erneuter Abschluss ohne XP · Wiederholung vor Fälligkeit ohne XP · fällige Wiederholung +10 genau einmal, nächste Fälligkeit nach 3 Tagen · Freitext im Payload abgelehnt · Ereignisse aus der Zukunft abgelehnt · direkter XP-Insert verboten · Kontolöschung ohne frische Anmeldung verweigert · Nutzer B sieht und ändert nichts von A · `anon` liest nichts und kann den Sync nicht aufrufen.

## Security Advisor
Zwei Warnungen „SECURITY DEFINER von authenticated ausführbar“ für `sync_learning_events` und `delete_my_account` sind **beabsichtigt**: Das sind die einzigen Schreibwege. Beide prüfen `auth.uid()`, validieren die Eingaben und berühren nur Zeilen der aufrufenden Person.
