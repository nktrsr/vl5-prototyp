# Raumreservierung – Anpassung an die HTW Berlin

> Ergänzt [01-konzept.md](01-konzept.md) und [02-screens.md](02-screens.md). Stand: 30.11.2026.
> Grundlage ist das Feedback des Auftraggebers: Das Tool ist für die HTW Berlin gedacht, verwendet die echte Raumliste aus dem LSF, übernimmt das Design von htw-berlin.de und nutzt die Anmeldung mit dem Uni-Account.
> Die Entscheidung „Projekträume sind mit Berechtigung reservierbar“ hat der Auftraggeber am 30.11.2026 getroffen.

## 1. Neue und geänderte Annahmen

| # | Annahme |
|---|---|
| A1′ | Die Raumliste stammt aus dem LSF (*Raumpläne › Auswahl Raum*, 333 Räume, Stand 30.11.2026). Gebäude, Raumbezeichnung, Raumart und LSF-ID sind echt. Lehrbelegungen und Reservierungen bleiben Beispieldaten. |
| A2′ | Studierende melden sich mit ihrem HTW-Account an. Die Kennung besteht aus `s0` und der 6-stelligen Matrikelnummer, z. B. `s0581234`. Im Betrieb übernimmt das zentrale HTW-Login (Single Sign-on) die Anmeldung. **Im Prototyp wird kein Passwort abgefragt.** |
| A7′ | Das LSF enthält keine Angaben zur Ausstattung und Platzzahl. Der Ausstattungsfilter entfällt. Die Platzzahl wird aus der Raumart geschätzt und ist als ca.-Angabe gekennzeichnet. |
| A8 | Das LSF kennzeichnet Projekträume nicht. Als **Projektraum** (nicht öffentlich zugänglich) gelten Räume dieser Raumarten: Labore, Werkstätten, Versuchshallen, Mess- und Übungsräume, musiktechnische Räume, Filmbearbeitung und „Besonderer Unterricht“. Alle anderen Räume gelten als **frei zugänglich**. |
| A9 | Eine **Zugangsberechtigung** gilt für bestimmte Projekträume. Vergeben wird sie im Betrieb von der Projektbetreuung oder der Laborleitung, also außerhalb des Tools. |
| A10 | Für einen Projektraum braucht nur die Organisator:in eine Berechtigung. Teilnehmende dürfen in ihrer Begleitung mitkommen. |

## 2. Ergänzungen am Domainmodell

| Objekt | Art | Änderung |
|---|---|---|
| **Studierende** | Entität | Die Kennung `s0` + Matrikelnummer ersetzt die interne ID. |
| **Raum** | Entität | Neue Attribute: LSF-ID, Standort, Gebäude, Raumart, **Zugang** (*frei zugänglich* oder *Projektraum*), Platzzahl (ca.). Das Attribut Ausstattung entfällt. |
| **Standort** | Wertobjekt | TA (Campus Treskowallee), WH (Campus Wilhelminenhof), TGS, EGZ – wie im LSF |
| **Zugangsberechtigung** | Entität | Studierende, Projekt, berechtigte Räume, gültig bis |
| **Anmeldung** | – | Die angemeldete Person ist Organisator:in neuer Reservierungen. |

### Neue Regeln

| # | Regel |
|---|---|
| R8 | Einen Projektraum kann nur reservieren, wer eine gültige Zugangsberechtigung für diesen Raum hat. Frei zugängliche Räume kann jede angemeldete Person reservieren. |
| R9 | Anmelden kann sich nur, wer eine Kennung im Format `s0` + 6 Ziffern hat. |

### Glossar-Ergänzungen

| Begriff | Bedeutung |
|---|---|
| **HTW-Account** | Persönliches Hochschulkonto, Kennung `s0` + Matrikelnummer |
| **Projektraum** | Labor, Werkstatt oder ähnlicher Raum, der nicht öffentlich zugänglich ist |
| **Zugangsberechtigung** | Erlaubnis, bestimmte Projekträume zu nutzen und zu reservieren, z. B. über ein Projekt |
| **Standort** | Campus der HTW Berlin laut LSF (TA, WH, TGS, EGZ) |

## 3. Änderungen am Screen-Konzept

| Screen | Änderung |
|---|---|
| **S0 Anmelden (neu)** | Einstiegspunkt. Eingabe der HTW-Kennung mit Prüfung des Formats (R9) und ein klarer Hinweis, dass hier kein Passwort einzugeben ist. Demo-Konten zum schnellen Ausprobieren. |
| **Kopfzeile** | Zeigt die angemeldete Person mit Kennung und einen Button **Abmelden**. |
| **S1 Raum finden** | Statt Ausstattung wird jetzt der **Standort** gewählt. |
| **S2 Freie Räume** | Filter: Standort, Zugang (*Alle* · *Frei zugänglich* · *Meine Projekträume*) und Suche nach Raumnummer. Zuerst kommen reservierbare Räume, dann gesperrte Projekträume mit Schloss. Es werden 12 Räume angezeigt, weitere per „Weitere anzeigen“. |
| **S3 Raumdetail** | Zeigt LSF-Daten (Raumart, Gebäude, Standort), den Zugang und einen Link zum Raum im LSF. Bei Projekträumen ohne Berechtigung erscheint ein Hinweis statt des Reservieren-Buttons (R8). |
| **S4 Reservieren** | Prüft R8 zusätzlich. Teilnehmende lassen sich über Name, Kennung oder Matrikelnummer suchen. |
| **Hilfe** | Erklärt zusätzlich HTW-Account, Projektraum und Berechtigung. |
| **Fußzeile** | Hinweis: Studentischer Prototyp, kein offizielles Angebot der HTW Berlin |

## 4. Design

Übernommen von htw-berlin.de werden das HTW-Grün `#76B900` (Akzent, primäre Buttons mit schwarzer Schrift für ausreichenden Kontrast), Grautöne (`#474747`, `#575757`, `#EBEBEB`), Schwarz für Text und Überschriften, rechteckige Flächen ohne Rundungen, ein dunkles Navigationsband und grüne Pfeile „→“ an Links.

**Bewusst nicht übernommen:**
- Das HTW-Logo und die Hausschrift „HTWBerlin“. Stattdessen werden ein Text-Schriftzug und Systemschriften (Helvetica/Arial) verwendet.
- Eine nachgebaute HTW-Login-Seite.

Der Prototyp soll nicht mit einem offiziellen HTW-Angebot verwechselt werden. Vor allem soll er niemanden dazu verleiten, echte Zugangsdaten auf einer fremden Seite einzugeben.
