# Raumreservierung – Prototyp für die HTW Berlin

Interaktiver Klickdummy: Studierende der HTW Berlin reservieren freie Seminar-, Besprechungs- und Projekträume, um gemeinsam und in Ruhe an Projekten zu arbeiten.

**Online ansehen:** https://nktrsr.github.io/vl5-prototyp/

> Studentischer Prototyp im Rahmen einer Lehrveranstaltung – kein offizielles Angebot der HTW Berlin.

## Projektteam

- Nikita Reiser
- Josefine Soujon
- Lisette Holdack

## Point of View

> Studierende brauchen Reservierungsmöglichkeiten, um gemeinsam und in Ruhe an Projekten in leeren Räumen arbeiten zu können.

## Was der Prototyp zeigt

- Anmeldung mit der HTW-Kennung (`s0` + Matrikelnummer). Sie ist nur simuliert, es wird **kein Passwort** abgefragt.
- Raumsuche nach Datum, Uhrzeit, Gruppengröße und Standort
- 333 echte Räume aus dem LSF der HTW Berlin (Stand 30.11.2026)
- Frei zugängliche Räume und Projekträume (Labore, Werkstätten …). Projekträume lassen sich nur mit Zugangsberechtigung reservieren.
- Reservieren mit Teilnehmenden, Bestätigung, Check-in vor Ort, Stornieren und automatischer Verfall ohne Check-in
- Demo-Leiste zum Vorstellen der Uhrzeit, damit sich der ganze Ablauf in wenigen Minuten vorführen lässt

Zum Ausprobieren gibt es die Demo-Konten `s0581234` (Lena Schulz) und `s0583310` (Jonas Becker). Jede andere Kennung im Format `s0` + 6 Ziffern funktioniert ebenfalls.

Platzzahlen sind geschätzt. Personen, Stundenpläne, Reservierungen und Berechtigungen sind Beispieldaten. Es werden keine Daten gespeichert oder übertragen.

## Aufbau

| Pfad | Inhalt |
|---|---|
| [`prototype/`](prototype/) | Die Website: HTML, CSS und Vanilla JavaScript, ohne Frameworks, Build oder Backend |
| [`docs/product-prototype/`](docs/product-prototype/) | Konzept: POV-Analyse, Domainmodell, Prozess, Screen-Konzept, HTW-Anpassung |
| [`.github/skills/product-prototype/`](.github/skills/product-prototype/SKILL.md) | Der verwendete Skill (Quelle: michael-zeller/htw-seminar-4) |
| [`.github/workflows/pages.yml`](.github/workflows/pages.yml) | Veröffentlicht `prototype/` über GitHub Pages |

## Lokal starten

`prototype/index.html` im Browser öffnen – fertig.
