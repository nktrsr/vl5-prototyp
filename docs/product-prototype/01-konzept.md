# Raumreservierung für Projektarbeit – Konzept

> Erstellt mit dem Skill `product-prototype`. Stand: Phase 1–3, wartet auf **Freigabepunkt 1**.
> Annahmen sind mit **[A#]** gekennzeichnet.

**POV:** Studierende brauchen Reservierungsmöglichkeiten, um gemeinsam und in Ruhe an Projekten in leeren Räumen arbeiten zu können.

---

## 1. POV-Analyse

| Element | Inhalt |
|---|---|
| **Zielgruppe** | Studierende, die in Projektgruppen (ca. 2–6 Personen) arbeiten |
| **Ausgangssituation** | Hörsäle und Seminarräume stehen außerhalb der Lehrveranstaltungen oft leer. Für Studierende ist aber nicht sichtbar, wann ein Raum frei ist, und sie können ihn nicht verbindlich sichern. Gruppen weichen auf laute oder überfüllte Orte aus (Bibliothek, Mensa). |
| **Bedürfnis / Problem** | Einen ruhigen Raum für einen festen Zeitraum verlässlich für die eigene Gruppe sichern, ohne vor Ort suchen zu müssen und ohne Gefahr, verdrängt zu werden |
| **Gewünschtes Ergebnis** | Die Gruppe hat eine bestätigte Reservierung für einen freien Raum und arbeitet dort ungestört. |

### Annahmen

| # | Annahme |
|---|---|
| A1 | Reservierbar sind nur Seminar- und Lernräume, und nur in Zeitfenstern ohne Lehrveranstaltung. Die Lehrbelegung kommt aus dem Stundenplan. |
| A2 | Studierende melden sich mit dem Hochschul-Account an. Im Prototyp wird ein angemeldeter Studierender simuliert. |
| A3 | Eine Person reserviert für die Gruppe (Organisator:in) und kann weitere Studierende als Teilnehmende hinzufügen. |
| A4 | Eine Reservierung wird **sofort bestätigt**. Die Verwaltung muss sie nicht genehmigen. |
| A5 | Grenzen: höchstens 4 Stunden pro Reservierung, höchstens 14 Tage im Voraus, höchstens 2 aktive Reservierungen pro Person |
| A6 | **Check-in:** Ohne Check-in innerhalb von 15 Minuten nach Beginn verfällt die Reservierung, und der Raum wird wieder frei. |
| A7 | Räume haben Merkmale (Plätze, Whiteboard, Bildschirm/Beamer, Steckdosen), nach denen man filtern kann. |

---

## 2. Domainmodell

### 2.1 Übersicht

```mermaid
classDiagram
    class Studierende {
        Matrikelnummer
        Name
        E-Mail
    }
    class Raum {
        Raumnummer
        Gebäude
        Kapazität
        Ausstattung[]
    }
    class Reservierung {
        Reservierungsnummer
        Zeitfenster
        Zweck
        Status
    }
    class Lehrbelegung {
        Veranstaltung
        Zeitfenster
    }
    class Zeitfenster {
        <<Wertobjekt>>
        Datum
        Beginn
        Ende
    }
    class Ausstattungsmerkmal {
        <<Wertobjekt>>
        Bezeichnung
    }

    Studierende "1" --> "0..*" Reservierung : organisiert
    Studierende "0..*" --> "0..*" Reservierung : nimmt teil
    Reservierung "0..*" --> "1" Raum : für
    Lehrbelegung "0..*" --> "1" Raum : belegt
    Reservierung ..> Zeitfenster
    Lehrbelegung ..> Zeitfenster
    Raum ..> Ausstattungsmerkmal
```

### 2.2 Domainobjekte

| Objekt | Art | Definition | Attribute | Zustände | Fachliche Aktionen | Beziehungen |
|---|---|---|---|---|---|---|
| **Studierende** | Entität | Person mit Hochschul-Account, die Räume reserviert oder an Reservierungen teilnimmt | Matrikelnummer, Name, E-Mail | – | Raum suchen, reservieren, einchecken, stornieren | organisiert 0..* Reservierungen; nimmt an 0..* Reservierungen teil |
| **Raum** | Entität | Physischer Raum, der für Projektarbeit genutzt werden kann | Raumnummer, Gebäude, Kapazität, Ausstattung | je Zeitfenster abgeleitet: *frei*, *belegt*, *reserviert* | – | hat 0..* Lehrbelegungen und 0..* Reservierungen |
| **Reservierung** | Entität | Verbindliche Zusage eines Raums für ein Zeitfenster an eine Gruppe | Reservierungsnummer, Raum, Zeitfenster, Organisator:in, Teilnehmende, Zweck, Status | *Bestätigt*, *Eingecheckt*, *Abgeschlossen*, *Storniert*, *Verfallen* | anlegen, Teilnehmende hinzufügen, einchecken, stornieren | gehört zu 1 Raum, 1 Organisator:in, 0..* Teilnehmenden |
| **Lehrbelegung** | Entität | Nutzung eines Raums durch eine Lehrveranstaltung laut Stundenplan [A1] | Veranstaltung, Raum, Zeitfenster | – | – (nur lesend) | gehört zu 1 Raum |
| **Zeitfenster** | Wertobjekt | Zusammenhängender Zeitraum an einem Tag | Datum, Beginn, Ende | – | – | wird von Reservierung und Lehrbelegung genutzt |
| **Ausstattungsmerkmal** | Wertobjekt | Eigenschaft eines Raums, die für Gruppenarbeit relevant ist [A7] | Bezeichnung (z. B. Whiteboard) | – | – | Teil von Raum |

### 2.3 Lebenszyklus einer Reservierung

```mermaid
stateDiagram-v2
    [*] --> Bestätigt : anlegen
    Bestätigt --> Eingecheckt : einchecken (ab Beginn bis +15 Min)
    Bestätigt --> Storniert : stornieren (vor Beginn)
    Bestätigt --> Verfallen : kein Check-in bis +15 Min
    Eingecheckt --> Abgeschlossen : Zeitfenster endet
    Storniert --> [*]
    Verfallen --> [*]
    Abgeschlossen --> [*]
```

*Aktiv* bedeutet: Status *Bestätigt* oder *Eingecheckt*.

### 2.4 Fachliche Regeln

| # | Regel |
|---|---|
| R1 | Ein Raum kann nur reserviert werden, wenn sich das Zeitfenster weder mit einer Lehrbelegung noch mit einer aktiven Reservierung überschneidet. |
| R2 | Die Zahl der Personen (Organisator:in + Teilnehmende) darf die Kapazität des Raums nicht überschreiten. |
| R3 | Eine Reservierung dauert mindestens 30 Minuten und höchstens 4 Stunden [A5]. |
| R4 | Eine Reservierung darf höchstens 14 Tage im Voraus beginnen und nicht in der Vergangenheit liegen [A5]. |
| R5 | Eine Person darf höchstens 2 aktive Reservierungen als Organisator:in haben [A5]. |
| R6 | Einchecken ist ab Beginn bis 15 Minuten danach möglich. Danach verfällt die Reservierung [A6]. |
| R7 | Stornieren ist nur vor Beginn möglich und gibt den Raum sofort frei. |

### 2.5 Glossar

| Begriff | Bedeutung |
|---|---|
| **Raum** | Seminar- oder Lernraum, der außerhalb der Lehre für Projektarbeit genutzt werden darf |
| **Zeitfenster** | Datum mit Beginn- und Endzeit |
| **Frei** | In diesem Zeitfenster gibt es weder eine Lehrbelegung noch eine aktive Reservierung. |
| **Lehrbelegung** | Der Raum wird laut Stundenplan von einer Lehrveranstaltung genutzt. |
| **Reservierung** | Verbindliche Zusage eines Raums für ein Zeitfenster an eine Gruppe |
| **Organisator:in** | Die Person, die die Reservierung anlegt und für sie verantwortlich ist |
| **Teilnehmende** | Weitere Studierende, die zur Reservierung gehören |
| **Check-in** | Die Bestätigung vor Ort, dass die Gruppe den Raum tatsächlich nutzt |
| **Verfallen** | Die Reservierung wurde ohne Check-in automatisch aufgehoben. |
| **Aktive Reservierung** | Eine Reservierung im Status *Bestätigt* oder *Eingecheckt* |

---

## 3. Kernprozess: Raum reservieren und nutzen

| Aspekt | Beschreibung |
|---|---|
| **Auslöser** | Eine Projektgruppe will zu einem bestimmten Zeitpunkt gemeinsam in Ruhe arbeiten. |
| **Beteiligte Rollen** | Organisator:in (Studierende), Teilnehmende (Studierende), System |
| **Ausgangszustand** | Die Organisator:in ist angemeldet und hat weniger als 2 aktive Reservierungen. |
| **Ergebnis** | Die Gruppe hat den Raum für das Zeitfenster genutzt (Reservierung *Abgeschlossen*), oder der Raum wurde rechtzeitig wieder freigegeben (*Storniert* / *Verfallen*). |

### 3.1 Prozessschritte

| # | Schritt | Rolle | Fachliche Aktion | Zustandsänderung |
|---|---|---|---|---|
| 1 | Zeitfenster und Gruppengröße angeben, optional Ausstattung | Organisator:in | Raum suchen | – |
| 2 | Freie Räume anzeigen, die zur Gruppengröße passen (R1, R2) | System | – | – |
| 3 | Raum auswählen und Details prüfen (Ausstattung, Lage) | Organisator:in | – | – |
| 4 | Zweck angeben und Teilnehmende hinzufügen | Organisator:in | Teilnehmende hinzufügen | – |
| 5 | Reservierung absenden; das System prüft R1–R5 | Organisator:in / System | Reservierung anlegen | Reservierung → *Bestätigt*; Raum im Zeitfenster → *reserviert* |
| 6 | Bestätigung anzeigen; die Reservierung erscheint bei allen Teilnehmenden unter „Meine Reservierungen“ | System | – | – |
| 7 | Zu Beginn vor Ort einchecken (R6) | Organisator:in oder Teilnehmende | Einchecken | Reservierung → *Eingecheckt* |
| 8 | Das Zeitfenster endet. | System | – | Reservierung → *Abgeschlossen*; Raum → *frei* |

### 3.2 Alternativen und Ausnahmen

| Fall | Ablauf | Zustandsänderung |
|---|---|---|
| **Kein passender Raum frei** (Schritt 2) | Hinweis anzeigen und nahe Zeitfenster oder kleinere Räume vorschlagen | – |
| **Regel verletzt** (Schritt 5) | Verständliche Meldung, welche Regel greift (z. B. „Du hast bereits 2 aktive Reservierungen“) | – |
| **Gruppe sagt ab** (vor Beginn) | Organisator:in storniert (R7). | Reservierung → *Storniert*; Raum → *frei* |
| **Gruppe erscheint nicht** | 15 Minuten nach Beginn ohne Check-in (R6) | Reservierung → *Verfallen*; Raum → *frei* |

---

## Offene Rückfragen

1. **Bestätigung:** Soll eine Reservierung sofort gelten [A4], oder muss die Verwaltung bzw. ein Fachbereich sie freigeben?
2. **Check-in:** Soll eine Reservierung ohne Check-in verfallen [A6], oder soll sie einfacher ohne Check-in gelten?
3. **Grenzen:** Passen 4 Stunden, 14 Tage im Voraus und 2 aktive Reservierungen pro Person [A5]?
