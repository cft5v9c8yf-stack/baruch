# Prediger – Konzept

Stand: 16. Dezember 2026, Entwurf 2. Zusatzmodul in **Schreiber** (entschieden). Bilder: `entwurf/prediger/p1…p9.png`, erzeugt aus `entwurf/prediger.html` mit `node scripts/prediger-bilder.cjs`.

## Was Andreas will

1. **Vollständiger Texteditor** für die Predigt.
2. **Notizen zu einer Predigt** anlegen und **aus den Notizen heraus** die Predigt schreiben.
3. **Predigtkalender**, in dem die Dienste stehen.
4. **Vortragsmodus**, aus der Predigt heraus gestartet.
5. **Export im eigenen Design**: dasselbe Layout wie der Skill „Predigt drucken“.

## Die Bildschirme

| Bild | Was |
|---|---|
| p1 Kalender (iPad) | Monat mit Diensten: Predigt (gold), Andacht (himmelblau), Bibelstunde (grün); Sonn- und Festtage in Gold; gehaltene blass. Rechts der gewählte Dienst: Gemeinde, Zeit, Dauer, Text, Lieder, Absprachen, Stand (Notizen, Gliederung, Predigt, Probe), „Dieser Text früher“. Knöpfe Notizen, Predigt öffnen, Vortrag, Exportieren. |
| p2 Notizen (iPhone) | Je Predigt: Notizen 7 · Predigt · Ablauf. Notizen getippt, gesprochen oder mit dem Stift; Art: Erlebt, Gedanke, Exegese, Aus deinen Büchern, Handschrift. Erst „noch nicht eingeordnet“, dann je Gliederungspunkt. Übernommene werden blass mit Haken. |
| p3 Schreiben (iPad) | Links die Notizen (dazu Text und Bücher), in der Mitte der Editor mit voller Leiste, rechts Gliederung mit Minuten, Dauer gegen geplant, Ablauf des Gottesdienstes. Eine Notiz hineinziehen oder antippen; „als Kernsatz einfügen“. |
| p4 Textstil (iPhone) | Die Leiste und „Aa“ aus Schreiber, erweitert um die Bausteine der Predigt: Titel, Abschnitt, Unterpunkt, Text, Leitsatz, Kernsatz, Anwendung, Zitat; F K U, Textmarker; Listen, Einrücken; Bibelstelle; Notiz. |
| p5 Gesetz und Evangelium | Rand je Absatz, Verlauf, Prüffragen (Walther). Bleibt Werkzeug, nie im Druck. |
| p6 Vortrag | Dunkel, aktueller Absatz hell, Kernsätze gold, Stiftnotizen sichtbar, Uhr und Zeitleiste, Teile mit Minuten, „als Nächstes“. Tippen, Wischen, Pedal. |
| p7 Exportieren | Druckfassung (PDF) genau nach „Predigt drucken“, Kanzelblatt A5, Markdown in den Konventionen des Skills. Überblick oben an/aus, Notizen und Prüfungen bleiben draußen. |
| p8 Heute | „Deine nächsten Dienste“ mit Stand, „Zuletzt notiert“. In der Leiste wird ein Platz zu **Dienste** (Kalender). |
| p9 Gehalten | Nach dem Gottesdienst: tatsächliche Dauer je Teil gegen die Probe, „Was ist angekommen?“, Rückmeldungen, „Als Idee für später“. |

## Schnittmengen mit Schreiber (übernehmen, nicht neu bauen)

- **Editor** (`src/editor.ts`, `pages/Schreiben.tsx`): F/K/U, Textmarker, Listen, Einrücken, Zitat, Bibelstelle (†, gold), Leiste über der Tastatur, „Aa“-Feld. Neu nur die Bausteine Abschnitt, Unterpunkt, Leitsatz, Kernsatz, Anwendung.
- **Stift** (`src/ink.ts`, `ui/Ink.tsx`): Handschrift-Notizen und Notizen im Vortrag.
- **Export** (`printDoc.ts`, `pdfRender.ts`, `exportDoc.ts`): PDF auf dem Gerät mit pdf-lib, Markdown mit Kopfblock, Teilen-Menü, Dateinamen `JJMMTT_Titel`. Neu: das Layout von „Predigt drucken“ (A4 quer, zwei Spalten, EB Garamond, Merriweather, Montserrat, Lutherrosen-Farben).
- **Erkenntnisse**: „Aus deinen Büchern“ in den Notizen.
- **Daten**: Dexie, nur auf dem Gerät, in der Sicherung.

## Aus Sicht eines Predigers

- Die Zeit ist das Wichtigste auf der Kanzel: Dauer schätzen, Probe stoppen, im Vortrag sehen, nachher vergleichen.
- Nichts darf auf der Kanzel stören: offline, Bildschirm bleibt an, Mitteilungen stumm, große Schrift.
- Ein Ausdruck als Rückfall, falls der Akku leer ist: Kanzelblatt A5.
- Nicht zweimal denselben Text in derselben Gemeinde: „Dieser Text früher“.
- Absprachen gehören zum Dienst (Lieder, Lesung, Kinder), nicht in den Kopf.
- Ideen kommen unterwegs: Notiz in zwei Tippern oder gesprochen, auch ohne Dienst („Gesammelt für später“).
- Nach dem Gottesdienst festhalten, was angekommen ist; daraus werden Bibelstunden und spätere Predigten.

## Entschieden am 16. Dezember 2026

1. **Leiste:** Bücher · Erkenntnisse · [ Heute ] · **Dienste** · Mehr. Die Merkliste wandert unter *Bücher*; der Umschalter dort heißt dann *Ich lese gerade · Merkliste · Gelesen*.
2. **Gesprochene Notizen** bleiben als Aufnahme und stehen zugleich als Text da. Der Text ist durchsuchbar, lässt sich bearbeiten und wie jede Notiz in die Predigt ziehen. Technisch: Erkennung im Browser (Web Speech API), sonst die Diktierfunktion der Tastatur; die Aufnahme bleibt auf dem Gerät.

## Vorschlag: Predigtplan vom Papier (p10)

Der Plan kommt auf Papier. Darum: **Plan fotografieren, Text erkennen, eigene Dienste übernehmen.**

- Weg 1 (sofort, ohne Zusatz): Die Texterkennung des iPhones (Live Text) kopiert den Text vom Foto; in Schreiber „Plan einfügen“. Schreiber liest daraus Datum, Uhrzeit, Ort und Bibelstelle.
- Nur Zeilen mit dem eigenen Namen sind vorausgewählt; Termine, die schon im Kalender stehen, nicht. Unsichere Zeilen („Uhrzeit unleserlich“) zum Antippen und Korrigieren.
- Danach auf Wunsch als .ics in den Kalender des iPhones (ein Weg, kein Abgleich).

## Gebaut (Phase 1, 16. Dezember 2026)

- **Leiste:** Dienste statt Merkliste; die Merkliste steht unter Bücher (Ich lese gerade · Merkliste · Gelesen), `#/merkliste` führt weiter dorthin.
- **Dienste** (`src/pages/Dienste.tsx`): Vor mir · Monat · Gehalten. Zeile mit Tag, Fest des Kirchenjahrs, Text, Uhrzeit, Ort und wie weit die Predigt ist. Monat mit Festen; auf dem iPhone zeigt ein Tag die Uhrzeit, auf dem iPad Titel und Text. Ein Tipp auf den Tag trägt dort einen Dienst ein.
- **Plan vom Papier, Weg 1** (`PlanSheet` in `src/ui/prediger.tsx`, `parsePlan` in `src/prediger.ts`): Text vom Foto mit Live Text kopieren, einfügen, „Plan lesen“. Vorausgewählt sind die Zeilen mit dem eigenen Namen; was schon im Kalender steht, nicht.
- **Ein Dienst** (`src/pages/Dienst.tsx`): wann, wo, Text, Stand (Notizen · Gliederung · Predigt · Gehalten), Dauer, Lieder, Absprachen; Notizen; „Dieser Text früher“; nach dem Halten die Zeit je Teil.
- **Notizen** (`src/ui/notizen.tsx`): Gedanke, Exegese, Erlebt, Zitat, Frage. „Sprechen“ schreibt mit (Spracherkennung des Browsers, Deutsch); wo sie fehlt, hilft das Mikrofon der Tastatur. Notizen ohne Dienst stehen unter „Gesammelt für später“.
- **Predigt schreiben** (`src/pages/Predigt.tsx`, `src/sermonEditor.ts`): der Editor von Schreiber mit den Bausteinen des Skills: Abschnitt, Unterpunkt, Anwendung, Leitsatz, Kernsatz, Zitat, Bibelstelle. Auf dem iPad quer links die Notizen („Einfügen“ setzt sie dort ein, wo zuletzt geschrieben wurde), rechts Gliederung, Dauer (120 Wörter je Minute) und Lieder.
- **Vortrag** (`src/pages/Vortrag.tsx`): Startbild (Schriftgröße, hell oder dunkel, Hinweis auf „Nicht stören“), dann die Predigt groß; der Absatz, bei dem man ist, hervorgehoben. Tipp rechts weiter, links zurück, Pfeiltasten oder Pedal; Teile zum Springen am Rand; oben Uhr, Zeit und Balken bis zum geplanten Ende (zwei Minuten vorher blau, nie rot). Beenden sichert auf Wunsch die Zeiten je Teil als „gehalten“, oder es war nur eine Probe.
- **Export** (`src/pages/Druck.tsx`, `src/druck/druck.css`): die Druckfassung im Layout von „Predigt drucken“ (A4 quer, zwei Spalten, EB Garamond, Merriweather, Montserrat, Farben der Lutherrose, Überblick oben wählbar), dann Drucken → „Als PDF sichern“. Dazu Markdown in den Regeln des Skills und Text kopieren.
- **Kanzelblatt A5** (seit 16.12.2026, `src/pages/Kanzel.tsx`, `src/kanzel/`): am Dienst „Kanzelblatt“ oder unter Exportieren. Die App setzt die Seiten selbst (`kanzel.ts`: Regeln, `measure.ts`: Messung im Browser): Seitenwechsel nur zwischen Absätzen oder Sätzen, Überschrift nie allein unten, Kernsatz und Leitsatz ganz; Kopf mit Teil und „3 / 14“, Fuß mit Titel und den ersten Worten der nächsten Seite; Zeitmarken am Abschnitt (geschätzt, 120 Wörter je Minute). Schrift 13, 15 oder 17 pt, Flattersatz ohne Trennung. Papier: A5 einzeln oder 2 auf A4 quer zum Schneiden (Blatt k trägt Seite k und k + Hälfte). Lochrand und Ablaufseite (Lieder, Absprachen, Gliederung) wählbar. Drucken über das Druckfenster; `@page` setzt die offene Seite (`src/druck/page.ts`).
- Dienste und Notizen stehen in der Sicherung (`dienste`, `notizen`; Datenbank Version 2).

Als Nächstes: Probe, Vortrag „Blätter“, Kernaussage (Plan in `PREDIGER-ANALYSE.md`). Gestrichen am 16.12.2026, auch nicht im Backlog: Plan per Foto in der App erkennen (Weg 2) und die Aufnahme gesprochener Notizen.

Nicht geprüft: ob iOS in der Home-Bildschirm-App den Bildschirm wach hält (Wake Lock) und ob `window.print` dort das Druckfenster öffnet. Safari druckt keine Seitenzahlen; der Fuß steht auf jeder Seite.

## Offen

- Gerätekalender: die Dienste zusätzlich als .ics in den Kalender von iPhone und iPad (ein Weg, kein Abgleich)?
