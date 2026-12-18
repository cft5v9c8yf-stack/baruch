# Schreiber – Konzept

Arbeitstitel. Stand: 5. Dezember 2026. Ersetzt das Konzept der Notiz-App vom 4. Dezember.

Entwürfe zum Ansehen, erzeugt aus dem Repo-Stamm:

- `entwurf/lesen.html`: die ganze App (`python3 entwurf/erzeugen-lesen.py entwurf/lesen.html`)
- `entwurf/erfassen.html`: die Schreibseite im Einzelnen (`python3 entwurf/erzeugen-erfassen.py entwurf/erfassen.html`)

## 1. Die Entscheidung

**Eine eigene App, nur für Erkenntnisse aus Büchern.**

Henoch bleibt bei dem, wofür es da ist: Gebet, Bibellesen und wie du als Mann, Vater und Christ reifst. Bücher in Henoch einzubauen hat sich in der Vorschau nicht bewährt (1.46, wieder herausgenommen). Henoch wurde voller, und der Weg war zu lang: unten *Wort*, oben *Bücher*, dann das Buch, dann der Gedanke.

Allgemeine Notizen gibt es nicht. Was Gott dir beim Bibellesen und im Gebet zeigt, gehört weiter in Henoch (Stille Zeit, Gebetskammer). Die neue App kennt nur **Bücher** und **Erkenntnisse**.

## 2. Was die App können muss

1. **Festhalten im Buch:** *Bücher*, das Buch antippen, „Erkenntnis zu diesem Buch“, schreiben, Haken. Dort hast du deine Bücher geordnet, dort schreibst du. Schneller geht es über das kleine **Schreib-Symbol** oben rechts auf *Heute* und *Erkenntnisse*: Es fragt zuerst „Zu welchem Buch?“.
2. **Nachlesen und wiederfinden:** in *Erkenntnisse* alles, was du aus allen Büchern mitgenommen hast, mit der Suche oben; je Buch auf seiner Seite.
3. **Im Blick behalten,** was du gerade liest, was du dir merken willst und was du noch lesen möchtest.

Alles andere ist zweitrangig.

## 3. Aufbau

Fünf Plätze in der Leiste, wie in Henoch: Heute in der Mitte, Mehr rechts.

```
Bücher · Erkenntnisse · [ Heute ] · Merkliste · Mehr
```

- **Heute** trägt als Symbol das Zeichen der App, die Buchrolle mit der goldenen Feder, so wie in Henoch das Logo in der Leiste steht. Hier öffnet die App.
- **Bücher:** Regal.
- **Erkenntnisse:** Seite mit Anführungszeichen.
- **Merkliste:** Lesezeichen.
- **Mehr:** drei Punkte.
Jeder Platz hat eine Aufgabe:

| Platz | Aufgabe |
|---|---|
| Heute | ansehen, wo du stehst |
| Bücher | deine Bücher ordnen und zu einem Buch schreiben |
| Erkenntnisse | nachlesen und suchen |
| Merkliste | festhalten, was du lesen möchtest |
| Mehr | Daten und App |

- **Geschrieben wird im Buch:** Auf der Seite eines Buches steht unten fest der Knopf **Erkenntnis zu diesem Buch**. Sonst gibt es nirgends einen großen Schreibknopf.
- **Der schnelle Weg:** Auf *Heute* und *Erkenntnisse* steht oben rechts ein kleines goldenes **Schreib-Symbol** (Blatt mit Stift). Es öffnet die Schreibseite und fragt zuerst „Zu welchem Buch?“: oben die Bücher, die du gerade liest, darunter die Merkliste und „Neues Buch“.
- Die **Lupe** steht wie in Henoch oben rechts und führt zur Suche in *Erkenntnisse*. Dort steht statt der Lupe gleich das Suchfeld.

## 4. Heute

Der Start. Eine ruhige Seite zum Ansehen, ohne großen Schreibknopf; oben rechts neben der Lupe das kleine Schreib-Symbol. Sie zeigt, wo du gerade stehst. Von oben nach unten:

1. **Titel und Datum** wie in Henoch („Heute“, „Samstag, 5. Dezember 2026“). Nur Heute nennt das Jahr, wie in Henoch.
2. **Vers:** „Derselbe Baruch schrieb in ein Buch aus dem Munde Jeremia's alle Reden des HERRN, die er zu ihm geredet hatte.“ (Jeremia 36,4, Luther 1912). Gesetzt wie in Henoch die Verse über einem Bereich: klein, kursiv, mit feiner Linie links und der Stelle in Gold. Der Name der App steht nicht auf Heute, wie in Henoch; erklärt wird er unter *Mehr* in „Über Baruch“. (Vorher stand hier 1. Timotheus 4,13, auch am Text geprüft.)
3. **Ich lese gerade:** die Bücher als Karten nebeneinander, zum Wischen. Je Karte Umschlag, Titel, Autor und die zuletzt notierte Seite („Zuletzt S. 26, heute“). Ein Tipp öffnet das Buch.
4. **Zuletzt festgehalten:** die drei neuesten Erkenntnisse, die nicht angeheftet sind, als Zitatkarten. Das Neueste, keine Erinnerung an Altes. Rechts „Alle“ führt zu *Erkenntnisse*.
5. **Angeheftet:** die Erkenntnisse, die du dir merken willst, als Zitatkarten mit Buch und Seite. Rechts „Alle“.
6. **Merkliste:** die ersten drei Bücher, die du lesen möchtest, mit der kurzen Notiz, z. B. „Empfohlen von Thomas“. Rechts „Alle“ führt zum Platz *Merkliste*.

Keine Zahlen, keine Ziele, kein „Du hast drei Tage nicht gelesen“.

**Beim ersten Öffnen** ist Heute kein leerer Bildschirm, sondern eine Frage: das Zeichen der App, „Was liest du gerade?“, ein Satz dazu und der Knopf **Erstes Buch anlegen**.

## 5. Bücher

- Oben der Umschalter wie in Henoch: **Ich lese gerade · Gelesen**. Was du lesen möchtest, steht auf der *Merkliste*.
- Die Bücher als Zeilen: Umschlag, Titel, Autor, Pfeil. Darunter „Neues Buch“.
- **Gelesen** ist nach Jahren gruppiert, je Buch mit dem Monat, in dem du es beendet hast („Gelesen im Oktober“).
- **Umschläge:** Es gibt keine Bilder aus dem Netz. Jedes Buch bekommt einen schlichten Umschlag in einer der Farben von Henoch (Blau, Gold, Grün, Grau, nie Rot), mit dem Titel in der Schrift von Henoch und einem goldenen Strich. So erkennst du ein Buch mit einem Blick.

### Neues Buch

Ein Blatt von unten: **Titel**, **Autor**, **Wohin** (*Ich lese gerade* oder *Merkliste*) und eine **Notiz**, wenn du magst. Dann „Buch anlegen“.

### Ein Buch

- Oben großer Umschlag, Titel, Autor; daneben Export (Text oder PDF des Buches) und „Mehr“ (Bearbeiten, Löschen).
- Darunter der Umschalter *Ich lese gerade · Merkliste · Gelesen*. Wer ein Buch auf *Gelesen* stellt, setzt damit den Monat. Wer ein Buch von der Merkliste auf *Ich lese gerade* stellt, findet es danach unter *Bücher*.
- Darunter die Erkenntnisse, die neueste oben, als Karten: das Zitat kursiv mit goldenem Anführungszeichen, darunter dein Gedanke, darunter klein Seite und Titel.
- Unten fest der Knopf **Erkenntnis zu diesem Buch**.

## 5a. Merkliste

- Ein eigener Platz für die Bücher, die du lesen möchtest, das neueste oben, je Buch mit der Notiz („Empfohlen von Thomas“).
- Darunter „Buch merken“: dasselbe Blatt wie „Neues Buch“, nur steht *Wohin* schon auf *Merkliste*.
- Ein Tipp öffnet das Buch. Fängst du an, es zu lesen, stellst du es dort auf *Ich lese gerade*; dann wandert es zu *Bücher*.

## 6. Erkenntnisse

Deine Sammlung. Ein Buch zeigt, was *ein* Buch dir gegeben hat. Erkenntnisse zeigt, was du aus *allen* Büchern mitgenommen hast, über die Monate hinweg. Hier liest du nach, was Gott dir durch Bücher gezeigt hat; hier merkst du, dass Bonhoeffer und Bunyan vom selben reden.

- Oben das **Suchfeld**, darunter alle Erkenntnisse nach Monat, die neueste oben.
- Die Erkenntnisse stehen **ganz zu lesen** da, nicht als Titelliste: das Zitat kursiv mit goldenem Anführungszeichen, darunter dein Gedanke, darunter klein Buch, Seite und Titel. Eigene Gedanken ohne Zitat stehen mit ihrem Titel. Angeheftete tragen eine kleine goldene Nadel.
- Ein Tipp öffnet die Erkenntnis ruhig gesetzt wie eine Buchseite; oben anheften, exportieren und mehr.
- Kein großer Schreibknopf; oben rechts das kleine Schreib-Symbol.
- Mehr Ordnung braucht es nicht: keine Ordner, keine Schlagworte, kein Umschalter „nach Buch“ (das zeigt die Seite des Buches).

## 7. Suchen

Das Suchfeld oben in *Erkenntnisse*; die Lupe auf den anderen Bildschirmen führt dorthin. Es findet in Titeln, Zitaten, Gedanken, Bibelstellen, Büchern und Autoren, zeigt Erkenntnisse und Bücher getrennt und markiert die Fundstelle golden.

## 8. Mehr

Aufgebaut wie „App und Daten“ in Henoch, als Kacheln:

- **Deine Daten:** Exportieren (Text, PDF, Sicherung), Sicherung einspielen, Speicherung, Alles löschen.
- **Die App:** Farbschema, App installieren.
- Darüber ein Satz: Alles liegt nur auf diesem Gerät, es gibt kein Konto und keine Übertragung.
- Unten die vier Solas.

## 9. Eine Erkenntnis festhalten

Eine ganze Schreibseite, kein Formular. Einzelheiten in `entwurf/erfassen.html`.

- **Oben:** Schließen links, in der Mitte das Buch als Pille, rechts der goldene Haken. Kommst du von einem Buch, ist es vorgewählt. Über das Schreib-Symbol öffnet sich zuerst „Zu welchem Buch?“. Ein Tipp auf die Pille öffnet „Zu welchem Buch?“ mit Suche, *Ich lese gerade*, *Merkliste* und „Neues Buch“.
- **Die Seite:** Papier, keine Kästen. Das Datum klein, darunter ein großer **Titel**, darunter der Text. Der Cursor steht sofort im Text.
- **Zitat aus dem Buch:** ein eigener Block, gesetzt wie eine Buchseite: großes goldenes Anführungszeichen am Rand, kursiv, die **Seite** klein in Gold darunter. Die zuletzt notierte Seite erscheint auf *Heute*.
- **Bibelstellen:** frei getippt, in Gold; am Ende der fertigen Erkenntnis gesammelt.
- **Leiste über der Tastatur**, immer in Reichweite des Daumens: Aa · fett · kursiv · Textmarker · Liste · Zitat · Bibelstelle · Tastatur ausblenden.
- **Aa** öffnet anstelle der Tastatur den **Textstil**: Titel, Überschrift, Text, Zitat; fett, kursiv, unterstrichen, Textmarker; Aufzählung, Nummern; einrücken; Bibelstelle, Seite. Was an der Schreibstelle gilt, ist gold umrandet.
- **Textmarker** in Gold, wie die Farbstifte in der gedruckten Bibel.
- Kein Feld ist Pflicht. Jede Erkenntnis gehört zu einem Buch. Es wird beim Schreiben laufend gesichert.
- **Fertig:** Die Erkenntnis steht ruhig wie eine Buchseite da; oben anheften, exportieren und mehr.

## 10. Gesten

- In jeder Liste von Erkenntnissen nach **rechts** wischen: anheften (oder lösen).
- Nach **links**: löschen, mit einer Rückfrage.
- Ein Archiv braucht es nicht. „Gelesen“ ist das Archiv der Bücher.

## 11. Gestaltung und Daten

- **1:1 Henoch:** Farben, Schriften (Literata, Source Sans 3), Karten, Umschalter, Symbole, Leiste, hell und dunkel. Die Werte stehen in Henoch in `src/styles/tokens.css`. Rot bleibt in Henoch der Liturgie vorbehalten und kommt hier nicht vor.
- **Zeichen:** eine Buchrolle mit der goldenen Feder darauf, die am Ende einer Zeile schreibt; über der Rolle gehen die Ringe von Henochs Sonne auf wie über dem Horizont (`symbol-dunkel.svg`). In der Leiste auf *Heute*.
- **App-Symbol** (seit 18.12.2026, `symbol.svg`): wie Henochs Symbol, auf Dunkelblau Sonne in Gold, Bögen, Horizont und Weg; die goldene Feder setzt rechts neben der Sonne auf dem Horizont auf.
- **Nur auf dem Gerät**, kein Konto, kein Abgleich. Mitnehmen über die Sicherung.
- Keine Zahlen, keine Fortschrittsbalken, keine Lesestatistik, keine Ziele.

## 12. Bewusst weggelassen

Allgemeine Notizen, Erinnerungen an frühere Erkenntnisse, Zitat abfotografieren, Brücke zu Henoch (die Verbindung ist allein die Gestaltung), Gedanken ohne Buch, Notizen zu Bibel und Predigt (das macht Henoch), Ordner, Schlagworte, Archiv, Tabellen, Farben und Schriftgrößen im Text, Fortschritt eines Buches, Umschläge aus dem Netz, Statistik, Teilen, Konto.

## 13. Entschieden am 5. Dezember 2026

1. **Name:** **Baruch** (Arbeitstitel war „Henoch Lesen“). Baruch war der Schreiber Jeremias: „Derselbe Baruch schrieb in ein Buch aus dem Munde Jeremia's alle Reden des HERRN, die er zu ihm geredet hatte.“ (Jeremia 36,4, Luther 1912). Wie Henoch ein Mensch aus der Bibel; er hält fest, was ihm wichtig gesagt wurde. Datenbank und Sicherung behalten intern den Namen `henoch-lesen`. *Am 16. Dezember 2026 umbenannt in **Schreiber**:* Haushalter, Streiter, Schreiber sind Eigenschaften eines Henochs; dazu passt Schreiber besser als Baruch. Der Vers Jeremia 36,4 bleibt.
2. **Möchte ich lesen** kommt als dritter Stand dazu. In der App heißt er kurz **Merkliste**.
3. **Zitat abfotografieren:** noch nicht.
4. **Erinnerung an frühere Erkenntnisse:** nicht.
5. **Brücke zu Henoch:** keine Datenverbindung. Die Brücke ist das Design: Symbole, Schriftfarben, Schriftarten und Aufbau der Seiten 1:1 wie Henoch.
6. **Zeichen:** zuerst die Hand mit der goldenen Feder; am 5. Dezember 2026 ersetzt durch die **Buchrolle mit der Feder**, mit Henochs Bogen.
7. **Schreibseite** statt Formular, mit Textstil und Textmarker (`erfassen.html`).
8. **Fünf Plätze in der Leiste, Heute in der Mitte** wie in Henoch: Bücher, Erkenntnisse, Heute (mit dem Zeichen der App), Merkliste, Mehr. Heute zeigt, was du liest, was angeheftet ist und den Anfang deiner Merkliste. Die Merkliste hat ihren eigenen Platz; unter *Bücher* stehen nur *Ich lese gerade* und *Gelesen*.
9. **Geschrieben wird im Buch** (Bücher, Buch, „Erkenntnis zu diesem Buch“). *Heute* und *Erkenntnisse* haben keinen großen Schreibknopf, nur oben rechts ein kleines Schreib-Symbol, das zuerst nach dem Buch fragt.
10. **Erkenntnisse ist die Sammlung** zum Nachlesen, mit der Suche oben.

## 14. Offen

1. Ob die Umschläge so schlicht bleiben oder du die Farbe je Buch selbst wählen darfst.
