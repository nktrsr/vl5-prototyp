# Raumreservierung für Projektarbeit – Umfang und Screen-Konzept

> Erstellt mit dem Skill `product-prototype`. Stand: Phase 4–5, wartet auf **Freigabepunkt 2**.
> Grundlage: [01-konzept.md](01-konzept.md). Prozessbeschreibung am 30.11.2026 freigegeben, die Annahmen A1–A7 wurden ohne Änderung übernommen.

---

## 4. Umfang (Phase 4)

**Kernprozess:** Raum reservieren und nutzen. Der Durchlauf geht von der Suche über die Reservierung und den Check-in bis zum Abschluss. Storniert und Verfallen gehören als Alternativen dazu.

**Benötigte Domainobjekte:** Studierende, Raum, Reservierung, Lehrbelegung, Zeitfenster, Ausstattungsmerkmal. Alle Daten sind Beispieldaten im Browser.

### Prioritäten

| Priorität | Umfang |
|---|---|
| **Muss** | Raumsuche nach Datum, Uhrzeit und Personenzahl · Liste freier Räume (R1, R2) · Raumdetail mit Tagesbelegung · Reservierungsformular mit Zweck und Teilnehmenden · Prüfung der Regeln R1–R5 mit verständlichen Meldungen · Bestätigungsseite · „Meine Reservierungen“ mit Status · Einchecken (R6) · Stornieren mit Rückfrage (R7) |
| **Sollte** | Filter nach Ausstattung · Vorschläge, wenn kein Raum frei ist · automatischer Verfall ohne Check-in · Hilfetexte und Glossar · **Demo-Uhr** (siehe unten) |
| **Optional** | Speicherung im LocalStorage · Reservierung verlängern · Gebäudeplan · Wochenansicht eines Raums · Benachrichtigungen |

**Demo-Uhr:** Check-in, Verfall und Abschluss hängen von der Uhrzeit ab. Damit ein Interessent den ganzen Ablauf in wenigen Minuten durchspielen kann, lässt sich die Uhrzeit im Prototyp vorstellen, z. B. „+30 Min“ oder „Zum Beginn springen“. Das ist nur eine Hilfe für die Demo und keine Produktfunktion. Im Prototyp ist sie deutlich als solche gekennzeichnet.

**Beispieldaten:** 8 Räume in 2 Gebäuden (4–20 Plätze, unterschiedliche Ausstattung), ein Stundenplan mit Lehrbelegungen für die nächsten 14 Tage, 10 Studierende. Angemeldet ist „Lena Schulz“, die bereits eine Reservierung hat.

---

## 5. Screen-Konzept (Phase 5)

### 5.1 Navigation

```mermaid
flowchart LR
    S1[S1 Raum finden] -->|Suchen| S2[S2 Freie Räume]
    S2 -->|Raum wählen| S3[S3 Raumdetail]
    S3 -->|Reservieren| S4[S4 Reservierung anlegen]
    S4 -->|Verbindlich reservieren| S5[S5 Bestätigung]
    S5 --> S6[S6 Meine Reservierungen]
    S2 -->|Zurück / Suche ändern| S1
    S3 -->|Zurück| S2
    S4 -->|Abbrechen| S3
    S6 -->|Neue Reservierung| S1
    S6 -->|Details| S7[S7 Reservierungsdetail]
```

**Kopfzeile auf allen Screens:**
- Links: Produktname „Raum frei?“
- Mitte: Navigation **Raum finden** · **Meine Reservierungen** (mit Anzahl aktiver Reservierungen) · **Hilfe**
- Rechts: angemeldete Person

**Fußzeile:** Demo-Uhr („Simulierte Zeit: Mo, 01.12., 09:40“, Buttons „+15 Min“ und „+1 Std“, „Zurücksetzen“), gekennzeichnet als *Nur für die Vorführung*.

**Einstiegspunkt:** S1 Raum finden.

### 5.2 Screens

#### S1 – Raum finden (Einstieg)

| Aspekt | Inhalt |
|---|---|
| **Zweck** | Wunsch-Zeitfenster und Gruppengröße erfassen |
| **Domainobjekte** | Zeitfenster, Ausstattungsmerkmal; Reservierung (Hinweis auf die nächste eigene) |
| **Informationen** | Kurzanleitung in drei Schritten: „1. Zeit wählen · 2. Raum aussuchen · 3. Vor Ort einchecken“. Hinweis auf die nächste eigene Reservierung, falls vorhanden. |
| **Eingaben** | Datum (heute bis +14 Tage), Von, Bis (30-Minuten-Raster), Personenzahl, optional Ausstattung (Checkboxen) |
| **Aktionen** | **Freie Räume anzeigen** |
| **Rückmeldungen** | Prüfung direkt im Formular: Ende nach Beginn, Dauer 30 Min bis 4 Std (R3), höchstens 14 Tage im Voraus und nicht in der Vergangenheit (R4) |
| **Hilfetexte** | „Warum nur 4 Stunden?“ und „Was heißt einchecken?“ als aufklappbare Infos |

#### S2 – Freie Räume

| Aspekt | Inhalt |
|---|---|
| **Zweck** | Passende freie Räume vergleichen und einen auswählen |
| **Domainobjekte** | Raum, Ausstattungsmerkmal |
| **Informationen** | Suchkriterien als Zusammenfassung oben („Mo, 01.12. · 10:00–12:00 · 4 Personen“). Pro Raum eine Karte: Raumnummer, Gebäude, Plätze, Ausstattung, Hinweis „frei bis 14:00“ |
| **Aktionen** | Raum auswählen → S3 · **Suche ändern** → S1 · Ausstattung nachträglich filtern |
| **Leerzustand** | „Für diese Zeit ist kein passender Raum frei.“ Darunter Vorschläge: dasselbe Zeitfenster eine Stunde früher oder später, sowie Räume mit weniger Plätzen, falls die Gruppe kleiner sein kann |

#### S3 – Raumdetail

| Aspekt | Inhalt |
|---|---|
| **Zweck** | Prüfen, ob der Raum passt, und sehen, wann er frei ist |
| **Domainobjekte** | Raum, Lehrbelegung, Reservierung |
| **Informationen** | Stammdaten des Raums. **Tagesleiste** von 08:00 bis 20:00 mit den Farben *Lehre* (grau), *reserviert* (schraffiert) und *frei* (weiß). Das gewählte Zeitfenster ist hervorgehoben. Legende |
| **Aktionen** | **Diesen Raum reservieren** → S4 · Zurück zur Liste |
| **Hilfetext** | „Grau = Lehrveranstaltung laut Stundenplan. Diese Zeiten sind nicht reservierbar.“ |

#### S4 – Reservierung anlegen

| Aspekt | Inhalt |
|---|---|
| **Zweck** | Reservierung vervollständigen und verbindlich absenden |
| **Domainobjekte** | Reservierung, Studierende, Raum, Zeitfenster |
| **Informationen** | Zusammenfassung: Raum, Datum, Uhrzeit. Kapazitätsanzeige „3 von 6 Plätzen“ |
| **Eingaben** | Zweck (Pflichtfeld, z. B. „Softwareprojekt – Sprint-Planung“). Teilnehmende hinzufügen über eine Suche nach Name oder Matrikelnummer, mit Liste zum Entfernen |
| **Aktionen** | **Verbindlich reservieren** · Abbrechen |
| **Rückmeldungen** | Meldungen, falls eine Regel verletzt ist: zu viele Personen (R2), schon 2 aktive Reservierungen (R5), Raum inzwischen vergeben (R1). Jede Meldung nennt einen nächsten Schritt. |
| **Hilfetext** | „Nach dem Absenden gilt die Reservierung sofort. Bitte checke zu Beginn vor Ort ein, sonst wird der Raum nach 15 Minuten wieder freigegeben.“ |

#### S5 – Bestätigung

| Aspekt | Inhalt |
|---|---|
| **Zweck** | Erfolg bestätigen und den nächsten Schritt zeigen |
| **Domainobjekte** | Reservierung |
| **Informationen** | „Raum reserviert!“ mit Reservierungsnummer, Raum, Zeit, Teilnehmenden und Status *Bestätigt*. **Nächster Schritt:** „Checke am 01.12. zwischen 10:00 und 10:15 ein.“ |
| **Aktionen** | **Zu meinen Reservierungen** · Weiteren Raum suchen |

#### S6 – Meine Reservierungen

| Aspekt | Inhalt |
|---|---|
| **Zweck** | Eigene Reservierungen verwalten: einchecken, stornieren, Überblick behalten |
| **Domainobjekte** | Reservierung, Raum |
| **Informationen** | Zwei Bereiche: **Aktiv** (*Bestätigt*, *Eingecheckt*) und **Vergangen** (*Abgeschlossen*, *Storniert*, *Verfallen*). Jede Karte zeigt Raum, Zeit, Rolle („Organisiert von dir“ oder „Eingeladen von …“) und den Status als farbiges Badge. |
| **Aktionen** | **Einchecken**: nur im Zeitraum von Beginn bis +15 Min aktiv, sonst ausgegraut mit Hinweis, ab wann es geht. **Stornieren**: nur vor Beginn, mit Rückfrage („Raum wirklich freigeben?“). Details → S7 |
| **Rückmeldungen** | Kurze Meldung nach jeder Aktion, z. B. „Eingecheckt – viel Erfolg!“ oder „Storniert, der Raum ist wieder frei.“ Die Statusänderung ist sofort in allen Ansichten sichtbar. |
| **Leerzustand** | „Du hast noch keine Reservierungen.“ mit dem Button **Raum finden** |

#### S7 – Reservierungsdetail

| Aspekt | Inhalt |
|---|---|
| **Zweck** | Alle Angaben zu einer Reservierung und ihren Statusverlauf zeigen |
| **Domainobjekte** | Reservierung, Raum, Studierende |
| **Informationen** | Alle Felder, Teilnehmende und eine Statusleiste (Bestätigt → Eingecheckt → Abgeschlossen) mit dem aktuellen Schritt |
| **Aktionen** | Einchecken oder Stornieren (nach denselben Regeln wie in S6) · Zurück |

#### Hilfe (Overlay)

Ein Glossar mit den Begriffen aus [01-konzept.md](01-konzept.md#25-glossar) und den Regeln in Alltagssprache. Es ist von jedem Screen aus erreichbar.

### 5.3 Prozessübergänge

| Fachliche Aktion | Screen | Zustandsänderung | Sichtbar in |
|---|---|---|---|
| Reservierung anlegen | S4 | → *Bestätigt*, Raum *reserviert* | S5, S6, S3 (Tagesleiste), S2 (Raum nicht mehr in der Liste) |
| Einchecken | S6 / S7 | → *Eingecheckt* | S6, S7 |
| Stornieren | S6 / S7 | → *Storniert*, Raum *frei* | S6 (Vergangen), S3, S2 |
| Kein Check-in bis +15 Min | automatisch (Demo-Uhr) | → *Verfallen*, Raum *frei* | S6 mit Hinweis „Verfallen – nicht eingecheckt“ |
| Zeitfenster endet | automatisch (Demo-Uhr) | → *Abgeschlossen* | S6 (Vergangen) |

### 5.4 Fehler- und Leerzustände

| Situation | Darstellung |
|---|---|
| Ungültige Zeitangabe (R3, R4) | Meldung direkt am Feld, Suchen-Button gesperrt |
| Kein Raum frei | Leerzustand in S2 mit Alternativen |
| Zu viele Personen (R2) | Meldung in S4: „Der Raum hat 6 Plätze. Entferne Teilnehmende oder wähle einen größeren Raum.“ |
| Schon 2 aktive Reservierungen (R5) | Meldung in S4 mit Link zu S6 |
| Raum zwischenzeitlich belegt (R1) | Meldung in S4 mit Link zurück zu S2 |
| Check-in zu früh oder zu spät | Button ausgegraut mit Erklärung |
| Keine Reservierungen | Leerzustand in S6 |

---

## Offene Rückfrage

1. **Produktname:** Ich habe „Raum frei?“ angenommen. Ist das in Ordnung, oder hast du einen anderen Namen?
