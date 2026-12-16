# Prediger – Detailanalyse und nächste Schritte

Stand: 16. Dezember 2026. Grundlage: Phase 1 ist gebaut (`PREDIGER.md`). Bilder des Kanzelblatts: `entwurf/prediger/k1…k3.png`, erzeugt aus `entwurf/kanzelblatt.html` mit `node scripts/prediger-bilder.cjs kanzelblatt`.

## Entschieden

- **Wichtig:** das Kanzelblatt in A5.
- **Gestrichen, auch nicht im Backlog:** den Plan per Foto in der App erkennen (Weg 2) und die Aufnahme gesprochener Notizen. Weg 1 (Text vom Foto mit Live Text kopieren und einfügen) bleibt, wie gebaut.

## Was andere Predigt-Editoren gut machen

Die Seiten von Logos und Sermonary ließen sich aus dieser Sitzung nicht öffnen. Grundlage sind deshalb die Beschreibungen im App Store, die Hilfeseiten in Suchergebnissen und Testberichte, nicht eigene Tests.

| Werkzeug | Was es gut macht | Was wir daraus nehmen |
|---|---|---|
| **Logos**: Sermon Builder und Preaching Mode | Vortrag mit Uhr und Countdown. Der Timer warnt 1 oder 2 Minuten vor dem Ende und blinkt beim Überziehen. Man kann waagrecht blättern wie in einem E-Book oder senkrecht scrollen. Der dunkle Modus wirft weniger Licht ins Gesicht. | Wir haben den Countdown und den dunklen Modus. Neu: eine **Ansicht „Blätter“** neben dem Fließtext. Beim Überziehen eine **ruhige Anzeige „+1:20“**, nicht blinkend und nicht rot. |
| **Sermonary** | Bausteine (Bibelstelle, Punkt, Illustration, Anwendung, Zitat), die man ziehen und umordnen kann. Vorlagen für häufige Predigtformen. „Podium Mode“ mit Uhr oder Countdown, Schriftgröße, Druck und PDF. | Unsere Bausteine entsprechen dem Skill. Neu: **ganze Teile in der Gliederung verschieben**. Bei der Uhr wählen: **Uhrzeit oder verbleibende Zeit**. Vorlagen später. |
| **Verbatum** (iPad, Mac) | Gliederung als Baum mit Lesezeit je Zweig und Summe gegen das Ziel. Teile lassen sich einklappen. Die Sprechansicht hat nur große Schrift, einen leisen Timer und eine Fortschrittslinie, „wie viel Predigt noch übrig ist“, ohne Blick auf die Uhr. Dateien als Markdown, kein Konto, keine Analyse. | Lesezeit je Teil haben wir schon, Markdown und „alles bleibt auf dem Gerät“ auch. Neu: **Fortschritt im Text neben der Zeit** (zwei Marken auf demselben Balken). **Teile einklappen** im Editor. |
| **Sermon Design 3** | Ein Weg in fünf Schritten: planen, Kern finden, auf den Text hören, gliedern, schreiben. Bevor geschrieben wird, steht die Kernaussage fest. Bausteine wie Einstieg, Übergang, Exegese, Anwendung, Gebet. Druck mit sauberem Satz. | Neu: das Feld **„Kernaussage in einem Satz“** am Dienst. Es steht oben im Editor und auf der Ablaufseite des Kanzelblatts. |
| **Sermon Maker** | Wortzahl je Abschnitt und gesamt, Predigt-Timer, Ordner, Export als PDF und Text, Farben und Schriftgröße wählbar. | Haben wir (Gliederung mit Minuten, Export). |
| **Preachup** | Kalender mit Platzhaltern für kommende Predigten. Zeigt, wann man über einen Text oder ein Thema zuletzt gepredigt hat. Erkennt Wiederholungen und Lücken. | Kalender und „Dieser Text früher“ haben wir. Später: **Register der gepredigten Bücher und Texte**, also was lange nicht dran war. |
| **SermonCue** (Android) | Für Prediger mit vollem Manuskript: Manuskript, Timer mit Zielzeit, Uhr und ein **Übungsmodus**. Läuft ohne Netz. | Die **Probe** soll zählen (siehe unten). |
| **Sermon Assist** | KI-Gliederungen, Kommentar, wöchentliche Erinnerungen. | Nehmen wir nicht. KI schreibt nicht die Predigt, und Erinnerungen bräuchten einen Server. Die nächsten Dienste stehen dafür auf *Heute*. |

**Was keiner dieser Editoren hat, soweit beschrieben:** ein Kanzelblatt, das wie ein Ringbuch gedacht ist. Dazu gehören Seitenwechsel nur an Absätzen, die ersten Worte der nächsten Seite unten am Rand, Zeitmarken und dieselben Seiten auf Papier und iPad. Hier kann Schreiber besser sein als die großen Programme.

## Detailanalyse: der Weg einer Predigt und wo es noch hakt

1. **Der Dienst steht im Plan.** Gelöst: Plan einfügen, Kalender, Feste.
2. **Den Text lesen, Gedanken sammeln.** Gelöst: Notizen nach Art, „Für später“.
3. **Den Kern finden.** *Lücke.* Es gibt keinen Ort für den einen Satz, um den es geht. Wer ihn nicht hat, schreibt drei Predigten in eine.
4. **Gliedern.** Teilweise gelöst: Abschnitte mit Minuten. *Lücke:* Ein ganzer Teil lässt sich nicht verschieben. Beim Umstellen der Reihenfolge muss man heute Text ausschneiden und wieder einfügen.
5. **Ausschreiben und kürzen.** Gelöst: Editor, Dauer gegen Plan. Kleine Lücke: Teile einklappen, um sich auf einen zu konzentrieren.
6. **Probe.** *Lücke.* Die Probe speichert heute nichts („nur eine Probe“). Gerade die Probe zeigt aber, wo es zu lang wird. Künftig speichert die Probe ihre Zeiten je Teil als „letzte Probe“, ohne den Dienst als gehalten zu markieren. Daraus entstehen die Zeitmarken auf dem Kanzelblatt. Ohne Probe gilt die Schätzung von 120 Wörtern je Minute.
7. **Für die Kanzel vorbereiten.** *Lücke:* das Kanzelblatt in A5. Dazu Sprechzeichen im Text: eine **Pause** (ein goldener Schrägstrich, im Editor als Zeichen einfügen) und **Betonung** (Unterstreichen gibt es schon; im Kanzelblatt wird es gold).
8. **Auf der Kanzel.** Fließtext auf dem Tablet gebaut. Neu: die Ansicht **„Blätter“** mit denselben Seiten wie auf dem Papier, für den Fall, dass das Ringbuch fehlt oder das Licht schlecht ist. Dazu Fortschritt im Text neben der Zeit und „+1:20“ beim Überziehen.
9. **Danach.** Gelöst: „Gehalten“ mit den Zeiten je Teil, „Dieser Text früher“.

## Das Kanzelblatt in A5

Bilder: `k1.png` (drei Seiten), `k2.png` (Einstellungen in der App und „2 auf A4 quer“), `k3.png` (dieselben Seiten auf dem iPad).

**Satz**
- A5 hoch, einseitig bedruckt. Gelesene Seiten schiebt man zur Seite, statt sie umzublättern.
- EB Garamond, **15 pt** (wählbar 13, 15 oder 17), Zeilenabstand 1,42. **Flattersatz ohne Silbentrennung**: ein getrenntes Wort stolpert beim Vorlesen.
- Farben und Schriften des Skills: Abschnitt rot (Merriweather), Unterpunkt blau, Anwendung grün, Leitsatz kursiv blau, Kernsatz fett mit goldener Linie, Bibelstellen in Montserrat grün und in Klammern. Fließtext schwarz.
- Kopf jeder Seite: links der Teil, in dem man ist („2 · Er hat Großes getan“), rechts die Seitenzahl **groß** („3 / 14“). Fallen die Blätter herunter, ist die Reihenfolge sofort klar.
- Fuß: links Titel und Text, rechts *→ die ersten Worte der nächsten Seite* (ein Kustos wie in alten Drucken). Auf der letzten Seite steht dort das Lied danach.
- **Zeitmarken** am Rand, wo ein Teil beginnt („≈ 7′“): aus der letzten Probe, sonst geschätzt.
- **Lochrand** fürs Ringbuch (links 7 mm mehr Rand), abschaltbar.
- Auf Wunsch eine **Ablaufseite** vorneweg: Titel, Ort und Zeit, Lieder, Absprachen, Gliederung mit Zeitmarken und die Kernaussage.

**Umbruch: wo eine Seite endet**
- Nur zwischen Absätzen. Ein Absatz, der allein länger als eine Seite ist, wird zwischen zwei Sätzen geteilt.
- Eine Überschrift steht nie unten allein; sie geht mit dem folgenden Absatz.
- Kernsatz, Leitsatz und Zitat werden nie geteilt.

**Umfang:** Eine Seite in 15 pt fasst etwa 160 Wörter. Eine Predigt von 20 Minuten (rund 2400 Wörter) braucht also etwa 14 bis 15 Seiten, in 13 pt etwa 11. Die App zeigt die Seitenzahl vor dem Drucken.

**Papier**
- *A5 einzeln*: für einen Drucker mit A5-Fach.
- *2 auf A4 quer*: zum Schneiden. Die Reihenfolge ist so gelegt, dass nach dem Schnitt der rechte Stapel unter den linken kommt und dann 1 bis 15 in Folge liegen. Blatt 1 trägt die Seiten 1 und 9, Blatt 2 die Seiten 2 und 10, und so weiter.

## Wie wir es umsetzen

**Technik**
- **Eigener Seitenumbruch in der App** (`src/kanzel/paginate.ts`). Safari kann beim Drucken weder Seitenzahlen („3 / 14“) noch einen Kustos und hält Umbruchregeln nicht verlässlich ein. Deshalb misst die App die Blöcke in einem unsichtbaren A5-Rahmen und verteilt sie selbst auf Seiten. Jede Seite ist dann ein festes Blatt, das der Browser nur noch druckt.
- Die Logik (Umbruchregeln, Kustos, Zeitmarken, Reihenfolge für 2 auf A4) ist von der Messung getrennt. So lässt sie sich mit Tests prüfen, auch ohne Browser.
- `@page` (A5 hoch oder A4 quer) setzt die Seite erst, wenn sie offen ist. Dabei ziehe ich auch das A4-quer der Druckfassung aus dem allgemeinen CSS, wo es heute für die ganze App gilt.
- Neue Seite `#/kanzel/:id` (`src/pages/Kanzel.tsx`): Vorschau, Schrift, Papier, Lochrand, Zeitmarken, Ablaufseite, Drucken. Die Einstellungen merkt sich die App. Erreichbar unter Exportieren und als Knopf am Dienst.
- Der Vortrag bekommt die Ansicht „Blätter“ aus demselben Umbruch: links die Seite, auf der man ist, rechts schon die nächste.

**Schritte, in dieser Reihenfolge**
1. **Kanzelblatt A5**: gebaut am 16.12.2026.
2. **Die Probe zählt**: gebaut am 16.12.2026, schlichter als hier zuerst gedacht. Andreas: „Diese Zeitangaben bräuchte man jetzt nicht. Beim Proben einfach einen Timer parallel laufen lassen.“ Also keine geplante Dauer, keine Zeitmarken, keine Zeiten je Teil: eine Uhr bei der Probe, am Ende die geprobte Zeit neben der geschätzten, gesichert am Dienst.
3. **Vortrag**: Ansicht „Blätter“, Fortschritt im Text neben der Zeit.
4. **Kernaussage und Gliederung**: das Feld „Kernaussage in einem Satz“, ganze Teile verschieben, Teile einklappen.
5. Später, wenn gewünscht: Vorlagen für Predigt, Andacht und Bibelstunde; ein Register der gepredigten Texte; .ics für den Gerätekalender; Gesetz und Evangelium.

**Ungeprüft, bis es auf dem Gerät läuft:** ob das Druckfenster aus der Home-Bildschirm-App heraus aufgeht und ob AirPrint A5 sauber an den Drucker gibt. Das teste ich als Erstes mit dir. Als Rückfall kann die App das PDF auch selbst erzeugen (pdf-lib liegt schon in Schreiber).

## Quellen

- Logos: [Sermon Builder](https://logos.com/features/sermon-editor), [Preaching Mode](https://logos.com/features/preaching-mode), [Logos 9 (apologetics315)](https://apologetics315.com/2020/11/logos-9-is-here/), [Mobile-App-Test (Hilgemann)](https://brandonhilgemann.com/logos-9-mobile-app-review-best-app-preaching/), [Forum zum Preaching Mode](https://community.logos.com/forums/topic/180491-is-anyone-using-the-new-preaching-mode/)
- Sermonary: [Blocks Editor (Hilfe)](https://support.sermonary.com/article/64-how-to-use-the-blocks-editor), [Test ChurchTechToday](https://churchtechtoday.com/sermonary-review-simple-online-sermon-prep/), [Test 2026](https://www.sermons.app/articles/sermonary-review)
- App Store: [Verbatum](https://apps.apple.com/app/id6766423459), [Sermon Design 3](https://apps.apple.com/app/id6752570641), [Sermon Maker](https://apps.apple.com/app/id1539991277), [Preachup](https://apps.apple.com/us/app/preachup/id1441602471), [Sermon Assist](https://apps.apple.com/app/id6476133743), [Sermon.ly](https://apps.apple.com/ca/app/sermon-ly/id1541174444)
- [SermonCue (Google Play)](https://play.google.com/store/apps/details?id=app.sermoncue)
