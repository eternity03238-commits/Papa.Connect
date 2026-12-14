# Runbook: E-Mail-Login mit Supabase einrichten

Projekt `papa-connect` (Ref `hymzaphrzhqgdceucwme`, Region Frankfurt). Die Auth-Konfiguration lässt sich nicht über die Datenbank oder den Supabase-Connector setzen. Sie wird im Dashboard (oder über die Management API mit einem persönlichen Token) gepflegt. **Keine Zugangsdaten ins Repository, ins Issue oder in den Chat.**

Dashboard: https://supabase.com/dashboard/project/hymzaphrzhqgdceucwme

## 1 · Adressen (Authentication → URL Configuration)
| Feld | Wert |
|---|---|
| Site URL | `https://papa-connect-ecru.vercel.app` |
| Redirect URLs | `https://papa-connect-ecru.vercel.app/auth/callback` |
| | `https://*-katschi.vercel.app/**` (Vercel-Vorschauen des Teams) |
| | `http://localhost:3000/**` (lokale Entwicklung) |

Die App fordert den Link mit `emailRedirectTo = <aktuelle Adresse>/auth/callback` an. Steht die Adresse nicht in der Liste, leitet Supabase auf die Site URL um.

## 2 · Anmeldecode in der E-Mail (Authentication → Emails → Templates → „Magic Link“)
Damit die Anmeldung auch funktioniert, wenn der Link auf einem anderen Gerät oder Browser geöffnet wird, den Code ergänzen. Vorschlag (sachlich, ohne Werbung, ohne Kinderbezug):

**Betreff:** `Dein Anmeldelink für Papa Connect`

```html
<p>Hallo,</p>
<p>hier ist dein Link zum Anmelden:</p>
<p><a href="{{ .ConfirmationURL }}">Bei Papa Connect anmelden</a></p>
<p>Oder gib diesen Code in der App ein: <strong>{{ .Token }}</strong></p>
<p>Du hast keine Anmeldung angefordert? Dann kannst du diese E-Mail ignorieren.</p>
```

Unter Authentication → Sign In / Providers → Email: „Email OTP Length“ auf 6 lassen (die App akzeptiert 6–8 Ziffern) und die „Email OTP Expiration“ notieren. Erst dann nennt die App eine konkrete Gültigkeitsdauer (C08).

## 3 · Eigener E-Mail-Versand (Authentication → Emails → SMTP Settings)
Ohne eigenen SMTP-Server sendet Supabase **nur an Mitglieder der Supabase-Organisation**, mit sehr niedrigem Stundenlimit und ohne Zustellgarantie. Für Tests mit der Projektinhaberin reicht das. Für alle anderen braucht es einen SMTP-Anbieter.

1. Anbieter wählen und einen **Auftragsverarbeitungsvertrag (AVV)** abschließen. Supabase listet unter anderem Brevo, ZeptoMail, Postmark, Resend, AWS SES und SendGrid. Bei Sitz und Datenverarbeitung in der EU entfällt die Drittlandprüfung weitgehend (Entscheidung der Projektinhaberin, rechtliche Prüfung).
2. Absenderdomain beim Anbieter verifizieren: **SPF, DKIM, DMARC** im DNS. Ohne eigene Domain landen Mails häufig im Spam. Empfehlung: eigene Subdomain nur für Anmeldemails, z. B. `auth.<domain>`.
3. In Supabase eintragen: Host, Port (587), Benutzer, Passwort, Absender `no-reply@auth.<domain>`, Absendername `Papa Connect`.
4. Danach unter Authentication → Rate Limits das E-Mail-Limit an den Bedarf anpassen. Nach dem Aktivieren startet Supabase mit 30 pro Stunde.
5. Vor dem öffentlichen Start CAPTCHA-Schutz für Anmeldungen prüfen (Missbrauch, Sende-Reputation).

## 4 · Abnahmetest (alle Punkte im Abnahmeprotokoll eintragen)
| # | Schritt | Erwartung |
|---|---|---|
| A1 | `/login` auf der Vorschau, E-Mail eines Org-Mitglieds, Datenschutzhinweis bestätigen | Bestätigungsseite „Wenn der Versand möglich war …“ |
| A2 | Link im **selben** Browser öffnen | Weiterleitung auf `/today`, „Ich“ zeigt „Angemeldet als …“ |
| A3 | Link in einem **anderen** Browser öffnen | Seite „Anmeldung nicht abgeschlossen“ mit Hinweis; mit Code aus der Mail (nach Schritt 2) gelingt die Anmeldung über „Mit Code anmelden“ |
| A4 | Link ein zweites Mal öffnen / abgelaufenen Link öffnen | „Anmeldung nicht abgeschlossen“ |
| A5 | Vor dem Login eine Lektion ohne Konto üben, dann anmelden | Dialog „Bisherigen Lernstand übernehmen?“; nach „Übernehmen“ erscheinen die Daten in `learning_events` |
| A6 | Zweites Gerät, gleiches Konto | Lernstand und XP erscheinen nach dem Öffnen |
| A7 | Offline schalten, Lektion abschließen, abmelden | Warnung „Trotzdem abmelden?“ |
| A8 | Konto löschen (innerhalb von 15 Min nach Anmeldung) | Konto weg; in der Datenbank keine Zeilen mehr für die Nutzer-ID |
| A9 | Fremde E-Mail ohne SMTP (Schritt 3 offen) | Fehlermeldung, kein Absturz |

## Alternative: Management API
Mit einem persönlichen Zugriffstoken (https://supabase.com/dashboard/account/tokens) lassen sich die Werte per `PATCH https://api.supabase.com/v1/projects/hymzaphrzhqgdceucwme/config/auth` setzen (`site_url`, `uri_allow_list`, `smtp_*`, `mailer_templates_magic_link_content`). Das Token nur lokal verwenden und danach widerrufen.
