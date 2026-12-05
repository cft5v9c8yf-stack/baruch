# Baruch (Testfassung)

Eine eigene App für Erkenntnisse aus Büchern, im Design von Henoch. Der Name nach Baruch, dem Schreiber Jeremias (Jer 36,4). Konzept: `docs/KONZEPT.md`, Entwürfe: `docs/entwurf/`.

Gleiche Technik wie Henoch: React 18, Vite, TypeScript, Dexie (IndexedDB), Vitest. Farben, Leiste und
Umschalter kommen 1:1 aus Henoch (`src/styles/tokens.css` und `base.css` sind Kopien, die Leiste hat fünf Plätze, Heute in der Mitte).

```bash
npm install
npm test
npm run build   # baut dist/baruch.html: eine Datei mit Schriften, zum Testen als Claude-Artefakt
```

Testfassung: https://claude.ai/artifact/XnXXHDdNE79gC87u5JSNB8 (dort sichert „Exportieren“ über Claude).
Die Datenbank heißt `henoch-lesen`, das Format der Sicherung `henoch-lesen` (aus dem Arbeitstitel): nie umbenennen, sonst gehen Einträge und Sicherungen verloren.
