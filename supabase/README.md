# Supabase (Projekt `papa-connect`, Region eu-central-1 / Frankfurt)

Migrationen in `migrations/` sind die einzige Quelle des Schemas. Reihenfolge:

1. `20261213170000_core_schema.sql`: profiles, learning_events (append-only), reviews, xp_events, consents. RLS auf allen Tabellen, `anon` ohne Zugriff, Schreibzugriff auf Events/Reviews/XP nur über die Funktion.
2. `20261213170100_sync_and_account.sql`: `sync_learning_events(jsonb)` (idempotenter Outbox-Sync, XP serverseitig in einer Transaktion, spiegelt `src/lib/engine`) und `delete_my_account()` (nur mit Anmeldung in den letzten 15 Minuten).

Keine Tabelle über Kinder. Freitexte aus Lektionen werden nie gespeichert; Event-Payloads sind auf bekannte strukturierte Felder beschränkt.
